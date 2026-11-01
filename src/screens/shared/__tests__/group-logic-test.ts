import { filterByGroup } from "../group-logic";

describe("group filters", () => {
  const records = [{ id: "a", groupId: "work" }, { id: "b", groupId: null }, { id: "c", groupId: "home" }];

  it("keeps all records when All groups is selected", () => {
    expect(filterByGroup(records, undefined)).toEqual(records);
  });

  it("filters to ungrouped items", () => {
    expect(filterByGroup(records, null).map(({ id }) => id)).toEqual(["b"]);
  });

  it("filters to a selected group", () => {
    expect(filterByGroup(records, "work").map(({ id }) => id)).toEqual(["a"]);
  });
});
