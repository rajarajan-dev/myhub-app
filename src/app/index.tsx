import { Text, View } from "react-native";

export default function Index() {
  return (
    <View className="flex-1 items-center justify-center bg-background px-6">
      <View className="w-full max-w-sm rounded-3xl border border-border bg-surface p-8 shadow-sm">
        <Text className="font-sans-semibold text-secondary uppercase tracking-widest text-primary">
          NativeWind is working
        </Text>
        <Text className="mt-3 font-sans-bold text-screenTitle text-text-primary">
          MyHub – Stay Organized
        </Text>
        <Text className="mt-2 font-sans-semibold text-sectionHeading text-text-secondary">
          Your daily workspace
        </Text>
        <Text className="mt-2 font-sans text-body text-text-secondary">
          Manage your tasks, notes and links in one place.
        </Text>
        <View className="mt-6 h-12 items-center justify-center rounded-xl bg-primary px-5">
          <Text className="font-sans-semibold text-button text-white">
            Get started
          </Text>
        </View>
      </View>
    </View>
  );
}
