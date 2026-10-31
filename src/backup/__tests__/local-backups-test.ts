import { getRecoveryFileNamesToRemove, MAX_RECOVERY_COPIES } from "../local-backups";

describe("restore recovery copy retention", () => {
  it("keeps the newest recovery copies and identifies older ones for removal", () => {
    const names = Array.from({ length: MAX_RECOVERY_COPIES + 2 }, (_, index) =>
      `before-restore-2026-10-31T10-00-${String(index).padStart(2, "0")}-000Z.json`,
    );

    expect(getRecoveryFileNamesToRemove(names)).toEqual([
      "before-restore-2026-10-31T10-00-01-000Z.json",
      "before-restore-2026-10-31T10-00-00-000Z.json",
    ]);
  });

  it("does not select unrelated files for removal", () => {
    expect(getRecoveryFileNamesToRemove(["manual-export.json", "before-restore-old.txt"])).toEqual([]);
  });
});
