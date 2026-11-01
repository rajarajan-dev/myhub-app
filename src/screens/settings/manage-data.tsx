import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Button, Card, Dialog, Divider, IconButton, Snackbar, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { getBackupCounts, type MyHubBackup } from "@/data/backup/backup-format";
import { chooseBackupFile, exportBackupFile, mergeBackup, replaceWithBackup } from "@/backup/local-backups";
import { getManageDataCopy } from "@/localization/screens/manage-data";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { DIALOG_SURFACE_STYLE } from "@/theme/paper";

export default function ManageDataScreen() {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getManageDataCopy(settings.language);
  const [working, setWorking] = useState(false);
  const [backup, setBackup] = useState<MyHubBackup | null>(null);
  const [message, setMessage] = useState("");
  const [messageVisible, setMessageVisible] = useState(false);

  const exportData = async () => {
    setWorking(true);
    try {
      await exportBackupFile();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : copy.error);
      setMessageVisible(true);
    } finally {
      setWorking(false);
    }
  };

  const importData = async () => {
    setWorking(true);
    try {
      const picked = await chooseBackupFile();
      if (!picked.canceled) setBackup(picked.backup);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : copy.error);
      setMessageVisible(true);
    } finally {
      setWorking(false);
    }
  };

  const confirmReplace = async () => {
    if (!backup) return;
    setWorking(true);
    try {
      await replaceWithBackup(backup);
      setBackup(null);
      setMessage(copy.success);
      setMessageVisible(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : copy.error);
      setMessageVisible(true);
    } finally {
      setWorking(false);
    }
  };

  const confirmMerge = async () => {
    if (!backup) return;
    setWorking(true);
    try {
      await mergeBackup(backup);
      setBackup(null);
      setMessage(copy.success);
      setMessageVisible(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : copy.error);
      setMessageVisible(true);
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
        <Card mode="contained" style={{ borderRadius: 12, backgroundColor: theme.colors.surface }}>
          <Card.Content style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <MaterialCommunityIcons name="database-export-outline" size={26} color={theme.colors.primary} />
              <Text variant="titleMedium" style={{ flex: 1 }}>{copy.includeCounts}</Text>
            </View>
            <Divider style={{ marginVertical: 8 }} />
            <Button mode="contained" icon="export-variant" onPress={exportData} loading={working} disabled={working} contentStyle={{ height: 48 }}>
              {copy.export}
            </Button>
            <Button mode="outlined" icon="import" onPress={importData} disabled={working} contentStyle={{ height: 48 }}>
              {copy.import}
            </Button>
          </Card.Content>
        </Card>
      </ScrollView>

      <Dialog visible={backup !== null} onDismiss={() => !working && setBackup(null)} style={DIALOG_SURFACE_STYLE}>
        <Dialog.Title>{copy.previewTitle}</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>{copy.previewBody}</Text>
          {backup ? <Text variant="labelLarge" style={{ marginTop: 14 }}>{copy.counts(getBackupCounts(backup).todos, getBackupCounts(backup).notes, getBackupCounts(backup).links)}</Text> : null}
          <View style={{ marginTop: 16, gap: 8 }}>
            <Button mode="outlined" onPress={confirmMerge} disabled={working}>{copy.merge}</Button>
            <Button mode="contained" buttonColor={theme.colors.error} onPress={confirmReplace} disabled={working}>{copy.replace}</Button>
          </View>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={() => setBackup(null)} disabled={working}>{copy.cancel}</Button>
        </Dialog.Actions>
      </Dialog>
      <Snackbar visible={messageVisible} onDismiss={() => setMessageVisible(false)}>{message}</Snackbar>
    </SafeAreaView>
  );
}
