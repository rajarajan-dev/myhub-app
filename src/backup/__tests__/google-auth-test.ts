import { getGoogleAuthSetupMessageFor } from "../google-auth";

const completeConfiguration = {
  enabled: true,
  iosClientId: "ios-client.apps.googleusercontent.com",
  iosUrlScheme: "com.googleusercontent.apps.ios-client",
  webClientId: "web-client.apps.googleusercontent.com",
};

describe("Google Drive OAuth configuration", () => {
  it("allows fully configured iOS and Android clients", () => {
    expect(getGoogleAuthSetupMessageFor("ios", completeConfiguration)).toBeNull();
    expect(getGoogleAuthSetupMessageFor("android", completeConfiguration)).toBeNull();
  });

  it("keeps Drive unavailable outside the supported mobile platforms", () => {
    expect(getGoogleAuthSetupMessageFor("web", completeConfiguration)).toMatch(/iOS and Android/);
  });

  it("reports a disabled feature before checking client IDs", () => {
    expect(getGoogleAuthSetupMessageFor("android", { enabled: false })).toMatch(/disabled/);
  });

  it("requires the web client ID on both native platforms", () => {
    expect(getGoogleAuthSetupMessageFor("android", { ...completeConfiguration, webClientId: "" })).toMatch(/web OAuth client ID/);
    expect(getGoogleAuthSetupMessageFor("ios", { ...completeConfiguration, webClientId: undefined })).toMatch(/web OAuth client ID/);
  });

  it("requires the iOS client ID and callback scheme on iOS", () => {
    expect(getGoogleAuthSetupMessageFor("ios", { ...completeConfiguration, iosClientId: undefined })).toMatch(/iOS OAuth client ID and URL scheme/);
    expect(getGoogleAuthSetupMessageFor("ios", { ...completeConfiguration, iosUrlScheme: "" })).toMatch(/iOS OAuth client ID and URL scheme/);
  });
});
