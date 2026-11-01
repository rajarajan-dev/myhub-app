import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useFocusEffect, router } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, View } from "react-native";
import { Button, Card, Dialog, Divider, IconButton, List, Snackbar, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { downloadDriveBackup, listDriveBackups, uploadDriveBackup, type DriveBackupFile } from "@/backup/google-drive";
import { connectGoogleAccount, disconnectGoogleAccount, getGoogleAccessToken, getGoogleAuthSetupMessage, type ConnectedGoogleAccount } from "@/backup/google-auth";
import { mergeBackup, replaceWithBackup } from "@/backup/local-backups";
import { DATA_METADATA_KEYS } from "@/constants/app";
import { getBackupCounts, parseBackup, serializeBackup, type MyHubBackup } from "@/data/backup/backup-format";
import { createBackupSnapshot, getDataLayer, readDataRevision } from "@/data";
import { getGoogleDriveCopy } from "@/localization/screens/google-drive";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { DIALOG_SURFACE_STYLE } from "@/theme/paper";

type LastBackup = { fileId: string; date: string; dataRevision: number };

function parseStored<T>(value: string | null): T | null {
  if (!value) return null;
  try { return JSON.parse(value) as T; } catch { return null; }
}

function getReadableError(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export default function GoogleDriveScreen() {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getGoogleDriveCopy(settings.language);
  const setupMessage = getGoogleAuthSetupMessage();
  const [account, setAccount] = useState<ConnectedGoogleAccount | null>(null);
  const [lastBackup, setLastBackup] = useState<LastBackup | null>(null);
  const [localRevision, setLocalRevision] = useState<number | null>(null);
  const [files, setFiles] = useState<DriveBackupFile[]>([]);
  const [preview, setPreview] = useState<{ file: DriveBackupFile; backup: MyHubBackup } | null>(null);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");
  const [messageVisible, setMessageVisible] = useState(false);

  const notify = (text: string) => { setMessage(text); setMessageVisible(true); };

  const loadSavedState = useCallback(async () => {
    const data = await getDataLayer();
    const [savedAccount, savedBackup, revision] = await Promise.all([
      data.metadata.get(DATA_METADATA_KEYS.googleDriveAccount),
      data.metadata.get(DATA_METADATA_KEYS.googleDriveLastBackup),
      readDataRevision(),
    ]);
    setAccount(parseStored<ConnectedGoogleAccount>(savedAccount));
    setLastBackup(parseStored<LastBackup>(savedBackup));
    setLocalRevision(revision);
  }, []);

  const refreshBackups = useCallback(async (token?: string) => {
    const accessToken = token ?? await getGoogleAccessToken();
    setFiles(await listDriveBackups(accessToken));
  }, []);

  useFocusEffect(useCallback(() => {
    let active = true;
    void loadSavedState().then(async () => {
      if (!active || setupMessage) return;
      const data = await getDataLayer();
      const savedAccount = parseStored<ConnectedGoogleAccount>(await data.metadata.get(DATA_METADATA_KEYS.googleDriveAccount));
      if (!active || !savedAccount) return;
      try { await refreshBackups(); } catch { /* The user can retry from the screen. */ }
    }).catch(() => undefined);
    return () => { active = false; };
  }, [loadSavedState, refreshBackups, setupMessage]));

  const connect = async () => {
    setWorking(true);
    try {
      const result = await connectGoogleAccount();
      if (!result) return;
      const data = await getDataLayer();
      if (account && account.id !== result.account.id) {
        await data.metadata.delete(DATA_METADATA_KEYS.googleDriveLastBackup);
        setLastBackup(null);
      }
      await data.metadata.set(DATA_METADATA_KEYS.googleDriveAccount, JSON.stringify(result.account));
      setAccount(result.account);
      await refreshBackups(result.accessToken);
    } catch (error) {
      notify(getReadableError(error, copy.error));
    } finally {
      setWorking(false);
    }
  };

  const backupNow = async () => {
    setWorking(true);
    try {
      const accessToken = await getGoogleAccessToken();
      const snapshot = await createBackupSnapshot();
      const counts = getBackupCounts(snapshot);
      const json = serializeBackup(snapshot);
      const file = await uploadDriveBackup(accessToken, json, counts, snapshot.exportedAt);
      const latestRevision = await readDataRevision();
      const last = { fileId: file.id, date: file.modifiedTime || snapshot.exportedAt, dataRevision: snapshot.dataRevision };
      const data = await getDataLayer();
      await data.metadata.set(DATA_METADATA_KEYS.googleDriveLastBackup, JSON.stringify(last));
      setLastBackup(last);
      setLocalRevision(latestRevision);
      // The upload is already verified and saved. A list refresh failure must
      // not make a successful backup look like it failed and invite duplicates.
      try { await refreshBackups(accessToken); } catch { /* The user can refresh the list separately. */ }
      notify(latestRevision === snapshot.dataRevision ? copy.backupSuccess : copy.changedDuringBackup);
    } catch (error) {
      notify(getReadableError(error, copy.error));
    } finally {
      setWorking(false);
    }
  };

  const prepareRestore = async (file: DriveBackupFile) => {
    setWorking(true);
    try {
      const accessToken = await getGoogleAccessToken();
      const backup = parseBackup(await downloadDriveBackup(accessToken, file.id));
      setPreview({ file, backup });
    } catch (error) {
      notify(getReadableError(error, copy.error));
    } finally {
      setWorking(false);
    }
  };

  const restore = async (mode: "merge" | "replace") => {
    if (!preview) return;
    const restoredFile = preview.file;
    const restoredBackup = preview.backup;
    setWorking(true);
    try {
      if (mode === "merge") await mergeBackup(restoredBackup, "preferExisting");
      else await replaceWithBackup(restoredBackup);
    } catch (error) {
      notify(getReadableError(error, copy.error));
      setWorking(false);
      return;
    }

    // The database operation has committed. Status bookkeeping is best effort
    // so metadata failures cannot misreport a successful restore.
    const revision = await readDataRevision().catch(() => null);
    const data = await getDataLayer().catch(() => null);
    if (mode === "replace" && revision !== null && data) {
      const last = {
        fileId: restoredFile.id,
        date: restoredFile.modifiedTime || restoredBackup.exportedAt,
        dataRevision: revision,
      };
      try {
        await data.metadata.set(DATA_METADATA_KEYS.googleDriveLastBackup, JSON.stringify(last));
        setLastBackup(last);
      } catch {
        setLastBackup(null);
      }
    } else if (mode === "replace") {
      setLastBackup(null);
    }
    setLocalRevision(revision);
    setPreview(null);
    notify(mode === "merge" ? copy.mergeRestoreSuccess : copy.replaceRestoreSuccess);
    setWorking(false);
  };

  const disconnect = async () => {
    setWorking(true);
    try {
      await disconnectGoogleAccount();
      const data = await getDataLayer();
      await data.metadata.delete(DATA_METADATA_KEYS.googleDriveAccount);
      await data.metadata.delete(DATA_METADATA_KEYS.googleDriveLastBackup);
      setAccount(null);
      setLastBackup(null);
      setFiles([]);
    } catch (error) {
      notify(getReadableError(error, copy.error));
    } finally {
      setWorking(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "left", "right"]}>
      <View className="flex-row items-center px-3 pt-1">
        <IconButton icon="arrow-left" accessibilityLabel={copy.cancel} onPress={() => router.back()} />
        <Text variant="titleMedium" style={{ flex: 1, textAlign: "center", marginRight: 48, fontFamily: "Inter_600SemiBold" }}>{copy.title}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 16 }}>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>{copy.subtitle}</Text>

        {setupMessage ? (
          <Card mode="contained" style={{ borderRadius: 12, backgroundColor: theme.colors.secondaryContainer }}>
            <Card.Content style={{ gap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <MaterialCommunityIcons name="information-outline" size={22} color={theme.colors.primary} />
                <Text variant="titleSmall">{copy.setupTitle}</Text>
              </View>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSecondaryContainer }}>{setupMessage} {copy.setupMore}</Text>
            </Card.Content>
          </Card>
        ) : null}

        <Card mode="contained" style={{ borderRadius: 12, backgroundColor: theme.colors.surface }}>
          <Card.Content style={{ gap: 12 }}>
            {account ? (
              <>
                <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>{copy.connected}</Text>
                <Text variant="titleMedium">{account.name || account.email}</Text>
                {account.name ? <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>{account.email}</Text> : null}
                {lastBackup ? <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{copy.lastBackup}: {new Date(lastBackup.date).toLocaleString()}</Text> : null}
                {lastBackup && localRevision !== null && localRevision !== lastBackup.dataRevision ? (
                  <Text variant="bodySmall" style={{ color: theme.colors.error }}>{copy.changedSinceBackup}</Text>
                ) : null}
                <Button mode="contained" icon="cloud-upload-outline" onPress={backupNow} loading={working} disabled={working} contentStyle={{ height: 48 }}>{copy.backupNow}</Button>
                <Button mode="text" onPress={disconnect} disabled={working} textColor={theme.colors.error}>{copy.disconnect}</Button>
              </>
            ) : (
              <>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>{copy.notConnected}</Text>
                <Button mode="contained" icon="google-drive" onPress={connect} loading={working} disabled={working || Boolean(setupMessage)} contentStyle={{ height: 48 }}>{copy.connect}</Button>
              </>
            )}
          </Card.Content>
        </Card>

        {account ? (
          <Card mode="contained" style={{ borderRadius: 12, backgroundColor: theme.colors.surface }}>
            <Card.Title title={copy.backups} titleVariant="titleMedium" />
            <Card.Content>
              <Button mode="text" icon="refresh" onPress={() => void refreshBackups().catch((error) => notify(getReadableError(error, copy.error)))} disabled={working}>{copy.refresh}</Button>
              <Divider style={{ marginVertical: 6 }} />
              {!files.length ? <Text variant="bodyMedium" style={{ paddingVertical: 12, color: theme.colors.onSurfaceVariant }}>{copy.noBackups}</Text> : files.map((file) => (
                <List.Item
                  key={file.id}
                  title={new Date(file.modifiedTime).toLocaleString()}
                  description={`${copy.counts(file.counts.todos, file.counts.notes, file.counts.links)} · ${copy.size(file.size)}`}
                  left={({ color }) => <List.Icon icon="cloud-download-outline" color={color} />}
                  right={() => <Button compact mode="text" onPress={() => void prepareRestore(file)} disabled={working}>{copy.restore}</Button>}
                  titleStyle={{ fontFamily: "Inter_500Medium" }}
                  style={{ paddingLeft: 0 }}
                />
              ))}
            </Card.Content>
          </Card>
        ) : null}
      </ScrollView>

      <Dialog visible={preview !== null} onDismiss={() => !working && setPreview(null)} style={DIALOG_SURFACE_STYLE}>
        <Dialog.Title>{copy.restoreTitle}</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>{copy.restoreBody}</Text>
          {preview ? <Text variant="labelLarge" style={{ marginTop: 14 }}>{copy.counts(preview.backup.data.todos.length, preview.backup.data.notes.length, preview.backup.data.links.length)}</Text> : null}
          <View style={{ marginTop: 16, gap: 8 }}>
            <Button mode="contained" onPress={() => void restore("merge")} disabled={working}>{copy.mergeRestore}</Button>
            <Button mode="outlined" buttonColor={theme.colors.surface} textColor={theme.colors.error} onPress={() => void restore("replace")} disabled={working}>{copy.replaceRestore}</Button>
          </View>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={() => setPreview(null)} disabled={working}>{copy.cancel}</Button>
        </Dialog.Actions>
      </Dialog>
      <Snackbar visible={messageVisible} onDismiss={() => setMessageVisible(false)}>{message}</Snackbar>
    </SafeAreaView>
  );
}
