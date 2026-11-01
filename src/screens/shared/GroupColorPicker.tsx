import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Pressable, View } from "react-native";
import { GROUP_COLOR_OPTIONS, type GroupColor } from "@/constants/groups";

export function GroupColorPicker({ value, onChange, size = 28 }: { value: string; onChange: (color: GroupColor) => void; size?: number }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, paddingVertical: 6 }}>
      {GROUP_COLOR_OPTIONS.map((color) => {
        const selected = color === value;
        return (
          <Pressable
            key={color}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={`Group color ${color}`}
            onPress={() => onChange(color)}
            style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: "center", justifyContent: "center", borderWidth: selected ? 2 : 0, borderColor: "#0F172A" }}
          >
            {selected ? <MaterialCommunityIcons name="check" size={size * 0.55} color="#FFFFFF" /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
