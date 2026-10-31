import type { SQLiteDatabase } from "expo-sqlite";
import type {
  CreateTodoInput,
  Todo,
  TodoListOptions,
  TodoPriority,
  UpdateTodoInput,
} from "../models";
import { validateTodoInput, validateRecordId } from "../validation";
import {
  defaultRepositoryDependencies,
  toBoolean,
  type RepositoryDependencies,
} from "./dependencies";

type TodoRow = Omit<Todo, "isCompleted" | "isToday" | "isImportant" | "dueDate" | "dueTime" | "createdAt" | "updatedAt" | "deletedAt"> & {
  due_date: string | null;
  due_time: string | null;
  is_completed: number | boolean;
  is_today: number | boolean;
  is_important: number | boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

function mapTodo(row: TodoRow): Todo {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    dueDate: row.due_date,
    dueTime: row.due_time,
    priority: row.priority as TodoPriority,
    isCompleted: toBoolean(row.is_completed),
    isToday: toBoolean(row.is_today),
    isImportant: toBoolean(row.is_important),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export class TodoRepository {
  constructor(
    private readonly database: SQLiteDatabase,
    private readonly dependencies: RepositoryDependencies = defaultRepositoryDependencies,
  ) {}

  async list(options: TodoListOptions = {}): Promise<Todo[]> {
    const conditions: string[] = [];
    const parameters: (string | number)[] = [];

    if (!options.includeDeleted) conditions.push("deleted_at IS NULL");
    if (options.isCompleted !== undefined) {
      conditions.push("is_completed = ?");
      parameters.push(options.isCompleted ? 1 : 0);
    }
    if (options.dueBefore !== undefined) {
      conditions.push("due_date <= ?");
      parameters.push(options.dueBefore);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const rows = await this.database.getAllAsync<TodoRow>(
      `SELECT * FROM todos ${where}
       ORDER BY CASE WHEN due_date IS NULL THEN 1 ELSE 0 END,
                due_date ASC, due_time ASC, created_at DESC`,
      ...parameters,
    );
    return rows.map(mapTodo);
  }

  async getById(id: string, includeDeleted = false): Promise<Todo | null> {
    validateRecordId(id);
    const deletedCondition = includeDeleted ? "" : " AND deleted_at IS NULL";
    const row = await this.database.getFirstAsync<TodoRow>(
      `SELECT * FROM todos WHERE id = ?${deletedCondition}`,
      id,
    );
    return row ? mapTodo(row) : null;
  }

  async create(input: CreateTodoInput): Promise<Todo> {
    const validated = validateTodoInput(input);
    const id = this.dependencies.createId();
    const now = this.dependencies.now();

    await this.database.runAsync(
      `INSERT INTO todos (
        id, title, description, due_date, due_time, priority,
        is_completed, is_today, is_important, created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      id,
      validated.title,
      validated.description,
      validated.dueDate,
      validated.dueTime,
      validated.priority,
      validated.isCompleted ? 1 : 0,
      validated.isToday ? 1 : 0,
      validated.isImportant ? 1 : 0,
      now,
      now,
    );

    return {
      id,
      ...validated,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
  }

  async update(id: string, input: UpdateTodoInput): Promise<Todo | null> {
    validateRecordId(id);
    const existing = await this.getById(id);
    if (!existing) return null;

    const validated = validateTodoInput({ ...existing, ...input });
    const updatedAt = this.dependencies.now();
    await this.database.runAsync(
      `UPDATE todos SET
        title = ?, description = ?, due_date = ?, due_time = ?, priority = ?,
        is_completed = ?, is_today = ?, is_important = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL`,
      validated.title,
      validated.description,
      validated.dueDate,
      validated.dueTime,
      validated.priority,
      validated.isCompleted ? 1 : 0,
      validated.isToday ? 1 : 0,
      validated.isImportant ? 1 : 0,
      updatedAt,
      id,
    );

    return this.getById(id);
  }

  async softDelete(id: string): Promise<boolean> {
    validateRecordId(id);
    const deletedAt = this.dependencies.now();
    const result = await this.database.runAsync(
      `UPDATE todos SET deleted_at = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL`,
      deletedAt,
      deletedAt,
      id,
    );
    return result.changes > 0;
  }
}
