import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as Clipboard from "expo-clipboard";
import * as MailComposer from "expo-mail-composer";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Button, Card, Divider, IconButton, List, Snackbar, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { DEVELOPER_CONTACT } from "@/constants/settings";
import { getHelpFeedbackCopy } from "@/localization/screens/help-feedback";
import { useAppSettings } from "@/settings/AppSettingsProvider";

export default function HelpFeedbackScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { settings } = useAppSettings();
  const copy = getHelpFeedbackCopy(settings.language);
  const topics = [
    { icon: "checkbox-marked-circle-outline", title: copy.todos, description: copy.todosDescription },
    { icon: "note-text-outline", title: copy.notes, description: copy.notesDescription },
    { icon: "link-variant", title: copy.links, description: copy.linksDescription },
  ];
  const [snackbarMessage, setSnackbarMessage] = useState("");

  const emailDeveloper = async () => {
    try {
      const isAvailable = await MailComposer.isAvailableAsync();
      if (!isAvailable) {
        setSnackbarMessage(copy.emailUnavailable);
        return;
      }

      await MailComposer.composeAsync({
        recipients: [DEVELOPER_CONTACT.email],
        subject: copy.emailSubject,
      });
    } catch {
        setSnackbarMessage(copy.emailOpenFailed);
    }
  };

  const copyEmail = async () => {
    try {
      await Clipboard.setStringAsync(DEVELOPER_CONTACT.email);
      setSnackbarMessage(copy.emailCopied);
    } catch {
      setSnackbarMessage(`${copy.copyFailed} ${DEVELOPER_CONTACT.email}`);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "left", "right"]}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingTop: 4 }}>
        <IconButton icon="arrow-left" accessibilityLabel={copy.back} onPress={() => router.back()} />
        <Text
          variant="titleMedium"
          style={{ flex: 1, textAlign: "center", marginRight: 48, fontFamily: "Inter_600SemiBold" }}
        >
          {copy.title}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 }}>
        <Text variant="titleMedium" style={{ fontFamily: "Inter_600SemiBold", marginBottom: 6 }}>
          {copy.using}
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 16 }}>
          {copy.guide}
        </Text>

        <Card mode="contained" style={{ borderRadius: 8, backgroundColor: theme.colors.surface }}>
          {topics.map((topic, index) => (
            <View key={topic.title}>
              <List.Item
                title={topic.title}
                description={topic.description}
                descriptionNumberOfLines={3}
                left={({ color }) => <List.Icon icon={topic.icon} color={color} />}
                titleStyle={{ fontFamily: "Inter_500Medium" }}
                style={{ paddingVertical: 8, paddingLeft: 16 }}
              />
              {index < topics.length - 1 ? <Divider style={{ marginLeft: 56 }} /> : null}
            </View>
          ))}
        </Card>

        <Text variant="titleMedium" style={{ fontFamily: "Inter_600SemiBold", marginTop: 28, marginBottom: 6 }}>
          {copy.needHelp}
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 16 }}>
          {copy.contactDescription}
        </Text>
        <Card mode="contained" style={{ borderRadius: 8, backgroundColor: theme.colors.surface }}>
          <List.Item
            title={DEVELOPER_CONTACT.name}
            description={DEVELOPER_CONTACT.email}
            left={({ color }) => <List.Icon icon="email-outline" color={color} />}
            titleStyle={{ fontFamily: "Inter_500Medium" }}
            style={{ paddingLeft: 16 }}
          />
          <Divider style={{ marginLeft: 56 }} />
          <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8, padding: 16 }}>
            <Button mode="text" icon="content-copy" onPress={() => void copyEmail()}>
              {copy.copyEmail}
            </Button>
            <Button mode="contained" icon="email-outline" onPress={emailDeveloper}>
              {copy.emailFeedback}
            </Button>
          </View>
        </Card>
      </ScrollView>
      <Snackbar
        visible={Boolean(snackbarMessage)}
        onDismiss={() => setSnackbarMessage("")}
        duration={4000}
      >
        <Text>
          {snackbarMessage}
        </Text>
      </Snackbar>
    </SafeAreaView>
  );
}
