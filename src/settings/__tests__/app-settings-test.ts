import {
  DEFAULT_APP_SETTINGS,
  DEFAULT_VIEW_ROUTES,
  formatAppDate,
  parseAppSettings,
} from "../app-settings";

describe("app settings", () => {
  it("returns safe defaults for missing or malformed storage", () => {
    expect(parseAppSettings(null)).toEqual(DEFAULT_APP_SETTINGS);
    expect(parseAppSettings("not-json")).toEqual(DEFAULT_APP_SETTINGS);
  });

  it("validates persisted values and retains supported preferences", () => {
    expect(parseAppSettings(JSON.stringify({
      theme: "dark",
      defaultView: "notes",
      showCompletedTodos: false,
      dateFormat: "dd-mm-yyyy",
      language: "hi",
    }))).toEqual({
      theme: "dark",
      defaultView: "notes",
      showCompletedTodos: false,
      dateFormat: "dd-mm-yyyy",
      language: "hi",
    });
  });

  it("formats dates using each selected format", () => {
    expect(formatAppDate("2026-10-31", "dd-mm-yyyy")).toBe("31/10/2026");
    expect(formatAppDate("2026-10-31", "mm-dd-yyyy")).toBe("10/31/2026");
    expect(formatAppDate("2026-10-31", "yyyy-mm-dd")).toBe("2026-10-31");
  });

  it("maps a default view to its landing route", () => {
    expect(DEFAULT_VIEW_ROUTES.notes).toBe("/notes");
  });
});
