This is an Expo/React Native mobile application targeting iOS and Android only. Prioritize mobile-first patterns, performance, and compatibility across these two platforms.

For the product brief, visual design system, and checked-in reference artwork, read [Agent.md](./Agent.md) before implementing or changing app screens. Reference images are stored under `assets/onboarding/` and `assets/design-reference/`.

Before implementing or changing app data storage, export/import, or Google Drive integration, read [DATA_AND_BACKUP.md](./DATA_AND_BACKUP.md). Follow its local-first SQLite architecture and staged backup/sync requirements.

## UI components

- Use React Native Paper components for UI controls and components when creating new screens or changing existing UI. Check the installed `react-native-paper` package and its API before implementing a component.
- Keep Paper configured through the shared MyHub theme in `src/theme/paper.ts`. Use NativeWind for layout and app-specific styling where it fits; keep the visual result consistent with the design system in `Agent.md`.
- Keep reusable app-wide data, storage keys, palette, and shared design constants in `src/constants/app.ts`. Put screen- or feature-specific constants in a dedicated module under `src/constants/` (for example, `src/constants/dashboard.ts`). Keep screen-specific state and event handlers in their screen or feature modules.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npm test -- --runInBand     # run unit tests
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

Use Jest with the `jest-expo` preset for unit tests. Keep tests outside `src/app/` (Expo Router treats files there as routes), preferably next to the feature in a `__tests__/` folder. Extract non-UI logic into small feature modules so it can be tested directly; use React Native Testing Library for component behavior tests.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
