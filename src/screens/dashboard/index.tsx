import { StatusBar } from "expo-status-bar";
import { ScrollView, View } from "react-native";
import { Card, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_COLORS } from "@/constants/app";
import { DASHBOARD_COPY, DASHBOARD_SUMMARY } from "@/constants/dashboard";

export default function DashboardScreen() {
  const theme = useTheme();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24 }}>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {DASHBOARD_COPY.eyebrow}
        </Text>
        <Text
          variant="headlineSmall"
          style={{ marginTop: 4, color: theme.colors.onSurface }}
        >
          {DASHBOARD_COPY.title}
        </Text>
        <Text
          variant="bodyMedium"
          style={{ marginTop: 8, color: theme.colors.onSurfaceVariant }}
        >
          {DASHBOARD_COPY.description}
        </Text>

        <View className="mt-8 flex-row gap-3">
          {DASHBOARD_SUMMARY.map((item) => (
            <Card
              key={item.label}
              mode="contained"
              style={{ flex: 1, backgroundColor: item.background }}
            >
              <Card.Content>
                <Text
                  variant="headlineSmall"
                  style={{ color: item.color, fontFamily: "Inter_700Bold" }}
                >
                  {item.count}
                </Text>
                <Text
                  variant="labelMedium"
                  style={{ marginTop: 4, color: APP_COLORS.textOnFeature }}
                >
                  {item.label}
                </Text>
              </Card.Content>
            </Card>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
