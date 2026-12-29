let counter = 0;

export function createClientId(prefix: string): string {
  counter += 1;
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${counter}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

export function ensureUniqueId(
  candidateId: string,
  usedIds: Set<string>,
  prefix = "proj"
): string {
  const trimmed = candidateId.trim();
  if (trimmed && !usedIds.has(trimmed)) {
    usedIds.add(trimmed);
    return trimmed;
  }
  let nextId = createClientId(prefix);
  while (usedIds.has(nextId)) {
    nextId = createClientId(prefix);
  }
  usedIds.add(nextId);
  return nextId;
}
