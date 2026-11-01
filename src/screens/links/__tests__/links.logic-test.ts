import type { CreateLinkInput, LinkRecord, UpdateLinkInput } from "@/data";
import {
  deleteLink,
  filterLinks,
  getLinkForm,
  saveLink,
  toggleLinkFavorite,
  type LinkCommands,
} from "../links.logic";

function makeLink(overrides: Partial<LinkRecord> = {}): LinkRecord {
  return {
    id: "link-1",
    title: "React Native Docs",
    url: "https://reactnative.dev",
    description: "Official documentation",
    isFavorite: false,
    groupId: null,
    createdAt: "2026-10-31T09:00:00.000Z",
    updatedAt: "2026-10-31T09:00:00.000Z",
    deletedAt: null,
    ...overrides,
  };
}

function makeCommands(): jest.Mocked<LinkCommands> {
  return {
    create: jest.fn(async (_input: CreateLinkInput) => makeLink()),
    update: jest.fn(async (_id: string, _input: UpdateLinkInput) => makeLink()),
    softDelete: jest.fn(async (_id: string) => true),
  };
}

describe("Links screen logic", () => {
  it("prepares a blank form and maps a saved link to an edit form", () => {
    expect(getLinkForm()).toEqual({ title: "", url: "", description: "", isFavorite: false, groupId: null });
    expect(getLinkForm(makeLink({ description: null }))).toEqual({
      title: "React Native Docs",
      url: "https://reactnative.dev",
      description: "",
      isFavorite: false,
      groupId: null,
    });
  });

  it("filters links case-insensitively across title, URL, and description", () => {
    const links = [makeLink(), makeLink({ id: "figma", title: "Figma", url: "https://figma.com", description: null })];

    expect(filterLinks(links, "  NATIVE ")).toEqual([links[0]]);
    expect(filterLinks(links, "FIGMA")).toEqual([links[1]]);
    expect(filterLinks(links, "")).toEqual(links);
  });

  it("creates a link from the form with favourites off by default", async () => {
    const commands = makeCommands();
    const form = { title: "Docs", url: "https://example.com", description: "Reference", isFavorite: false, groupId: null };

    await expect(saveLink(commands, form)).resolves.toBe("created");
    expect(commands.create).toHaveBeenCalledWith({ ...form, isFavorite: false });
    expect(commands.update).not.toHaveBeenCalled();
  });

  it("updates the selected link and preserves its favourite status", async () => {
    const commands = makeCommands();
    const link = makeLink({ isFavorite: true });
    const form = { title: "Updated title", url: link.url, description: "Updated", isFavorite: true, groupId: null };

    await expect(saveLink(commands, form, link)).resolves.toBe("updated");
    expect(commands.update).toHaveBeenCalledWith(link.id, { ...form, isFavorite: true });
    expect(commands.create).not.toHaveBeenCalled();
  });

  it("toggles favourite state and soft-deletes using the saved record ID", async () => {
    const commands = makeCommands();
    const link = makeLink();

    await toggleLinkFavorite(commands, link);
    await expect(deleteLink(commands, link)).resolves.toBe(true);

    expect(commands.update).toHaveBeenCalledWith(link.id, { isFavorite: true });
    expect(commands.softDelete).toHaveBeenCalledWith(link.id);
  });
});
