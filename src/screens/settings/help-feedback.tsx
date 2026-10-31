import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as Clipboard from "expo-clipboard";
import * as MailComposer from "expo-mail-composer";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Button, Card, Divider, IconButton, List, Snackbar, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_NAME } from "@/constants/app";
import { DEVELOPER_CONTACT } from "@/constants/settings";

const HELP_TOPICS = [
  {
    icon: "checkbox-marked-circle-outline",
    title: "Todos",
    description: "Create tasks, set due dates and priorities, and track completion.",
  },
  {
    icon: "note-text-outline",
    title: "Notes",
    description: "Capture ideas and information, then pin notes you want to find quickly.",
  },
  {
    icon: "link-variant",
    title: "Links",
    description: "Save useful web addresses with a title and description, and favourite key links.",
  },
] as const;

export default function HelpFeedbackScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [snackbarMessage, setSnackbarMessage] = useState("");

  const emailDeveloper = async () => {
    try {
      const isAvailable = await MailComposer.isAvailableAsync();
      if (!isAvailable) {
        setSnackbarMessage("Email isn't available here. Use Copy email to copy the address.");
        return;
      }

      await MailComposer.composeAsync({
        recipients: [DEVELOPER_CONTACT.email],
        subject: `${APP_NAME} help and feedback`,
      });
    } catch {
      setSnackbarMessage("Could not open email on this device.");
    }
  };

  const copyEmail = async () => {
    try {
      await Clipboard.setStringAsync(DEVELOPER_CONTACT.email);
      setSnackbarMessage("Email address copied.");
    } catch {
      setSnackbarMessage(`Copy failed. Email ${DEVELOPER_CONTACT.email} directly.`);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "left", "right"]}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingTop: 4 }}>
        <IconButton icon="arrow-left" accessibilityLabel="Back" onPress={() => router.back()} />
        <Text
          variant="titleMedium"
          style={{ flex: 1, textAlign: "center", marginRight: 48, fontFamily: "Inter_600SemiBold" }}
        >
          Help & Feedback
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 }}>
        <Text variant="titleMedium" style={{ fontFamily: "Inter_600SemiBold", marginBottom: 6 }}>
          Using {APP_NAME}
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 16 }}>
          A quick guide to the main parts of your workspace.
        </Text>

        <Card mode="contained" style={{ borderRadius: 8, backgroundColor: theme.colors.surface }}>
          {HELP_TOPICS.map((topic, index) => (
            <View key={topic.title}>
              <List.Item
                title={topic.title}
                description={topic.description}
                descriptionNumberOfLines={3}
                left={({ color }) => <List.Icon icon={topic.icon} color={color} />}
                titleStyle={{ fontFamily: "Inter_500Medium" }}
                style={{ paddingVertical: 8, paddingLeft: 16 }}
              />
              {index < HELP_TOPICS.length - 1 ? <Divider style={{ marginLeft: 56 }} /> : null}
            </View>
          ))}
        </Card>

        <Text variant="titleMedium" style={{ fontFamily: "Inter_600SemiBold", marginTop: 28, marginBottom: 6 }}>
          Need more help?
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 16 }}>
          Send a question, report an issue, or share an idea with the developer.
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
              Copy email
            </Button>
            <Button mode="contained" icon="email-outline" onPress={emailDeveloper}>
              Email feedback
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
