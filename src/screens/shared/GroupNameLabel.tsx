import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import type { ItemGroup } from "@/data";

export function GroupNameLabel({ groupId, groups }: { groupId: string | null; groups: ItemGroup[] }) {
  const theme = useTheme();
  const group = groups.find((itemGroup) => itemGroup.id === groupId);
  if (!group) return null;

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 }}>
      <MaterialCommunityIcons name="circle" size={9} color={group.color || theme.colors.onSurfaceVariant} />
      <Text variant="labelSmall" numberOfLines={1} style={{ flexShrink: 1, color: group.color || theme.colors.onSurfaceVariant, fontFamily: "Inter_500Medium" }}>{group.name}</Text>
    </View>
  );
}
