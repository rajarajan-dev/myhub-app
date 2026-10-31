import * as Crypto from "expo-crypto";

export interface RepositoryDependencies {
  createId: () => string;
  now: () => string;
}

export const defaultRepositoryDependencies: RepositoryDependencies = {
  createId: Crypto.randomUUID,
  now: () => new Date().toISOString(),
};

export function toBoolean(value: number | boolean): boolean {
  return value === true || value === 1;
}
