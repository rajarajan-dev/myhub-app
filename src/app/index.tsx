import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { useTheme } from "react-native-paper";
import { getStartupRoute } from "@/screens/startup/startup.logic";

export default function StartupScreen() {
  const theme = useTheme();

  useEffect(() => {
    let active = true;
    void getStartupRoute(AsyncStorage).then((route) => {
      if (active) router.replace(route);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <View className="flex-1 items-center justify-center" style={{ backgroundColor: theme.colors.background }}>
      <ActivityIndicator color={theme.colors.primary} />
    </View>
  );
}
