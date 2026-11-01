import type { GroupColor } from "@/constants/groups";

export type TodoPriority = "low" | "medium" | "high";
export type GroupFeature = "todo" | "note" | "link";

export interface ItemGroup {
  id: string;
  name: string;
  color: GroupColor;
  feature: GroupFeature;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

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
  groupId: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  groupId: string | null;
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
  groupId: string | null;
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
  groupId?: string | null;
};

export type UpdateTodoInput = Partial<CreateTodoInput>;

export type CreateNoteInput = {
  title: string;
  content?: string;
  isPinned?: boolean;
  groupId?: string | null;
};

export type UpdateNoteInput = Partial<CreateNoteInput>;

export type CreateLinkInput = {
  title: string;
  url: string;
  description?: string | null;
  isFavorite?: boolean;
  groupId?: string | null;
};

export type CreateGroupInput = { name: string; feature: GroupFeature; color?: GroupColor };
export type UpdateGroupInput = { name?: string; color?: GroupColor };

export type UpdateLinkInput = Partial<CreateLinkInput>;

export interface TodoListOptions {
  isCompleted?: boolean;
  dueBefore?: string;
  includeDeleted?: boolean;
  groupId?: string | null;
}

export interface NoteListOptions {
  isPinned?: boolean;
  includeDeleted?: boolean;
  groupId?: string | null;
}

export interface LinkListOptions {
  isFavorite?: boolean;
  includeDeleted?: boolean;
  groupId?: string | null;
}

export interface DataMetadata {
  key: string;
  value: string;
}
