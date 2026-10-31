import { Platform } from "react-native";
import { GOOGLE_DRIVE_APPDATA_SCOPE } from "./google-drive";

export type ConnectedGoogleAccount = { id: string; name: string | null; email: string };

const IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
const IOS_URL_SCHEME = process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME;
const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const GOOGLE_DRIVE_ENABLED = process.env.EXPO_PUBLIC_GOOGLE_DRIVE_ENABLED === "true";

export type GoogleAuthPlatform = "ios" | "android" | string;
export type GoogleAuthConfiguration = {
  enabled: boolean;
  iosClientId?: string;
  iosUrlScheme?: string;
  webClientId?: string;
};

export function getGoogleAuthSetupMessageFor(
  platform: GoogleAuthPlatform,
  configuration: GoogleAuthConfiguration,
): string | null {
  if (platform !== "ios" && platform !== "android") {
    return "Google Drive backup is available in the iOS and Android apps.";
  }
  if (!configuration.enabled) {
    return "Google Drive is disabled until OAuth clients, app identifiers, and signing fingerprints are configured in Google Cloud.";
  }
  if (!configuration.webClientId) {
    return "Add the Google web OAuth client ID to the app configuration, then create a development build.";
  }
  if (platform === "ios" && (!configuration.iosClientId || !configuration.iosUrlScheme)) {
    return "Add the Google iOS OAuth client ID and URL scheme to the native app configuration, then create a development build.";
  }
  return null;
}

export function getGoogleAuthSetupMessage(): string | null {
  return getGoogleAuthSetupMessageFor(Platform.OS, {
    enabled: GOOGLE_DRIVE_ENABLED,
    iosClientId: IOS_CLIENT_ID,
    iosUrlScheme: IOS_URL_SCHEME,
    webClientId: WEB_CLIENT_ID,
  });
}

async function getNativeGoogleSignIn() {
  if (getGoogleAuthSetupMessage()) throw new Error(getGoogleAuthSetupMessage()!);
  return import("@react-native-google-signin/google-signin");
}

export async function connectGoogleAccount(): Promise<{ account: ConnectedGoogleAccount; accessToken: string } | null> {
  const { GoogleSignin } = await getNativeGoogleSignIn();
  GoogleSignin.configure({
    iosClientId: IOS_CLIENT_ID,
    webClientId: WEB_CLIENT_ID,
    scopes: [GOOGLE_DRIVE_APPDATA_SCOPE],
  });
  if (Platform.OS === "android") await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const signIn = await GoogleSignin.signIn();
  if (signIn.type !== "success") return null;

  const scopeGrant = await GoogleSignin.addScopes({ scopes: [GOOGLE_DRIVE_APPDATA_SCOPE] });
  if (!scopeGrant || scopeGrant.type !== "success") return null;
  const { accessToken } = await GoogleSignin.getTokens();
  const profile = scopeGrant.data.user;
  return { account: { id: profile.id, name: profile.name, email: profile.email }, accessToken };
}

export async function getGoogleAccessToken(): Promise<string> {
  const setupMessage = getGoogleAuthSetupMessage();
  if (setupMessage) throw new Error(setupMessage);
  const { GoogleSignin } = await getNativeGoogleSignIn();
  GoogleSignin.configure({ iosClientId: IOS_CLIENT_ID, webClientId: WEB_CLIENT_ID, scopes: [GOOGLE_DRIVE_APPDATA_SCOPE] });
  const currentUser = GoogleSignin.getCurrentUser();
  if (!currentUser) throw new Error("Reconnect your Google account to continue.");
  const scopeGrant = await GoogleSignin.addScopes({ scopes: [GOOGLE_DRIVE_APPDATA_SCOPE] });
  if (!scopeGrant || scopeGrant.type !== "success") {
    throw new Error("Google Drive permission is required to create or restore backups.");
  }
  const { accessToken } = await GoogleSignin.getTokens();
  if (!accessToken) throw new Error("Google did not return an access token. Reconnect your account and try again.");
  return accessToken;
}

export async function disconnectGoogleAccount(): Promise<void> {
  const { GoogleSignin } = await import("@react-native-google-signin/google-signin");
  await GoogleSignin.signOut();
}
