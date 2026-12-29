import { revalidateAnalysisAgainstText } from "@/lib/analysis/reanalyze";
import {
  normalizeProjectRecord,
  sortProjectsNewestFirst,
} from "@/lib/storage/projectStorage";
import {
  AnyProjectRecordSchema,
  BriefReadyBackupSchema,
  ProjectHistoryEnvelopeSchema,
  ProjectRecordSchema,
  type AnyProjectRecord,
  type BriefReadyBackup,
  type ProjectRecord,
} from "@/lib/validation/schemas";

export interface ParsedBackupResult {
  ok: true;
  currentProject: ProjectRecord | null;
  history: ProjectRecord[];
  kind: "full_backup" | "history_envelope" | "single_project";
}

export interface ParsedBackupError {
  ok: false;
  message: string;
}

function sanitizeImportedRecord(record: AnyProjectRecord): ProjectRecord {
  const normalized = normalizeProjectRecord(record);
  if (!normalized.analysis) {
    return normalized;
  }
  return {
    ...normalized,
    analysis: revalidateAnalysisAgainstText(
      normalized.analysis,
      normalized.requestText
    ),
  };
}

/**
 * Serializes the active project and saved projects into a versioned JSON backup.
 */
export function createJsonBackup(params: {
  currentProject: ProjectRecord | null;
  history: ProjectRecord[];
}): string {
  const payload: BriefReadyBackup = {
    format: "briefready-backup",
    version: 2,
    exportedAt: new Date().toISOString(),
    currentProject: params.currentProject
      ? ProjectRecordSchema.parse(params.currentProject)
      : null,
    history: params.history.map((item) => ProjectRecordSchema.parse(item)),
  };

  return JSON.stringify(BriefReadyBackupSchema.parse(payload), null, 2);
}

/**
 * Parses and validates a JSON backup file, supporting v1 & v2 BriefReady backups,
 * project history envelopes, or single exported project records.
 * Revalidates quotes against each record's source text.
 */
export function parseJsonBackup(
  rawText: string
): ParsedBackupResult | ParsedBackupError {
  if (!rawText || !rawText.trim()) {
    return {
      ok: false,
      message: "The selected JSON file is empty.",
    };
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      message:
        "The selected file is not valid JSON. Your existing workspace was left untouched.",
    };
  }

  const fullBackup = BriefReadyBackupSchema.safeParse(parsedJson);
  if (fullBackup.success) {
    return {
      ok: true,
      kind: "full_backup",
      currentProject: fullBackup.data.currentProject
        ? sanitizeImportedRecord(fullBackup.data.currentProject)
        : null,
      history: fullBackup.data.history.map(sanitizeImportedRecord),
    };
  }

  const historyEnvelope = ProjectHistoryEnvelopeSchema.safeParse(parsedJson);
  if (historyEnvelope.success) {
    return {
      ok: true,
      kind: "history_envelope",
      currentProject: null,
      history: historyEnvelope.data.projects.map(sanitizeImportedRecord),
    };
  }

  const singleProject = AnyProjectRecordSchema.safeParse(parsedJson);
  if (singleProject.success) {
    return {
      ok: true,
      kind: "single_project",
      currentProject: sanitizeImportedRecord(singleProject.data),
      history: [],
    };
  }

  return {
    ok: false,
    message:
      "This JSON file does not match a valid BriefReady backup format. No changes were made.",
  };
}

/**
 * Merges imported projects into existing projects without duplicating IDs,
 * keeping the most recently updated copy of each project.
 */
export function mergeProjectHistory(
  existing: ProjectRecord[],
  imported: ProjectRecord[],
  options?: { preferImported?: boolean }
): ProjectRecord[] {
  const byId = new Map<string, ProjectRecord>();

  for (const item of existing) {
    byId.set(item.id, item);
  }

  for (const item of imported) {
    const current = byId.get(item.id);
    if (
      options?.preferImported ||
      !current ||
      item.updatedAt >= current.updatedAt
    ) {
      byId.set(item.id, item);
    }
  }

  return sortProjectsNewestFirst(Array.from(byId.values()));
}
