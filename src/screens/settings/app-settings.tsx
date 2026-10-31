import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import {
  Card,
  Dialog,
  Divider,
  IconButton,
  List,
  RadioButton,
  Snackbar,
  Switch,
  Text,
  useTheme,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import type { AppSettings, DefaultView, DateFormatPreference, ThemePreference } from "@/settings/app-settings";

type ChoiceSetting = "theme" | "defaultView" | "dateFormat" | "language";
type ChoiceValue = string;

const CHOICES: Record<ChoiceSetting, readonly { value: ChoiceValue; label: string }[]> = {
  theme: [
    { value: "system", label: "System" },
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
  ],
  defaultView: [
    { value: "dashboard", label: "Dashboard" },
    { value: "todos", label: "Todos" },
    { value: "notes", label: "Notes" },
    { value: "links", label: "Links" },
  ],
  dateFormat: [
    { value: "system", label: "System default" },
    { value: "dd-mm-yyyy", label: "DD/MM/YYYY" },
    { value: "mm-dd-yyyy", label: "MM/DD/YYYY" },
    { value: "yyyy-mm-dd", label: "YYYY-MM-DD" },
  ],
  language: [{ value: "en", label: "English" }],
};

const TITLES: Record<ChoiceSetting, string> = {
  theme: "Theme",
  defaultView: "Default View",
  dateFormat: "Date Format",
  language: "Language",
};

function getChoiceLabel(setting: ChoiceSetting, value: string): string {
  return CHOICES[setting].find((choice) => choice.value === value)?.label ?? value;
}

export default function AppSettingsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { settings, updateSettings } = useAppSettings();
  const [activeChoice, setActiveChoice] = useState<ChoiceSetting | null>(null);
  const [snackbar, setSnackbar] = useState("");

  const saveChoice = async (setting: ChoiceSetting, value: ChoiceValue) => {
    const update: Partial<AppSettings> = setting === "theme"
      ? { theme: value as ThemePreference }
      : setting === "defaultView"
        ? { defaultView: value as DefaultView }
        : setting === "dateFormat"
          ? { dateFormat: value as DateFormatPreference }
          : { language: "en" };
    try {
      await updateSettings(update);
      setActiveChoice(null);
    } catch {
      setSnackbar("Your preference could not be saved.");
    }
  };

  const openChoice = (setting: ChoiceSetting) => setActiveChoice(setting);

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "left", "right"]}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingTop: 4 }}>
        <IconButton icon="arrow-left" accessibilityLabel="Back" onPress={() => router.back()} />
        <Text variant="titleMedium" style={{ flex: 1, textAlign: "center", marginRight: 48, fontFamily: "Inter_600SemiBold" }}>
          App Settings
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 28 }}>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 18 }}>
          Customize how MyHub looks and behaves.
        </Text>
        <Card mode="contained" style={{ borderRadius: 8, backgroundColor: theme.colors.surface }}>
          <List.Item
            title="Theme"
            description="Choose system, light, or dark appearance"
            onPress={() => openChoice("theme")}
            left={({ color }) => <List.Icon icon="theme-light-dark" color={color} />}
            right={() => <Text variant="bodySmall" style={{ alignSelf: "center", color: theme.colors.onSurfaceVariant }}>{getChoiceLabel("theme", settings.theme)}</Text>}
            titleStyle={{ fontFamily: "Inter_500Medium" }}
            style={{ paddingLeft: 16 }}
          />
          <Divider style={{ marginLeft: 56 }} />
          <List.Item
            title="Default View"
            description="Tab shown when MyHub opens"
            onPress={() => openChoice("defaultView")}
            left={({ color }) => <List.Icon icon="home-outline" color={color} />}
            right={() => <Text variant="bodySmall" style={{ alignSelf: "center", color: theme.colors.onSurfaceVariant }}>{getChoiceLabel("defaultView", settings.defaultView)}</Text>}
            titleStyle={{ fontFamily: "Inter_500Medium" }}
            style={{ paddingLeft: 16 }}
          />
          <Divider style={{ marginLeft: 56 }} />
          <List.Item
            title="Show Completed Todos"
            description="Include completed items in the All list"
            left={({ color }) => <List.Icon icon="check-all" color={color} />}
            right={() => (
              <Switch
                value={settings.showCompletedTodos}
                onValueChange={(value) => {
                  void updateSettings({ showCompletedTodos: value }).catch(() => setSnackbar("Your preference could not be saved."));
                }}
                accessibilityLabel="Show Completed Todos"
              />
            )}
            titleStyle={{ fontFamily: "Inter_500Medium" }}
            style={{ paddingVertical: 8, paddingLeft: 16 }}
          />
        </Card>

        <Text variant="titleSmall" style={{ fontFamily: "Inter_600SemiBold", marginTop: 24, marginBottom: 12 }}>
          Regional preferences
        </Text>
        <Card mode="contained" style={{ borderRadius: 8, backgroundColor: theme.colors.surface }}>
          <List.Item
            title="Date Format"
            description="Format dates shown in the app"
            onPress={() => openChoice("dateFormat")}
            left={({ color }) => <List.Icon icon="calendar-month-outline" color={color} />}
            right={() => <Text variant="bodySmall" style={{ alignSelf: "center", color: theme.colors.onSurfaceVariant }}>{getChoiceLabel("dateFormat", settings.dateFormat)}</Text>}
            titleStyle={{ fontFamily: "Inter_500Medium" }}
            style={{ paddingLeft: 16 }}
          />
          <Divider style={{ marginLeft: 56 }} />
          <List.Item
            title="Language"
            description="Currently available language"
            onPress={() => openChoice("language")}
            left={({ color }) => <List.Icon icon="translate" color={color} />}
            right={() => <Text variant="bodySmall" style={{ alignSelf: "center", color: theme.colors.onSurfaceVariant }}>English</Text>}
            titleStyle={{ fontFamily: "Inter_500Medium" }}
            style={{ paddingLeft: 16 }}
          />
        </Card>
      </ScrollView>

      <Dialog visible={activeChoice !== null} onDismiss={() => setActiveChoice(null)} style={{ borderRadius: 12 }}>
        <Dialog.Title>{activeChoice ? TITLES[activeChoice] : ""}</Dialog.Title>
        <Dialog.Content>
          {activeChoice ? (
            <RadioButton.Group
              value={String(settings[activeChoice] ?? "en")}
              onValueChange={(value) => void saveChoice(activeChoice, value)}
            >
              {CHOICES[activeChoice].map((choice) => (
                <RadioButton.Item key={choice.value} label={choice.label} value={choice.value} />
              ))}
            </RadioButton.Group>
          ) : null}
        </Dialog.Content>
      </Dialog>

      <Snackbar visible={Boolean(snackbar)} onDismiss={() => setSnackbar("")} duration={3000}>
        <Text>{snackbar}</Text>
      </Snackbar>
    </SafeAreaView>
  );
}
