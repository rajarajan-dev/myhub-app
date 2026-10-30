import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { Button, Text } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Index() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F8FAFC" }}>
      <StatusBar style="dark" />
      <View className="flex-1 items-center px-8 pb-20">
        <View className="flex-1 items-center justify-center">
          <Image
            source={require("@/assets/onboarding/01_app_logo.png")}
            contentFit="contain"
            accessibilityLabel="MyHub logo"
            style={{ width: 136, height: 112 }}
          />
          <Text variant="headlineSmall" style={{ marginTop: 12, color: "#0F172A" }}>
            MyHub
          </Text>
          <Text
            variant="bodyMedium"
            style={{ marginTop: 8, maxWidth: 260, textAlign: "center", color: "#64748B" }}
          >
            Organize your thoughts, tasks and links
          </Text>
        </View>

        <Button
          mode="contained"
          accessibilityLabel="Get Started"
          buttonColor="#2563EB"
          textColor="#FFFFFF"
          contentStyle={{ height: 48 }}
          style={{ width: "100%", borderRadius: 12 }}
        >
          Get Started
        </Button>
      </View>
    </SafeAreaView>
  );
}
