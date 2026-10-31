import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { StatusBar } from "expo-status-bar";
import { ScrollView, View } from "react-native";
import { Card, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import type { FeaturePlaceholderConfig } from "@/constants/featurePlaceholders";

type Props = {
  feature: FeaturePlaceholderConfig;
};

export default function FeaturePlaceholderScreen({ feature }: Props) {
  const theme = useTheme();

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24 }}>
        <Text
          variant="headlineSmall"
          style={{ color: theme.colors.onSurface }}
        >
          {feature.title}
        </Text>
        <Text
          variant="bodyMedium"
          style={{ marginTop: 8, color: theme.colors.onSurfaceVariant }}
        >
          {feature.description}
        </Text>

        <Card mode="contained" style={{ marginTop: 24, backgroundColor: theme.colors.surface }}>
          <Card.Content style={{ paddingVertical: 0 }}>
            {feature.items.map((item, index) => (
              <View
                key={item.title}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 14,
                  borderBottomWidth: index === feature.items.length - 1 ? 0 : 1,
                  borderBottomColor: theme.colors.outlineVariant,
                }}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    marginRight: 12,
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 12,
                    backgroundColor: feature.accentBackground,
                  }}
                >
                  <MaterialCommunityIcons
                    name={item.icon}
                    size={20}
                    color={feature.accentColor}
                  />
                </View>
                <View className="flex-1">
                  <Text
                    variant="titleSmall"
                    numberOfLines={1}
                    style={{ color: theme.colors.onSurface, fontFamily: "Inter_600SemiBold" }}
                  >
                    {item.title}
                  </Text>
                  <Text
                    variant="bodySmall"
                    numberOfLines={1}
                    style={{ marginTop: 4, color: theme.colors.onSurfaceVariant }}
                  >
                    {item.detail}
                  </Text>
                </View>
              </View>
            ))}
          </Card.Content>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
