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
import type { AppSettings, DefaultView, DateFormatPreference, ThemePreference, LanguagePreference } from "@/settings/app-settings";
import { getAppSettingsCopy } from "@/localization/screens/app-settings";
import { DIALOG_SURFACE_STYLE } from "@/theme/paper";

type ChoiceSetting = "theme" | "defaultView" | "dateFormat" | "language";
type ChoiceValue = string;

export default function AppSettingsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { settings, updateSettings } = useAppSettings();
  const copy = getAppSettingsCopy(settings.language);
  const choices: Record<ChoiceSetting, readonly { value: ChoiceValue; label: string }[]> = {
    theme: [
      { value: "system", label: copy.system },
      { value: "light", label: copy.light },
      { value: "dark", label: copy.dark },
    ],
    defaultView: [
      { value: "dashboard", label: copy.dashboard },
      { value: "todos", label: copy.todos },
      { value: "notes", label: copy.notes },
      { value: "links", label: copy.links },
    ],
    dateFormat: [
      { value: "system", label: copy.systemDefault },
      { value: "dd-mm-yyyy", label: "DD/MM/YYYY" },
      { value: "mm-dd-yyyy", label: "MM/DD/YYYY" },
      { value: "yyyy-mm-dd", label: "YYYY-MM-DD" },
    ],
    language: [
      { value: "en", label: "English" },
      { value: "ta", label: "தமிழ்" },
      { value: "hi", label: "हिन्दी" },
    ],
  };
  const choiceTitles: Record<ChoiceSetting, string> = {
    theme: copy.theme,
    defaultView: copy.defaultView,
    dateFormat: copy.dateFormat,
    language: copy.language,
  };
  const [activeChoice, setActiveChoice] = useState<ChoiceSetting | null>(null);
  const [snackbar, setSnackbar] = useState("");

  const saveChoice = async (setting: ChoiceSetting, value: ChoiceValue) => {
    const update: Partial<AppSettings> = setting === "theme"
      ? { theme: value as ThemePreference }
      : setting === "defaultView"
        ? { defaultView: value as DefaultView }
        : setting === "dateFormat"
          ? { dateFormat: value as DateFormatPreference }
          : { language: value as LanguagePreference };
    try {
      await updateSettings(update);
      setActiveChoice(null);
    } catch {
      setSnackbar(copy.saveError);
    }
  };

  const openChoice = (setting: ChoiceSetting) => setActiveChoice(setting);

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "left", "right"]}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingTop: 4 }}>
        <IconButton icon="arrow-left" accessibilityLabel={copy.back} onPress={() => router.back()} />
        <Text variant="titleMedium" style={{ flex: 1, textAlign: "center", marginRight: 48, fontFamily: "Inter_600SemiBold" }}>
          {copy.title}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 28 }}>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 18 }}>
          {copy.subtitle}
        </Text>
        <Card mode="contained" style={{ borderRadius: 8, backgroundColor: theme.colors.surface }}>
          <List.Item
            title={copy.theme}
            description={copy.themeDescription}
            onPress={() => openChoice("theme")}
            left={({ color }) => <List.Icon icon="theme-light-dark" color={color} />}
            right={() => <Text variant="bodySmall" style={{ alignSelf: "center", color: theme.colors.onSurfaceVariant }}>{choices.theme.find((choice) => choice.value === settings.theme)?.label}</Text>}
            titleStyle={{ fontFamily: "Inter_500Medium" }}
            style={{ paddingLeft: 16 }}
          />
          <Divider style={{ marginLeft: 56 }} />
          <List.Item
            title={copy.defaultView}
            description={copy.defaultViewDescription}
            onPress={() => openChoice("defaultView")}
            left={({ color }) => <List.Icon icon="home-outline" color={color} />}
            right={() => <Text variant="bodySmall" style={{ alignSelf: "center", color: theme.colors.onSurfaceVariant }}>{choices.defaultView.find((choice) => choice.value === settings.defaultView)?.label}</Text>}
            titleStyle={{ fontFamily: "Inter_500Medium" }}
            style={{ paddingLeft: 16 }}
          />
          <Divider style={{ marginLeft: 56 }} />
          <List.Item
            title={copy.showCompleted}
            description={copy.showCompletedDescription}
            left={({ color }) => <List.Icon icon="check-all" color={color} />}
            right={() => (
              <Switch
                value={settings.showCompletedTodos}
                onValueChange={(value) => {
                  void updateSettings({ showCompletedTodos: value }).catch(() => setSnackbar(copy.saveError));
                }}
                accessibilityLabel={copy.showCompleted}
              />
            )}
            titleStyle={{ fontFamily: "Inter_500Medium" }}
            style={{ paddingVertical: 8, paddingLeft: 16 }}
          />
        </Card>

        <Text variant="titleSmall" style={{ fontFamily: "Inter_600SemiBold", marginTop: 24, marginBottom: 12 }}>
          {copy.regional}
        </Text>
        <Card mode="contained" style={{ borderRadius: 8, backgroundColor: theme.colors.surface }}>
          <List.Item
            title={copy.dateFormat}
            description={copy.dateFormatDescription}
            onPress={() => openChoice("dateFormat")}
            left={({ color }) => <List.Icon icon="calendar-month-outline" color={color} />}
            right={() => <Text variant="bodySmall" style={{ alignSelf: "center", color: theme.colors.onSurfaceVariant }}>{choices.dateFormat.find((choice) => choice.value === settings.dateFormat)?.label}</Text>}
            titleStyle={{ fontFamily: "Inter_500Medium" }}
            style={{ paddingLeft: 16 }}
          />
          <Divider style={{ marginLeft: 56 }} />
          <List.Item
            title={copy.language}
            description={copy.languageDescription}
            onPress={() => openChoice("language")}
            left={({ color }) => <List.Icon icon="translate" color={color} />}
            right={() => <Text variant="bodySmall" style={{ alignSelf: "center", color: theme.colors.onSurfaceVariant }}>{choices.language.find((choice) => choice.value === settings.language)?.label}</Text>}
            titleStyle={{ fontFamily: "Inter_500Medium" }}
            style={{ paddingLeft: 16 }}
          />
        </Card>
      </ScrollView>

      <Dialog visible={activeChoice !== null} onDismiss={() => setActiveChoice(null)} style={DIALOG_SURFACE_STYLE}>
        <Dialog.Title>{activeChoice ? choiceTitles[activeChoice] : ""}</Dialog.Title>
        <Dialog.Content>
          {activeChoice ? (
            <RadioButton.Group
              value={String(settings[activeChoice] ?? "en")}
              onValueChange={(value) => void saveChoice(activeChoice, value)}
            >
              {choices[activeChoice].map((choice) => (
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
