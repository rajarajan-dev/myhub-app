import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Button, RadioButton, Snackbar, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_NAME, STORAGE_KEYS } from "@/constants/app";
import { getLanguageSelectionCopy } from "@/localization/screens/language-selection";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import type { LanguagePreference } from "@/settings/app-settings";

const LANGUAGE_OPTIONS: readonly LanguagePreference[] = ["en", "ta", "hi"];

export default function LanguageSelectionScreen() {
  const theme = useTheme();
  const { settings, updateSettings } = useAppSettings();
  const [selectedLanguage, setSelectedLanguage] = useState<LanguagePreference>(settings.language);
  const [saving, setSaving] = useState(false);
  const [errorVisible, setErrorVisible] = useState(false);
  const copy = getLanguageSelectionCopy(selectedLanguage);

  const continueToOnboarding = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await updateSettings({ language: selectedLanguage });
      await AsyncStorage.setItem(STORAGE_KEYS.languageSelected, "true");
      router.replace("/onboarding");
    } catch {
      setErrorVisible(true);
      setSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }}>
      <View className="flex-1 justify-center px-6">
        <Text variant="headlineSmall" style={{ color: theme.colors.primary, textAlign: "center", fontFamily: "Inter_700Bold" }}>
          {APP_NAME}
        </Text>
        <Text variant="headlineSmall" style={{ marginTop: 28, color: theme.colors.onSurface, textAlign: "center", fontFamily: "Inter_700Bold" }}>
          {copy.title}
        </Text>
        <Text variant="bodyMedium" style={{ marginTop: 10, marginBottom: 28, color: theme.colors.onSurfaceVariant, textAlign: "center" }}>
          {copy.subtitle}
        </Text>

        <RadioButton.Group
          value={selectedLanguage}
          onValueChange={(value) => setSelectedLanguage(value as LanguagePreference)}
        >
          {LANGUAGE_OPTIONS.map((language) => (
            <View
              key={language}
              className="mb-3 flex-row items-center rounded-xl border px-3"
              style={{
                borderColor: selectedLanguage === language ? theme.colors.primary : theme.colors.outlineVariant,
                backgroundColor: selectedLanguage === language ? theme.colors.primaryContainer : theme.colors.surface,
              }}
            >
              <RadioButton value={language} />
              <Text
                variant="titleMedium"
                onPress={() => setSelectedLanguage(language)}
                style={{ flex: 1, paddingVertical: 16, color: theme.colors.onSurface }}
              >
                {copy.languages[language]}
              </Text>
            </View>
          ))}
        </RadioButton.Group>

        <Button
          mode="contained"
          onPress={continueToOnboarding}
          loading={saving}
          disabled={saving}
          contentStyle={{ height: 48 }}
          style={{ marginTop: 18, borderRadius: 12 }}
          labelStyle={{ fontFamily: "Inter_600SemiBold" }}
        >
          {copy.continue}
        </Button>
      </View>
      <Snackbar visible={errorVisible} onDismiss={() => setErrorVisible(false)}>
        {copy.saveError}
      </Snackbar>
    </SafeAreaView>
  );
}
