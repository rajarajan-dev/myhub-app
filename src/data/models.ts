export type TodoPriority = "low" | "medium" | "high";

export interface Todo {
  id: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  dueTime: string | null;
  priority: TodoPriority;
  isCompleted: boolean;
  isToday: boolean;
  isImportant: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface LinkRecord {
  id: string;
  title: string;
  url: string;
  description: string | null;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export type CreateTodoInput = {
  title: string;
  description?: string | null;
  dueDate?: string | null;
  dueTime?: string | null;
  priority?: TodoPriority;
  isCompleted?: boolean;
  isToday?: boolean;
  isImportant?: boolean;
};

export type UpdateTodoInput = Partial<CreateTodoInput>;

export type CreateNoteInput = {
  title: string;
  content?: string;
  isPinned?: boolean;
};

export type UpdateNoteInput = Partial<CreateNoteInput>;

export type CreateLinkInput = {
  title: string;
  url: string;
  description?: string | null;
  isFavorite?: boolean;
};

export type UpdateLinkInput = Partial<CreateLinkInput>;

export interface TodoListOptions {
  isCompleted?: boolean;
  dueBefore?: string;
  includeDeleted?: boolean;
}

export interface NoteListOptions {
  isPinned?: boolean;
  includeDeleted?: boolean;
}

export interface LinkListOptions {
  isFavorite?: boolean;
  includeDeleted?: boolean;
}

export interface DataMetadata {
  key: string;
  value: string;
}
