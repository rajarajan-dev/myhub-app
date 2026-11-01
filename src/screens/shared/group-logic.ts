export function filterByGroup<T extends { groupId: string | null }>(
  records: readonly T[],
  selectedGroupId: string | null | undefined,
): T[] {
  if (selectedGroupId === undefined) return [...records];
  return records.filter((record) => record.groupId === selectedGroupId);
}
