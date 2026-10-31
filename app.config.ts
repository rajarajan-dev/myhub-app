import type { ConfigContext, ExpoConfig } from "expo/config";

const GOOGLE_SIGN_IN_PLUGIN = "@react-native-google-signin/google-signin";

export default ({ config }: ConfigContext): ExpoConfig => {
  const plugins = (config.plugins ?? []).filter((plugin) => {
    const name = typeof plugin === "string" ? plugin : plugin[0];
    return name !== GOOGLE_SIGN_IN_PLUGIN;
  });
  const iosUrlScheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME;
  if (iosUrlScheme) plugins.push([GOOGLE_SIGN_IN_PLUGIN, { iosUrlScheme }]);
  return {
    ...config,
    name: config.name ?? "MyHub",
    slug: config.slug ?? "myhub-app",
    plugins,
  };
};
