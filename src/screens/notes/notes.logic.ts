import type { CreateNoteInput, Note, UpdateNoteInput } from "@/data";

export type NoteFilter = "all" | "pinned" | "recent";

export type NoteForm = {
  title: string;
  content: string;
  isPinned: boolean;
  groupId: string | null;
};

export type NoteCommands = {
  create(input: CreateNoteInput): Promise<Note>;
  update(id: string, input: UpdateNoteInput): Promise<Note | null>;
  softDelete(id: string): Promise<boolean>;
};

export const EMPTY_NOTE_FORM: NoteForm = {
  title: "",
  content: "",
  isPinned: false,
  groupId: null,
};

export function getNoteForm(note?: Note | null, defaultGroupId: string | null = null): NoteForm {
  if (!note) return { ...EMPTY_NOTE_FORM, groupId: defaultGroupId };
  return { title: note.title, content: note.content, isPinned: note.isPinned, groupId: note.groupId };
}

export function filterNotes(
  notes: readonly Note[],
  filter: NoteFilter,
  search: string,
): Note[] {
  const query = search.trim().toLocaleLowerCase();
  const filtered = notes.filter((note) => {
    if (filter === "pinned" && !note.isPinned) return false;
    if (!query) return true;
    return `${note.title} ${getPlainTextFromMarkdown(note.content)}`.toLocaleLowerCase().includes(query);
  });

  if (filter === "recent") {
    return filtered.sort((first, second) =>
      second.updatedAt.localeCompare(first.updatedAt),
    );
  }
  return filtered;
}

export async function saveNote(
  repository: NoteCommands,
  form: NoteForm,
  editingNote?: Note | null,
): Promise<"created" | "updated"> {
  if (editingNote) {
    await repository.update(editingNote.id, form);
    return "updated";
  }

  await repository.create(form);
  return "created";
}

export async function toggleNotePinned(
  repository: NoteCommands,
  note: Note,
): Promise<void> {
  await repository.update(note.id, { isPinned: !note.isPinned });
}

export async function deleteNote(
  repository: NoteCommands,
  note: Note,
): Promise<boolean> {
  return repository.softDelete(note.id);
}

export function getNotePreview(content: string): string {
  return getPlainTextFromMarkdown(content).replace(/\s+/g, " ").trim();
}

export function getPlainTextFromMarkdown(content: string): string {
  return content
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```[^\n]*\n?|```/g, ""))
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+[.)]\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(`{1,3}|\*\*|__|~~|\*|_)/g, "")
    .replace(/\\([\\`*_{}\[\]()#+.!>-])/g, "$1");
}
