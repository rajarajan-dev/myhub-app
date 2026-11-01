import type { CreateNoteInput, Note, UpdateNoteInput } from "@/data";
import {
  deleteNote,
  filterNotes,
  getNoteForm,
  getNotePreview,
  saveNote,
  toggleNotePinned,
  type NoteCommands,
} from "../notes.logic";

function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: "note-1",
    title: "Project ideas",
    content: "Dark mode\nWidget support",
    isPinned: false,
    groupId: null,
    createdAt: "2026-10-30T09:00:00.000Z",
    updatedAt: "2026-10-30T09:00:00.000Z",
    deletedAt: null,
    ...overrides,
  };
}

function makeCommands(): jest.Mocked<NoteCommands> {
  return {
    create: jest.fn(async (_input: CreateNoteInput) => makeNote()),
    update: jest.fn(async (_id: string, _input: UpdateNoteInput) => makeNote()),
    softDelete: jest.fn(async (_id: string) => true),
  };
}

describe("Notes screen logic", () => {
  it("maps saved note fields to the edit form and provides a blank create form", () => {
    expect(getNoteForm()).toEqual({ title: "", content: "", isPinned: false, groupId: null });
    expect(getNoteForm(makeNote({ isPinned: true }))).toEqual({
      title: "Project ideas",
      content: "Dark mode\nWidget support",
      isPinned: true,
      groupId: null,
    });
  });

  it("filters by pin state and searches title and content without case sensitivity", () => {
    const notes = [
      makeNote(),
      makeNote({ id: "pinned", title: "Reading list", content: "Books to read", isPinned: true }),
    ];

    expect(filterNotes(notes, "pinned", "")).toEqual([notes[1]]);
    expect(filterNotes(notes, "all", "WIDGET")).toEqual([notes[0]]);
  });

  it("searches formatted Markdown using its readable text", () => {
    const note = makeNote({ content: "## **Roadmap**\n\n- Ship *dark mode*\n- [Design](https://example.com)" });

    expect(filterNotes([note], "all", "dark mode")).toEqual([note]);
    expect(filterNotes([note], "all", "https://example.com")).toEqual([]);
  });

  it("sorts recent notes by update timestamp newest first", () => {
    const older = makeNote({ id: "older", updatedAt: "2026-10-29T09:00:00.000Z" });
    const newer = makeNote({ id: "newer", updatedAt: "2026-10-31T09:00:00.000Z" });

    expect(filterNotes([older, newer], "recent", "").map((note) => note.id)).toEqual([
      "newer",
      "older",
    ]);
  });

  it("creates a note and updates an existing note through repository commands", async () => {
    const commands = makeCommands();
    const form = { title: "Plan", content: "First draft", isPinned: true, groupId: null };
    const existing = makeNote();

    await expect(saveNote(commands, form)).resolves.toBe("created");
    await expect(saveNote(commands, form, existing)).resolves.toBe("updated");

    expect(commands.create).toHaveBeenCalledWith(form);
    expect(commands.update).toHaveBeenCalledWith(existing.id, form);
  });

  it("toggles pin state and soft-deletes by stable note ID", async () => {
    const commands = makeCommands();
    const note = makeNote();

    await toggleNotePinned(commands, note);
    await expect(deleteNote(commands, note)).resolves.toBe(true);

    expect(commands.update).toHaveBeenCalledWith(note.id, { isPinned: true });
    expect(commands.softDelete).toHaveBeenCalledWith(note.id);
  });

  it("creates a readable preview without changing the stored content", () => {
    expect(getNotePreview("  one\n\n two  ")).toBe("one two");
    expect(getNotePreview("## **Ideas**\n\n- One\n- [Two](https://example.com)")).toBe("Ideas One Two");
  });
});
