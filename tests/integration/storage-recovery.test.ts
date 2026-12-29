import { describe, expect, it } from "vitest";
import {
  clearCurrentProjectExplicitly,
  CURRENT_PROJECT_STORAGE_KEY,
  loadCurrentProject,
  loadProjectHistory,
  loadProjectStore,
  MIGRATION_DONE_STORAGE_KEY,
  PROJECT_HISTORY_STORAGE_KEY,
  PROJECTS_STORE_STORAGE_KEY,
  saveCurrentProject,
  saveProjectHistory,
  saveProjectStore,
  type StorageLike,
} from "@/lib/storage/projectStorage";
import type { ProjectRecord, ProjectRecordV1 } from "@/lib/validation/schemas";

function createMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

const SAMPLE_PROJECT: ProjectRecordV1 = {
  version: 1,
  id: "proj-test-1",
  name: "Bakery Brief",
  requestText: "Build a bakery website.",
  analysis: null,
  brief: null,
  checklist: [],
  createdAt: "2026-12-29T09:00:00.000Z",
  updatedAt: "2026-12-29T09:00:00.000Z",
};

const SAMPLE_V2_PROJECT: ProjectRecord = {
  version: 2,
  id: "proj-v2-1",
  name: "Florist Brief",
  requestText: "Build a florist website.",
  analysisStatus: "draft",
  analysisError: null,
  analysis: null,
  brief: null,
  checklist: [],
  createdAt: "2026-12-29T09:00:00.000Z",
  updatedAt: "2026-12-29T09:05:00.000Z",
};

describe("Versioned localStorage persistence and recovery", () => {
  it("handles empty storage cleanly", () => {
    const storage = createMemoryStorage();
    expect(loadCurrentProject(storage)).toEqual({ status: "empty", data: null });
    expect(loadProjectHistory(storage)).toEqual({ status: "empty", data: [] });
  });

  it("saves and loads valid versioned project records and history", () => {
    const storage = createMemoryStorage();
    expect(saveCurrentProject(SAMPLE_PROJECT, storage)).toEqual({ ok: true });
    expect(saveProjectHistory([SAMPLE_PROJECT], storage)).toEqual({ ok: true });

    const loaded = loadCurrentProject(storage);
    expect(loaded.status).toBe("ok");
    if (loaded.status === "ok") {
      expect(loaded.data.name).toBe("Bakery Brief");
    }

    const history = loadProjectHistory(storage);
    expect(history.status).toBe("ok");
    if (history.status === "ok") {
      expect(history.data).toHaveLength(1);
    }

    clearCurrentProjectExplicitly(storage);
    expect(loadCurrentProject(storage).status).toBe("empty");
  });

  it("reports corrupt JSON or mismatched schema without silently deleting stored data", () => {
    const storage = createMemoryStorage();
    storage.setItem(CURRENT_PROJECT_STORAGE_KEY, "{corrupt-json");
    storage.setItem(
      PROJECT_HISTORY_STORAGE_KEY,
      JSON.stringify({ version: 99, projects: "bad" })
    );

    const projectResult = loadCurrentProject(storage);
    expect(projectResult.status).toBe("corrupt");
    if (projectResult.status === "corrupt") {
      expect(projectResult.rawValue).toBe("{corrupt-json");
    }
    // Data must remain untouched until user explicitly clears it
    expect(storage.getItem(CURRENT_PROJECT_STORAGE_KEY)).toBe("{corrupt-json");

    const historyResult = loadProjectHistory(storage);
    expect(historyResult.status).toBe("corrupt");
    expect(storage.getItem(PROJECT_HISTORY_STORAGE_KEY)).toBeTruthy();
  });

  it("returns structured quota_exceeded error without throwing when storage is full", () => {
    const fullStorage: StorageLike = {
      getItem: () => null,
      setItem: () => {
        const err = new Error("Storage quota exceeded");
        err.name = "QuotaExceededError";
        throw err;
      },
      removeItem: () => {},
    };

    const res = saveCurrentProject(SAMPLE_PROJECT, fullStorage);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe("quota_exceeded");
    }
  });

  it("migrates v1 data to v2 idempotently without creating duplicates", () => {
    const storage = createMemoryStorage();
    const secondV1: ProjectRecordV1 = {
      ...SAMPLE_PROJECT,
      id: "proj-test-2",
      name: "Second V1 Project",
      updatedAt: "2026-12-29T09:10:00.000Z",
    };

    saveCurrentProject(SAMPLE_PROJECT, storage);
    saveProjectHistory([SAMPLE_PROJECT, secondV1], storage);

    const firstLoad = loadProjectStore(storage);
    expect(firstLoad.status).toBe("ok");
    if (firstLoad.status === "ok") {
      expect(firstLoad.migratedFromV1).toBe(true);
      expect(firstLoad.store.projects).toHaveLength(2);
      expect(firstLoad.store.activeProjectId).toBe("proj-test-1");
    }
    expect(storage.getItem(MIGRATION_DONE_STORAGE_KEY)).toBe("1");

    // Second load must not duplicate projects
    const secondLoad = loadProjectStore(storage);
    expect(secondLoad.status).toBe("ok");
    if (secondLoad.status === "ok") {
      expect(secondLoad.migratedFromV1).toBe(false);
      expect(secondLoad.store.projects).toHaveLength(2);
    }
  });

  it("isolates one corrupt project entry without erasing valid projects and recovers interrupted analysing", () => {
    const storage = createMemoryStorage();
    const analysingProject: ProjectRecord = {
      ...SAMPLE_V2_PROJECT,
      id: "proj-analysing",
      name: "Interrupted Project",
      analysisStatus: "analysing",
    };

    storage.setItem(
      PROJECTS_STORE_STORAGE_KEY,
      JSON.stringify({
        version: 2,
        activeProjectId: "proj-analysing",
        revision: 3,
        updatedAt: "2026-12-29T09:15:00.000Z",
        projects: [analysingProject, { bad: "corrupt-entry" }],
      })
    );

    const loaded = loadProjectStore(storage, {
      recoverInterruptedAnalysis: true,
    });
    expect(loaded.status).toBe("ok");
    if (loaded.status === "ok") {
      expect(loaded.store.projects).toHaveLength(1);
      expect(loaded.store.projects[0].analysisStatus).toBe("failed");
      expect(loaded.store.projects[0].analysisError?.retryable).toBe(true);
      expect(loaded.corruptWarning).toContain("1 corrupted project entry");
      expect(loaded.corruptRaw).toContain("corrupt-entry");
    }
  });

  it("prevents duplicate IDs and detects cross-tab revision conflicts", () => {
    const storage = createMemoryStorage();
    const dupA: ProjectRecord = { ...SAMPLE_V2_PROJECT, id: "dup-id", name: "A" };
    const dupB: ProjectRecord = { ...SAMPLE_V2_PROJECT, id: "dup-id", name: "B" };

    const save1 = saveProjectStore(
      { projects: [dupA, dupB], activeProjectId: "dup-id" },
      storage
    );
    expect(save1.ok).toBe(true);
    if (!save1.ok) return;

    const ids = save1.store.projects.map((p) => p.id);
    expect(new Set(ids).size).toBe(2);

    // Tab 2 saves newer revision
    const save2 = saveProjectStore(
      {
        projects: save1.store.projects,
        activeProjectId: save1.store.activeProjectId,
        expectedRevision: save1.store.revision,
      },
      storage
    );
    expect(save2.ok).toBe(true);

    // Tab 1 attempts save with stale revision -> conflict!
    const staleSave = saveProjectStore(
      {
        projects: save1.store.projects,
        activeProjectId: save1.store.activeProjectId,
        expectedRevision: save1.store.revision,
      },
      storage
    );
    expect(staleSave.ok).toBe(false);
    if (!staleSave.ok) {
      expect(staleSave.reason).toBe("conflict");
    }
  });
});
