import { createClientId, ensureUniqueId } from "@/lib/ids";
import {
  AnyProjectRecordSchema,
  ProjectHistoryEnvelopeSchema,
  ProjectRecordV1Schema,
  ProjectRecordV2Schema,
  ProjectWorkspaceStoreSchema,
  type AnyProjectRecord,
  type ProjectRecord,
  type ProjectWorkspaceStore,
} from "@/lib/validation/schemas";

export const CURRENT_PROJECT_STORAGE_KEY = "briefready:v1:current-project";
export const PROJECT_HISTORY_STORAGE_KEY = "briefready:v1:project-history";

export const PROJECTS_STORE_STORAGE_KEY = "briefready:v2:projects";
export const MIGRATION_BACKUP_STORAGE_KEY = "briefready:v1:migration-backup";
export const MIGRATION_DONE_STORAGE_KEY = "briefready:v2:migration-done";

export const DEFAULT_PROJECT_TITLE = "Untitled project";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type StorageLoadStatus =
  | { status: "empty"; data: null }
  | { status: "ok"; data: ProjectRecord }
  | { status: "corrupt"; rawValue: string; message: string };

export type HistoryLoadStatus =
  | { status: "empty"; data: ProjectRecord[] }
  | { status: "ok"; data: ProjectRecord[] }
  | { status: "corrupt"; rawValue: string; message: string };

export type WorkspaceStoreLoadResult =
  | {
      status: "ok";
      store: ProjectWorkspaceStore;
      corruptRaw?: string;
      corruptWarning?: string;
      migratedFromV1?: boolean;
    }
  | {
      status: "empty";
      store: ProjectWorkspaceStore;
      migratedFromV1?: boolean;
    }
  | {
      status: "corrupt";
      rawValue: string;
      message: string;
    };

export type StorageSaveResult =
  | { ok: true }
  | { ok: false; reason: "quota_exceeded" | "unavailable"; message: string };

export type WorkspaceStoreSaveResult =
  | { ok: true; store: ProjectWorkspaceStore }
  | {
      ok: false;
      reason: "quota_exceeded" | "unavailable" | "conflict";
      message: string;
      latestStore?: ProjectWorkspaceStore;
    };

function getBrowserStorage(override?: StorageLike): StorageLike | null {
  if (override) {
    return override;
  }
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isQuotaExceededError(err: unknown): boolean {
  if (err instanceof Error) {
    return (
      err.name === "QuotaExceededError" ||
      err.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
      err.message.toLowerCase().includes("quota")
    );
  }
  return false;
}

/**
 * Normalizes a v1 or v2 ProjectRecord into the typed v2 ProjectRecord shape.
 */
export function normalizeProjectRecord(
  record: AnyProjectRecord,
  options?: { recoverInterruptedAnalysis?: boolean }
): ProjectRecord {
  const safeName = record.name.trim() || DEFAULT_PROJECT_TITLE;

  if (record.version === 2) {
    if (
      options?.recoverInterruptedAnalysis &&
      record.analysisStatus === "analysing"
    ) {
      return {
        ...record,
        name: safeName,
        analysisStatus: "failed",
        analysisError: {
          message:
            "Analysis was interrupted when the page closed or refreshed. You can retry.",
          retryable: true,
        },
      };
    }
    return {
      ...record,
      name: safeName,
    };
  }

  return {
    version: 2,
    id: record.id,
    name: safeName,
    requestText: record.requestText,
    analysisStatus: record.analysis ? "analysed" : "draft",
    analysisError: null,
    analysis: record.analysis,
    brief: record.brief,
    checklist: record.checklist ?? [],
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export function createEmptyProjectRecord(
  partial?: Partial<Pick<ProjectRecord, "name" | "requestText">>
): ProjectRecord {
  const now = new Date().toISOString();
  return {
    version: 2,
    id: createClientId("proj"),
    name: partial?.name?.trim() || DEFAULT_PROJECT_TITLE,
    requestText: partial?.requestText ?? "",
    analysisStatus: "draft",
    analysisError: null,
    analysis: null,
    brief: null,
    checklist: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function sortProjectsNewestFirst(
  projects: ProjectRecord[]
): ProjectRecord[] {
  return [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function parseProjectListFaultTolerantly(
  rawList: unknown[],
  options?: { recoverInterruptedAnalysis?: boolean }
): { valid: ProjectRecord[]; corruptEntries: unknown[] } {
  const validById = new Map<string, ProjectRecord>();
  const corruptEntries: unknown[] = [];

  for (const item of rawList) {
    const parsedV2 = ProjectRecordV2Schema.safeParse(item);
    const parsedV1 = parsedV2.success
      ? null
      : ProjectRecordV1Schema.safeParse(item);

    const parsedRecord = parsedV2.success
      ? parsedV2.data
      : parsedV1?.success
        ? parsedV1.data
        : null;

    if (!parsedRecord) {
      corruptEntries.push(item);
      continue;
    }

    const normalized = normalizeProjectRecord(parsedRecord, options);
    const existing = validById.get(normalized.id);
    if (!existing || normalized.updatedAt >= existing.updatedAt) {
      validById.set(normalized.id, normalized);
    }
  }

  return {
    valid: sortProjectsNewestFirst(Array.from(validById.values())),
    corruptEntries,
  };
}

function deduplicateProjectIds(projects: ProjectRecord[]): ProjectRecord[] {
  const usedIds = new Set<string>();
  return projects.map((proj) => {
    const id = ensureUniqueId(proj.id, usedIds, "proj");
    return id === proj.id ? proj : { ...proj, id };
  });
}

function safeReadItem(storage: StorageLike, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Idempotently migrates v1 storage (`briefready:v1:current-project` &
 * `briefready:v1:project-history`) into `briefready:v2:projects`, keeping a backup
 * until verification succeeds and never creating duplicates if run multiple times.
 */
export function migrateV1StorageToV2(storageOverride?: StorageLike): {
  migrated: boolean;
  corruptRaw?: string;
} {
  const storage = getBrowserStorage(storageOverride);
  if (!storage) {
    return { migrated: false };
  }

  const migrationDone = safeReadItem(storage, MIGRATION_DONE_STORAGE_KEY);
  const existingV2Raw = safeReadItem(storage, PROJECTS_STORE_STORAGE_KEY);

  if (migrationDone === "1" && existingV2Raw !== null) {
    return { migrated: false };
  }

  // If v2 store already exists without migration-done flag, do not overwrite it with v1
  if (existingV2Raw !== null) {
    try {
      const parsed = JSON.parse(existingV2Raw);
      if (parsed && typeof parsed === "object" && Array.isArray(parsed.projects)) {
        try {
          storage.setItem(MIGRATION_DONE_STORAGE_KEY, "1");
        } catch {
          // ignore storage flag write errors
        }
        return { migrated: false };
      }
    } catch {
      // fall through
    }
  }

  const currentRaw = safeReadItem(storage, CURRENT_PROJECT_STORAGE_KEY);
  const historyRaw = safeReadItem(storage, PROJECT_HISTORY_STORAGE_KEY);

  if (
    (currentRaw === null || currentRaw.trim() === "") &&
    (historyRaw === null || historyRaw.trim() === "")
  ) {
    try {
      storage.setItem(MIGRATION_DONE_STORAGE_KEY, "1");
    } catch {
      // ignore
    }
    return { migrated: false };
  }

  // Preserve backup before altering format
  try {
    storage.setItem(
      MIGRATION_BACKUP_STORAGE_KEY,
      JSON.stringify({
        backedUpAt: new Date().toISOString(),
        currentRaw,
        historyRaw,
      })
    );
  } catch {
    // Keep going safely without deleting v1 keys
  }

  const collected: unknown[] = [];
  const corruptPieces: string[] = [];
  let activeProjectId: string | null = null;

  if (currentRaw && currentRaw.trim() !== "") {
    try {
      const parsedCurrent = JSON.parse(currentRaw);
      const validCurrent = AnyProjectRecordSchema.safeParse(parsedCurrent);
      if (validCurrent.success) {
        activeProjectId = validCurrent.data.id;
        collected.push(validCurrent.data);
      } else {
        corruptPieces.push(currentRaw);
      }
    } catch {
      corruptPieces.push(currentRaw);
    }
  }

  if (historyRaw && historyRaw.trim() !== "") {
    try {
      const parsedHistory = JSON.parse(historyRaw);
      if (
        parsedHistory &&
        typeof parsedHistory === "object" &&
        Array.isArray((parsedHistory as { projects?: unknown }).projects)
      ) {
        collected.push(
          ...((parsedHistory as { projects: unknown[] }).projects ?? [])
        );
      } else {
        corruptPieces.push(historyRaw);
      }
    } catch {
      corruptPieces.push(historyRaw);
    }
  }

  const { valid, corruptEntries } = parseProjectListFaultTolerantly(collected);
  const deduped = deduplicateProjectIds(valid);

  if (deduped.length === 0 && corruptPieces.length === 0 && corruptEntries.length === 0) {
    return { migrated: false };
  }

  const now = new Date().toISOString();
  const resolvedActiveId =
    activeProjectId && deduped.some((p) => p.id === activeProjectId)
      ? activeProjectId
      : deduped[0]?.id ?? null;

  const nextStore: ProjectWorkspaceStore = {
    version: 2,
    activeProjectId: resolvedActiveId,
    revision: 1,
    updatedAt: now,
    projects: deduped,
  };

  if (deduped.length > 0) {
    try {
      const validated = ProjectWorkspaceStoreSchema.parse(nextStore);
      const serialized = JSON.stringify(validated);
      storage.setItem(PROJECTS_STORE_STORAGE_KEY, serialized);

      // Verify written store parses before removing migration backup
      const verifyRaw = safeReadItem(storage, PROJECTS_STORE_STORAGE_KEY);
      if (verifyRaw) {
        ProjectWorkspaceStoreSchema.parse(JSON.parse(verifyRaw));
        storage.setItem(MIGRATION_DONE_STORAGE_KEY, "1");
        if (corruptPieces.length === 0 && corruptEntries.length === 0) {
          storage.removeItem(MIGRATION_BACKUP_STORAGE_KEY);
        }
      }
    } catch {
      return {
        migrated: false,
        corruptRaw:
          corruptPieces.join("\n") ||
          (corruptEntries.length > 0 ? JSON.stringify(corruptEntries) : undefined),
      };
    }
  }

  const combinedCorrupt = [
    ...corruptPieces,
    ...(corruptEntries.length > 0 ? [JSON.stringify(corruptEntries)] : []),
  ].join("\n");

  return {
    migrated: deduped.length > 0,
    corruptRaw: combinedCorrupt || undefined,
  };
}

/**
 * Loads the v2 multi-project store with automatic v1 migration, per-project
 * fault tolerance (one corrupt entry does not wipe others), and stale
 * "analysing" recovery after reload.
 */
export function loadProjectStore(
  storageOverride?: StorageLike,
  options?: { recoverInterruptedAnalysis?: boolean }
): WorkspaceStoreLoadResult {
  const storage = getBrowserStorage(storageOverride);
  const recoverInterruptedAnalysis =
    options?.recoverInterruptedAnalysis ?? true;

  if (!storage) {
    return {
      status: "empty",
      store: {
        version: 2,
        activeProjectId: null,
        revision: 0,
        updatedAt: new Date().toISOString(),
        projects: [],
      },
    };
  }

  const migrationResult = migrateV1StorageToV2(storage);
  const rawValue = safeReadItem(storage, PROJECTS_STORE_STORAGE_KEY);

  if (rawValue === null || rawValue.trim() === "") {
    if (migrationResult.corruptRaw) {
      return {
        status: "corrupt",
        rawValue: migrationResult.corruptRaw,
        message:
          "Saved project data could not be parsed cleanly. Nothing was deleted automatically.",
      };
    }
    return {
      status: "empty",
      migratedFromV1: migrationResult.migrated,
      store: {
        version: 2,
        activeProjectId: null,
        revision: 0,
        updatedAt: new Date().toISOString(),
        projects: [],
      },
    };
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawValue);
  } catch {
    return {
      status: "corrupt",
      rawValue,
      message:
        "Saved project store could not be parsed as JSON. Nothing was deleted automatically.",
    };
  }

  if (
    !parsedJson ||
    typeof parsedJson !== "object" ||
    !Array.isArray((parsedJson as { projects?: unknown }).projects)
  ) {
    return {
      status: "corrupt",
      rawValue,
      message:
        "Saved project store does not match the expected format. Nothing was deleted automatically.",
    };
  }

  const rawObj = parsedJson as {
    version?: unknown;
    activeProjectId?: unknown;
    revision?: unknown;
    updatedAt?: unknown;
    projects: unknown[];
  };

  if (rawObj.version !== undefined && rawObj.version !== 2 && rawObj.version !== 1) {
    return {
      status: "corrupt",
      rawValue,
      message:
        "Saved project store has an unsupported version. Nothing was deleted automatically.",
    };
  }

  const { valid, corruptEntries } = parseProjectListFaultTolerantly(
    rawObj.projects,
    { recoverInterruptedAnalysis }
  );

  if (valid.length === 0 && corruptEntries.length > 0) {
    return {
      status: "corrupt",
      rawValue,
      message:
        "All saved projects failed validation. Nothing was deleted automatically.",
    };
  }

  const rawActiveId =
    typeof rawObj.activeProjectId === "string" ? rawObj.activeProjectId : null;
  const activeProjectId =
    rawActiveId && valid.some((p) => p.id === rawActiveId)
      ? rawActiveId
      : valid[0]?.id ?? null;

  const revision =
    typeof rawObj.revision === "number" &&
    Number.isInteger(rawObj.revision) &&
    rawObj.revision >= 0
      ? rawObj.revision
      : 1;

  const updatedAt =
    typeof rawObj.updatedAt === "string"
      ? rawObj.updatedAt
      : new Date().toISOString();

  const store: ProjectWorkspaceStore = {
    version: 2,
    activeProjectId,
    revision,
    updatedAt,
    projects: valid,
  };

  const corruptParts: string[] = [];
  if (corruptEntries.length > 0) {
    corruptParts.push(JSON.stringify(corruptEntries, null, 2));
  }
  if (migrationResult.corruptRaw) {
    corruptParts.push(migrationResult.corruptRaw);
  }

  return {
    status: "ok",
    store,
    migratedFromV1: migrationResult.migrated,
    corruptRaw: corruptParts.length > 0 ? corruptParts.join("\n") : undefined,
    corruptWarning:
      corruptEntries.length > 0
        ? `${corruptEntries.length} corrupted project entr${
            corruptEntries.length === 1 ? "y was" : "ies were"
          } skipped to protect your remaining projects.`
        : migrationResult.corruptRaw
          ? "Some legacy saved data could not be migrated and was preserved as a raw backup."
          : undefined,
  };
}

function readStoredRevision(storage: StorageLike): number {
  const raw = safeReadItem(storage, PROJECTS_STORE_STORAGE_KEY);
  if (!raw) return 0;
  try {
    const parsed = JSON.parse(raw) as { revision?: unknown };
    if (
      typeof parsed?.revision === "number" &&
      Number.isInteger(parsed.revision) &&
      parsed.revision >= 0
    ) {
      return parsed.revision;
    }
  } catch {
    // ignore corrupt stored revision
  }
  return 0;
}

/**
 * Saves the v2 workspace store with cross-tab revision conflict detection and
 * quota error protection.
 */
export function saveProjectStore(
  params: {
    projects: ProjectRecord[];
    activeProjectId: string | null;
    expectedRevision?: number;
    forceOverwrite?: boolean;
  },
  storageOverride?: StorageLike
): WorkspaceStoreSaveResult {
  const storage = getBrowserStorage(storageOverride);
  if (!storage) {
    return {
      ok: false,
      reason: "unavailable",
      message: "Browser storage is unavailable in this environment.",
    };
  }

  const storedRevision = readStoredRevision(storage);
  if (
    !params.forceOverwrite &&
    params.expectedRevision !== undefined &&
    storedRevision > params.expectedRevision
  ) {
    const latest = loadProjectStore(storage, {
      recoverInterruptedAnalysis: false,
    });
    return {
      ok: false,
      reason: "conflict",
      message:
        "Another browser tab saved newer project changes. Reload the latest data or overwrite it explicitly.",
      latestStore: latest.status !== "corrupt" ? latest.store : undefined,
    };
  }

  const deduped = sortProjectsNewestFirst(
    deduplicateProjectIds(
      params.projects.map((p) => normalizeProjectRecord(p))
    )
  );
  const activeProjectId =
    params.activeProjectId && deduped.some((p) => p.id === params.activeProjectId)
      ? params.activeProjectId
      : deduped[0]?.id ?? null;

  const nextStore: ProjectWorkspaceStore = {
    version: 2,
    activeProjectId,
    revision: Math.max(storedRevision, params.expectedRevision ?? 0) + 1,
    updatedAt: new Date().toISOString(),
    projects: deduped,
  };

  try {
    const validated = ProjectWorkspaceStoreSchema.parse(nextStore);
    storage.setItem(PROJECTS_STORE_STORAGE_KEY, JSON.stringify(validated));
    return { ok: true, store: validated };
  } catch (err) {
    if (isQuotaExceededError(err)) {
      return {
        ok: false,
        reason: "quota_exceeded",
        message:
          "Browser storage is full. Your changes remain on screen—delete older projects or export a backup, then retry saving.",
      };
    }
    return {
      ok: false,
      reason: "unavailable",
      message: "Could not save projects to browser storage. Your edits remain on screen.",
    };
  }
}

export function clearProjectStoreExplicitly(storageOverride?: StorageLike): void {
  const storage = getBrowserStorage(storageOverride);
  storage?.removeItem(PROJECTS_STORE_STORAGE_KEY);
}

// --- Legacy v1 helpers preserved for compatibility & migration testing ---

export function loadCurrentProject(storageOverride?: StorageLike): StorageLoadStatus {
  const storage = getBrowserStorage(storageOverride);
  if (!storage) {
    return { status: "empty", data: null };
  }

  const rawValue = safeReadItem(storage, CURRENT_PROJECT_STORAGE_KEY);
  if (rawValue === null || rawValue.trim() === "") {
    return { status: "empty", data: null };
  }

  try {
    const parsedJson = JSON.parse(rawValue);
    const validated = AnyProjectRecordSchema.safeParse(parsedJson);
    if (!validated.success) {
      return {
        status: "corrupt",
        rawValue,
        message:
          "Saved project data does not match the expected format. You can inspect/back up the raw data or reset it explicitly.",
      };
    }
    return { status: "ok", data: normalizeProjectRecord(validated.data) };
  } catch {
    return {
      status: "corrupt",
      rawValue,
      message:
        "Saved project data could not be parsed as JSON. Nothing was deleted automatically.",
    };
  }
}

export function saveCurrentProject(
  project: AnyProjectRecord,
  storageOverride?: StorageLike
): StorageSaveResult {
  const storage = getBrowserStorage(storageOverride);
  if (!storage) {
    return {
      ok: false,
      reason: "unavailable",
      message: "Browser storage is unavailable in this environment.",
    };
  }

  try {
    const validated = AnyProjectRecordSchema.parse(project);
    storage.setItem(CURRENT_PROJECT_STORAGE_KEY, JSON.stringify(validated));
    return { ok: true };
  } catch (err) {
    if (isQuotaExceededError(err)) {
      return {
        ok: false,
        reason: "quota_exceeded",
        message:
          "Browser storage is full. Export or delete older projects before saving new changes.",
      };
    }
    return {
      ok: false,
      reason: "unavailable",
      message: "Could not write project data to browser storage.",
    };
  }
}

export function clearCurrentProjectExplicitly(
  storageOverride?: StorageLike
): void {
  const storage = getBrowserStorage(storageOverride);
  storage?.removeItem(CURRENT_PROJECT_STORAGE_KEY);
}

export function loadProjectHistory(
  storageOverride?: StorageLike
): HistoryLoadStatus {
  const storage = getBrowserStorage(storageOverride);
  if (!storage) {
    return { status: "empty", data: [] };
  }

  const rawValue = safeReadItem(storage, PROJECT_HISTORY_STORAGE_KEY);
  if (rawValue === null || rawValue.trim() === "") {
    return { status: "empty", data: [] };
  }

  try {
    const parsedJson = JSON.parse(rawValue);
    const validated = ProjectHistoryEnvelopeSchema.safeParse(parsedJson);
    if (!validated.success) {
      return {
        status: "corrupt",
        rawValue,
        message:
          "Saved project history has an unrecognized format and was left untouched.",
      };
    }
    return {
      status: "ok",
      data: validated.data.projects.map((p) => normalizeProjectRecord(p)),
    };
  } catch {
    return {
      status: "corrupt",
      rawValue,
      message:
        "Saved project history could not be parsed as JSON and was left untouched.",
    };
  }
}

export function saveProjectHistory(
  projects: AnyProjectRecord[],
  storageOverride?: StorageLike
): StorageSaveResult {
  const storage = getBrowserStorage(storageOverride);
  if (!storage) {
    return {
      ok: false,
      reason: "unavailable",
      message: "Browser storage is unavailable.",
    };
  }

  try {
    const validated = ProjectHistoryEnvelopeSchema.parse({
      version: 1,
      projects,
    });
    storage.setItem(PROJECT_HISTORY_STORAGE_KEY, JSON.stringify(validated));
    return { ok: true };
  } catch (err) {
    if (isQuotaExceededError(err)) {
      return {
        ok: false,
        reason: "quota_exceeded",
        message:
          "Browser storage is full. Export or delete older projects to free space.",
      };
    }
    return {
      ok: false,
      reason: "unavailable",
      message: "Could not save project history.",
    };
  }
}
