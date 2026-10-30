import { Text, View } from "react-native";

export default function Index() {
  return (
    <View className="flex-1 items-center justify-center bg-slate-100 px-6">
      <View className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-sm">
        <Text className="text-sm font-semibold uppercase tracking-widest text-blue-600">
          NativeWind is working
        </Text>
        <Text className="mt-3 text-3xl font-bold text-slate-900">MyHub</Text>
        <Text className="mt-2 text-base leading-6 text-slate-600">
          Your tasks, notes, and favorite links—all in one place.
        </Text>
        <View className="mt-6 items-center rounded-xl bg-blue-600 px-5 py-3">
          <Text className="font-semibold text-white">Get started</Text>
        </View>
      </View>
    </View>
  );
}
