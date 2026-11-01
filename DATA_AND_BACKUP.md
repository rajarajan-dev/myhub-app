# MyHub Data and Backup Implementation Guide

This document is the implementation reference for persisting todos, notes, and links locally, and for adding export, import, and Google Drive backup. Read it before changing app data storage or implementing data management and sync features.

## Product requirements

- Todos, notes, and links must persist on device and remain available offline.
- Users can export their data and later import it.
- Users can optionally connect Google Drive for backup and restore from Settings.
- Do not request Google account or Drive access during onboarding.
- Keep the app usable when Drive is disconnected or unavailable.

## Architecture

### Local database

- Use the installed `expo-sqlite` package as the source of truth for app data.
- Keep onboarding completion in AsyncStorage; it is a small preference, not user content.
- Add a typed database layer outside `src/app/`, with separate repositories for todos, notes, and links. Screens must use repositories rather than keeping records only in component state.
- Use parameterized SQL statements for all values supplied by users.
- Use transactions for multi-record operations, imports, and migrations where appropriate.
- Create schema migrations from the first app-data schema. Track the applied schema version in SQLite and preserve user data through future upgrades.

### Record identity and timestamps

- Give every todo, note, and link a stable UUID stored as text. IDs must remain stable across export, import, and devices.
- Store `createdAt` and `updatedAt` timestamps in a consistent UTC ISO 8601 format.
- Include a nullable deletion timestamp (`deletedAt`) in the model/schema before implementing Drive sync. It will act as a tombstone so a deletion can propagate to another device.
- Use indexes for fields used in common filters and sorting, such as todo completion/due date, note pin state, and link favorite state.

### Initial data model

Keep table fields aligned with the product and UI. The initial fields should include:

- **Todos:** ID, title, optional description, optional due date and time, priority, completion status, add-to-today status, important status, timestamps, and deletion timestamp.
- **Notes:** ID, title, content, pinned status, timestamps, and deletion timestamp. Store note content in a portable text format such as Markdown so exports do not depend on editor-specific data.
- **Links:** ID, title, URL, optional description, favorite status, timestamps, and deletion timestamp.
- **Metadata:** schema version and backup/sync metadata. Do not store authentication tokens in this table.

Define enums and nullability explicitly in the schema and TypeScript model. Validate records at the repository boundary.

## Export and import

### Backup format

- Use a versioned JSON format as the canonical, round-trippable backup format.
- Include a format identifier, backup format version, database schema version, export timestamp, app version, and arrays for todos, notes, and links.
- Keep the format independent of SQLite table layout so the schema can evolve without invalidating old backup files.
- Include deleted records when needed for sync-capable backups; decide separately whether a user-facing export should include deleted records.

### Export flow

1. Read a consistent snapshot from SQLite.
2. Serialize and validate the backup document.
3. Write it to an app-controlled temporary/document location using Expo-supported file APIs.
4. Present the native share/save flow.
5. Remove temporary files when they are no longer needed, and show a clear success or failure result.

### Import flow

1. Let the user select a backup file through the native file picker.
2. Parse it and validate the format, version, record shapes, IDs, and field values before changing the database.
3. Show a preview with record counts and the selected import behavior.
4. Support two explicit choices: **Replace all data** and **Merge data**.
5. Apply the selected import in a database transaction. A failure must roll back fully and preserve current data.
6. Report the result and refresh any open lists/details from the database.

For merge, use stable IDs to prevent duplicates. Define a deterministic same-ID conflict policy before implementation; make the outcome understandable and test it. Do not silently replace the entire local database when the user selected merge.

Treat imported files as untrusted input: enforce a 50 MiB UTF-8 backup limit, at most 100,000 records per collection, 10,000 UTF-8 bytes per todo description, 100,000 per note body, and 8,192 per link URL. Reject malformed or unsupported future versions, validate URLs and enum values, and never execute imported SQL.

## Google Drive backup

- Put account connection, backup, and restore actions under **Settings → Google Drive Sync**.
- Begin with user-initiated backup and restore. Do not add automatic/background sync until manual round trips and conflict rules are reliable.
- Store a backup file in an app-private Drive location with the narrowest suitable OAuth scope. Do not request broad access to the user's entire Drive.
- Keep access and refresh tokens in platform secure storage, never in SQLite, logs, or exported backup metadata.
- Show connection state, last successful backup time, and actionable errors. Local SQLite reads and writes must continue when Drive is signed out or offline.
- Reuse the versioned JSON backup format for Drive so local export/import and Drive restore share validation and migration code.
- Gzip Drive payloads while keeping local exports as portable JSON. Enforce the decompressed byte limit during Drive restore.
- Do not ask for Drive permission during onboarding.

### Future multi-device sync

Treat synchronization as a separate phase from backup/restore. Before adding automatic sync, define:

- How simultaneous edits to the same UUID are resolved.
- How tombstones are retained and eventually cleaned up.
- Whether sync is whole-snapshot or record-level.
- How retries, partial network failures, and account changes are handled.
- How users can see and recover from conflicts.

Do not imply that a one-way backup is live synchronization.

## Suggested implementation sequence

1. Design and add the versioned SQLite schema and migration runner.
2. Add typed models, validation, and CRUD repositories; test them with a temporary/in-memory database where supported.
3. Replace placeholder feature data with repository-backed Todos, Notes, and Links flows.
4. Add versioned JSON export and file sharing.
5. Add validated import with preview, replace/merge choices, and transactional rollback.
6. Add Settings UI for Google account connection and manual Drive backup/restore.
7. Decide sync conflict rules and only then add automatic multi-device sync.

## Testing and quality requirements

- Unit test schema migrations, repository CRUD, sorting/filtering, validation, and date/priority handling.
- Test export/import round trips for all three record types and every supported backup version.
- Test malformed files, unsupported versions, duplicate IDs, merge conflicts, replace behavior, and transaction rollback.
- Test with empty and large datasets, app restarts, and schema upgrades.
- Test Drive sign-out, offline operation, upload/download failures, expired authentication, and account changes before shipping Drive support.
- Never log record contents, access tokens, or backup files.

## Expo implementation rules

- Check the installed Expo SDK major version and read matching Expo docs before using Expo, file-system, document-picker, sharing, authentication, or SQLite APIs.
- Install Expo-compatible packages with `npx expo install <package>` (or `bunx expo install` in a Bun project).
- Configure native behavior through app config and config plugins. Do not hand-edit generated `ios/` or `android/` folders.
- Run lint, typecheck, and relevant unit tests before completing each implementation phase.

## Current implementation notes

- The SQLite schema is version 4. `item_groups` stores feature-scoped groups for todos, notes, and links, including a palette color. Each live record can reference one active group or remain ungrouped. Deleting a group is a soft delete and moves its live records to Ungrouped in the same exclusive transaction; records themselves are never deleted by this operation. Database triggers increment `app_metadata.data_revision` for group and item changes. Backup snapshots carry this revision so the UI can detect edits made while an upload is running.
- `src/data/backup/backup-format.ts` is the shared versioned JSON contract and validates every record, ID, enum, timestamp, URL, collection size, and format version before export or restore.
- Backups are limited to 50 MiB measured as UTF-8 bytes. Record-count and field-byte limits are enforced at the data validation boundary; Google Drive transports a versioned gzip payload and still accepts earlier uncompressed snapshots.
- `src/data/backup/backup-service.ts` reads groups and all records, including deletion tombstones, from one SQLite transaction. Replace and merge operations are transactional. Replace always advances the local data revision, including when restoring an empty backup. Merge keeps the later `updatedAt` record for a matching ID; equal timestamps choose the imported record. Backup schema migrations upgrade old snapshots by adding an empty groups collection, nullable group references, and a default group color; legacy backups remain restorable as ungrouped items.
- Local export uses the native share sheet. Import previews record counts and offers merge or replace. Before either operation, MyHub saves a private recovery JSON file under the app documents directory.
- Drive backups are explicit user actions. Each upload creates a separate snapshot in the Google Drive `appDataFolder`; the client downloads the uploaded file and compares it with the source before marking it complete. Failed transfers and verification/finalization failures trigger best-effort cleanup of the resumable session or incomplete file. Restore previews counts and offers **Merge with Local Data** and **Replace Local Data**. Merge is the recommended path: it retains local-only records, uses the later `updatedAt` version for matching IDs, and keeps the local version when timestamps tie. Replace is explicit and destructive; before either action, MyHub saves a local recovery copy. After replace, the selected snapshot is recorded as the local backup baseline; after merge, existing backup status remains so local changes can still be backed up. Old completed Drive snapshots are retained; local pre-restore recovery copies keep a rolling set of five. Automatic sync is out of scope.
- SQLite migrations are numbered and guarded by `PRAGMA user_version`; the backup format has its own format version and captures the source schema version. Restore uses an exclusive SQLite transaction, and Drive uploads remain hidden from the app until server-side content verification succeeds.
- Google Sign-In uses the native `@react-native-google-signin/google-signin` module and is unavailable in Expo Go. The SDK 58 compatible `expo-dev-client` is installed. Local OAuth settings live in the ignored `.env.local`; the four public settings are also configured in EAS development, preview, and production environments so cloud builds evaluate the same app config. `EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME` is the reversed iOS client ID and is applied through `app.config.ts` at prebuild time. Google Cloud project `myhubapp-513304` has Drive API enabled, the `drive.appdata` scope declared, and the app in External / Testing with the owner account added as a test user. iOS, Android debug, Android EAS production, and web OAuth clients are registered for bundle/package `com.rajarajan.myhub`. The local Android Gradle debug keystore at `android/app/debug.keystore` has SHA1 `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`; this is registered by the `MyHub Android Local Debug` OAuth client. Keep it separate from the `MyHub Android Debug` client for any other debug signing key and the `MyHub Android EAS Production` client. The EAS production keystore SHA1 is registered in the production client. Once Play App Signing is enabled on the first Play release, add Google's Play app-signing SHA1 to a separate Android OAuth client before testing the Play-installed app.
- The local environment file is intentionally ignored by Git. Never commit OAuth tokens or `.env.local`.
- Backups currently use plaintext JSON. The Drive app data folder is private to MyHub and hidden in the Drive UI, but this is not client-side end-to-end encryption. Any encryption design must use a portable recovery secret before it is enabled for real user data.
