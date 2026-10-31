import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import {
  Card,
  Button,
  Dialog,
  Divider,
  IconButton,
  List,
  Text,
  useTheme,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_COLORS } from "@/constants/app";
import { SETTINGS_SECTIONS, type SettingsSection } from "@/constants/settings";
import { getSettingsCopy } from "@/localization/screens/settings";
import { useAppSettings } from "@/settings/AppSettingsProvider";

function getLocalizedSection(section: SettingsSection, language: "en" | "ta" | "hi") {
  const copy = getSettingsCopy(language);
  const labels = {
    "google-drive": [copy.googleDrive, copy.googleDriveDescription],
    "manage-data": [copy.manageData, copy.manageDataDescription],
    "app-settings": [copy.appSettings, copy.appSettingsDescription],
    "help-feedback": [copy.helpFeedback, copy.helpFeedbackDescription],
    about: [copy.about, copy.aboutDescription],
  } as const;
  return { title: labels[section.id][0], description: labels[section.id][1] };
}

function SettingsRow({
  section,
  onPress,
}: {
  section: SettingsSection;
  onPress: () => void;
}) {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getSettingsCopy(settings.language);
  const localizedSection = getLocalizedSection(section, settings.language);

  return (
    <List.Item
      title={localizedSection.title}
      description={localizedSection.description}
      onPress={onPress}
      left={({ color }) => (
        <View style={{ width: 38, alignItems: "center", justifyContent: "center" }}>
          <MaterialCommunityIcons
            name={section.icon as React.ComponentProps<typeof MaterialCommunityIcons>["name"]}
            size={21}
            color={color}
          />
        </View>
      )}
      right={() => (
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          {section.id === "google-drive" ? (
            <Text variant="labelSmall" style={{ color: APP_COLORS.textSecondary }}>
              {copy.notConnected}
            </Text>
          ) : null}
          <MaterialCommunityIcons
            name="chevron-right"
            size={20}
            color={theme.colors.onSurfaceVariant}
            style={{ marginLeft: 4 }}
          />
        </View>
      )}
      titleStyle={{ fontFamily: "Inter_500Medium", color: theme.colors.onSurface }}
      descriptionStyle={{ color: theme.colors.onSurfaceVariant }}
      style={{ paddingVertical: 10, paddingLeft: 16, paddingRight: 12 }}
      accessibilityLabel={`${localizedSection.title}, ${localizedSection.description}`}
    />
  );
}

export default function SettingsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { settings } = useAppSettings();
  const [selectedSection, setSelectedSection] = useState<SettingsSection | null>(null);
  const copy = getSettingsCopy(settings.language);

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "left", "right"]}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingTop: 4 }}>
        <IconButton icon="arrow-left" accessibilityLabel={copy.back} onPress={() => router.back()} />
        <Text variant="titleMedium" style={{ flex: 1, textAlign: "center", marginRight: 48, fontFamily: "Inter_600SemiBold" }}>
          {copy.title}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 }}>
        <Text variant="bodyMedium" style={{ marginBottom: 20, color: theme.colors.onSurfaceVariant }}>
          {copy.subtitle}
        </Text>
        <Card mode="contained" style={{ borderRadius: 8, backgroundColor: theme.colors.surface }}>
          {SETTINGS_SECTIONS.map((section, index) => (
            <View key={section.id}>
              <SettingsRow
                section={section}
                onPress={() => {
                  if (section.id === "about") {
                    router.push("/settings/about");
                    return;
                  }
                  if (section.id === "app-settings") {
                    router.push("/settings/app");
                    return;
                  }
                  if (section.id === "help-feedback") {
                    router.push("/settings/help-feedback");
                    return;
                  }

                  setSelectedSection(section);
                }}
              />
              {index < SETTINGS_SECTIONS.length - 1 ? (
                <Divider style={{ marginLeft: 54 }} />
              ) : null}
            </View>
          ))}
        </Card>
      </ScrollView>

      <Dialog
        visible={selectedSection !== null}
        onDismiss={() => setSelectedSection(null)}
        style={{ borderRadius: 8 }}
      >
        <Dialog.Title>{selectedSection ? getLocalizedSection(selectedSection, settings.language).title : copy.nextTitle}</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {copy.nextDescription}
          </Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={() => setSelectedSection(null)}>{copy.dismiss}</Button>
        </Dialog.Actions>
      </Dialog>
    </SafeAreaView>
  );
}
