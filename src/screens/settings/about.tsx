import Constants from "expo-constants";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Linking, ScrollView, View } from "react-native";
import { Card, Divider, IconButton, List, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_COLORS, APP_NAME } from "@/constants/app";
import { DEVELOPER_CONTACT } from "@/constants/settings";
import { getAboutCopy } from "@/localization/screens/about";
import { useAppSettings } from "@/settings/AppSettingsProvider";

const APP_VERSION = Constants.expoConfig?.version;
const PRIVACY_POLICY_URL = "https://raw.githubusercontent.com/rajarajan-dev/myhub-app/main/PRIVACY.md";

export default function AboutScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { settings } = useAppSettings();
  const copy = getAboutCopy(settings.language);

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

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 32 }}>
        <View style={{ alignItems: "center", paddingVertical: 24 }}>
          <View
            accessible
            accessibilityLabel={`${APP_NAME} app icon`}
            style={{
              width: 88,
              height: 88,
              borderRadius: 24,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: APP_COLORS.primaryLight,
              marginBottom: 16,
            }}
          >
            <Image
              source={require("@/assets/images/myhub-icon.png")}
              contentFit="contain"
              accessibilityLabel={`${APP_NAME} app icon`}
              style={{ width: 88, height: 88, borderRadius: 24 }}
            />
          </View>
          <Text variant="headlineSmall" style={{ color: theme.colors.onSurface }}>
            {APP_NAME}
          </Text>
          <Text
            variant="bodyMedium"
            style={{ color: theme.colors.onSurfaceVariant, textAlign: "center", marginTop: 8, maxWidth: 300 }}
          >
            {copy.description}
          </Text>
        </View>

        <Card mode="contained" style={{ borderRadius: 8, backgroundColor: theme.colors.surface }}>
          <List.Item
            title={copy.version}
            description={APP_VERSION ?? copy.unavailable}
            left={({ color }) => <List.Icon icon="information-outline" color={color} />}
            titleStyle={{ fontFamily: "Inter_500Medium" }}
          />
          <Divider style={{ marginLeft: 56 }} />
          <List.Item
            title={copy.availableOn}
            description={copy.platforms}
            left={({ color }) => <List.Icon icon="cellphone" color={color} />}
            titleStyle={{ fontFamily: "Inter_500Medium" }}
          />
          <Divider style={{ marginLeft: 56 }} />
          <List.Item
            title={copy.developer}
            description={DEVELOPER_CONTACT.name}
            left={({ color }) => <List.Icon icon="account-outline" color={color} />}
            titleStyle={{ fontFamily: "Inter_500Medium" }}
          />
          <Divider style={{ marginLeft: 56 }} />
          <List.Item
            title={copy.email}
            description={DEVELOPER_CONTACT.email}
            left={({ color }) => <List.Icon icon="email-outline" color={color} />}
            titleStyle={{ fontFamily: "Inter_500Medium" }}
          />
          <Divider style={{ marginLeft: 56 }} />
          <List.Item
            title={copy.privacy}
            left={({ color }) => <List.Icon icon="shield-account-outline" color={color} />}
            right={({ color }) => <List.Icon icon="open-in-new" color={color} />}
            titleStyle={{ fontFamily: "Inter_500Medium" }}
            onPress={() => void Linking.openURL(PRIVACY_POLICY_URL)}
            accessibilityRole="link"
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
