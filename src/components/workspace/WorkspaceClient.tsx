"use client";

import * as React from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Eye,
  FileCheck2,
  FileText,
  LayoutList,
  MessageSquareQuote,
  CheckSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AnalysisProcessingView } from "@/components/workspace/AnalysisProcessingView";
import { BriefBuilder } from "@/components/workspace/BriefBuilder";
import { ChecklistPanel } from "@/components/workspace/ChecklistPanel";
import { CrossTabConflictBanner } from "@/components/workspace/CrossTabConflictBanner";
import { EmptyWorkspaceState } from "@/components/workspace/EmptyWorkspaceState";
import {
  HighlightedRequest,
  type HighlightSelection,
} from "@/components/workspace/HighlightedRequest";
import { PrintableBrief } from "@/components/workspace/PrintableBrief";
import { QuestionsPanel } from "@/components/workspace/QuestionsPanel";
import { ReanalysisBanner } from "@/components/workspace/ReanalysisBanner";
import { RequestInput } from "@/components/workspace/RequestInput";
import { ResultsDashboard } from "@/components/workspace/ResultsDashboard";
import { StorageRecoveryBanner } from "@/components/workspace/StorageRecoveryBanner";
import { WorkspaceNavbar } from "@/components/workspace/WorkspaceNavbar";
import { SAMPLE_REQUESTS } from "@/lib/ai/demo";
import { assembleBrief } from "@/lib/analysis/brief";
import { syncChecklistFromAnalysis } from "@/lib/analysis/checklist";
import {
  applyReanalysisPreservingEdits,
  computeReanalysisDiff,
  revalidateAnalysisAgainstText,
  type ReanalysisDiff,
} from "@/lib/analysis/reanalyze";
import {
  copyTextToClipboard,
  formatAllQuestionsForCopy,
} from "@/lib/export/clipboard";
import {
  createJsonBackup,
  mergeProjectHistory,
  parseJsonBackup,
} from "@/lib/export/jsonBackup";
import {
  briefToMarkdown,
  briefToPlainText,
  briefToSummaryText,
} from "@/lib/export/markdown";
import { createClientId } from "@/lib/ids";
import {
  clearCurrentProjectExplicitly,
  clearProjectStoreExplicitly,
  createEmptyProjectRecord,
  loadProjectStore,
  PROJECTS_STORE_STORAGE_KEY,
  saveProjectStore,
  sortProjectsNewestFirst,
} from "@/lib/storage/projectStorage";
import {
  AnalyzeApiRequestSchema,
  AnalyzeApiResponseSchema,
  type AnalysisResult,
  type ChecklistItem,
  type ClientQuestion,
  type ProjectBrief,
  type ProjectRecord,
  type ProjectWorkspaceStore,
} from "@/lib/validation/schemas";

type RightTab = "results" | "brief" | "questions" | "checklist";
type MobileTab = "request" | "results";

function slugifyTitle(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "project"
  );
}

export function triggerFileDownload(
  filename: string,
  content: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function WorkspaceClient() {
  const [projects, setProjects] = React.useState<ProjectRecord[]>([]);
  const [activeProjectId, setActiveProjectId] = React.useState<string | null>(
    null
  );

  // Per-project transient UI state so switching never bleeds state across projects
  const [pendingReanalysisByProject, setPendingReanalysisByProject] =
    React.useState<
      Record<string, { next: AnalysisResult; diff: ReanalysisDiff }>
    >({});
  const [selectionByProject, setSelectionByProject] = React.useState<
    Record<string, HighlightSelection | null>
  >({});
  const [isEditingSourceByProject, setIsEditingSourceByProject] =
    React.useState<Record<string, boolean>>({});
  const [rightTabByProject, setRightTabByProject] = React.useState<
    Record<string, RightTab>
  >({});
  const [mobileTabByProject, setMobileTabByProject] = React.useState<
    Record<string, MobileTab>
  >({});
  const [validationErrorByProject, setValidationErrorByProject] =
    React.useState<Record<string, string | null>>({});
  const [titleErrorByProject, setTitleErrorByProject] = React.useState<
    Record<string, string | null>
  >({});
  const [analysisStartedAtByProject, setAnalysisStartedAtByProject] =
    React.useState<Record<string, number>>({});
  const [successTransitionByProject, setSuccessTransitionByProject] =
    React.useState<Record<string, boolean>>({});

  const [storageWarning, setStorageWarning] = React.useState<{
    message: string;
    rawValue?: string;
    canDiscard?: boolean;
    canRetrySave?: boolean;
  } | null>(null);
  const [crossTabConflict, setCrossTabConflict] = React.useState<{
    message: string;
    latestStore?: ProjectWorkspaceStore;
  } | null>(null);
  const [lastSavedAt, setLastSavedAt] = React.useState<string | null>(null);
  const [isPrinting, setIsPrinting] = React.useState(false);
  const [importStatus, setImportStatus] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [statusAnnouncement, setStatusAnnouncement] = React.useState("");

  // Fresh refs for async handlers, timers, debounce flush, and cross-tab safety
  const hasHydratedRef = React.useRef(false);
  const hasUserMutatedRef = React.useRef(false);
  const projectsRef = React.useRef<ProjectRecord[]>([]);
  const activeProjectIdRef = React.useRef<string | null>(null);
  const storeRevisionRef = React.useRef<number>(0);
  const isDirtyRef = React.useRef(false);
  const saveTimerRef = React.useRef<number | null>(null);
  const successTimersRef = React.useRef<Map<string, number>>(new Map());
  const latestRequestIdByProjectRef = React.useRef<Map<string, string>>(
    new Map()
  );
  const deletedProjectIdsRef = React.useRef<Set<string>>(new Set());

  React.useEffect(() => {
    projectsRef.current = projects;
    activeProjectIdRef.current = activeProjectId;
  }, [projects, activeProjectId]);

  const activeProject = React.useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId]
  );

  const persistStoreNow = React.useCallback(
    (
      nextProjects: ProjectRecord[],
      nextActiveId: string | null,
      options?: { forceOverwrite?: boolean }
    ): boolean => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }

      const res = saveProjectStore({
        projects: nextProjects,
        activeProjectId: nextActiveId,
        expectedRevision: options?.forceOverwrite
          ? undefined
          : storeRevisionRef.current,
        forceOverwrite: options?.forceOverwrite,
      });

      if (res.ok) {
        storeRevisionRef.current = res.store.revision;
        isDirtyRef.current = false;
        setLastSavedAt(res.store.updatedAt);
        setCrossTabConflict(null);
        setStorageWarning((prev) => (prev?.canRetrySave ? null : prev));
        return true;
      }

      if (res.reason === "conflict") {
        setCrossTabConflict({
          message: res.message,
          latestStore: res.latestStore,
        });
        setStatusAnnouncement(res.message);
        return false;
      }

      setStorageWarning({
        message: res.message,
        canRetrySave: true,
      });
      setStatusAnnouncement(res.message);
      return false;
    },
    []
  );

  const flushPendingSave = React.useCallback(() => {
    if (!hasHydratedRef.current) return;
    if (storageWarning?.canDiscard) return;
    if (!isDirtyRef.current && saveTimerRef.current === null) return;

    persistStoreNow(projectsRef.current, activeProjectIdRef.current);
  }, [persistStoreNow, storageWarning?.canDiscard]);

  const scheduleDebouncedSave = React.useCallback(
    (nextProjects: ProjectRecord[], nextActiveId: string | null) => {
      isDirtyRef.current = true;
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null;
        persistStoreNow(nextProjects, nextActiveId);
      }, 100);
    },
    [persistStoreNow]
  );

  // Hydrate store (with automatic v1 -> v2 migration & interrupted analysis recovery)
  React.useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled || hasUserMutatedRef.current) {
        hasHydratedRef.current = true;
        return;
      }

      const loaded = loadProjectStore(undefined, {
        recoverInterruptedAnalysis: true,
      });

      const sampleId = new URLSearchParams(window.location.search).get("sample");
      const matchedSample = SAMPLE_REQUESTS.find((s) => s.id === sampleId);

      if (loaded.status === "ok") {
        let hydratedProjects = loaded.store.projects;
        let hydratedActiveId = loaded.store.activeProjectId;
        storeRevisionRef.current = loaded.store.revision;

        if (matchedSample) {
          const existingMatch = hydratedProjects.find(
            (p) => p.requestText === matchedSample.text
          );
          if (existingMatch) {
            hydratedActiveId = existingMatch.id;
          } else {
            const sampleProject = createEmptyProjectRecord({
              name: matchedSample.label,
              requestText: matchedSample.text,
            });
            hydratedProjects = sortProjectsNewestFirst([
              sampleProject,
              ...hydratedProjects,
            ]);
            hydratedActiveId = sampleProject.id;
            const saved = saveProjectStore({
              projects: hydratedProjects,
              activeProjectId: hydratedActiveId,
              forceOverwrite: true,
            });
            if (saved.ok) {
              storeRevisionRef.current = saved.store.revision;
            }
          }
        }

        setProjects(hydratedProjects);
        setActiveProjectId(hydratedActiveId);
        projectsRef.current = hydratedProjects;
        activeProjectIdRef.current = hydratedActiveId;
        setLastSavedAt(loaded.store.updatedAt);

        const initialEditState: Record<string, boolean> = {};
        for (const proj of hydratedProjects) {
          initialEditState[proj.id] = !proj.analysis;
        }
        setIsEditingSourceByProject(initialEditState);

        if (loaded.corruptWarning) {
          setStorageWarning({
            message: loaded.corruptWarning,
            rawValue: loaded.corruptRaw,
          });
        }
      } else if (loaded.status === "corrupt") {
        setStorageWarning({
          message: loaded.message,
          rawValue: loaded.rawValue,
          canDiscard: true,
        });
      } else {
        storeRevisionRef.current = loaded.store.revision;
        if (matchedSample) {
          const sampleProject = createEmptyProjectRecord({
            name: matchedSample.label,
            requestText: matchedSample.text,
          });
          const initialProjects = [sampleProject];
          setProjects(initialProjects);
          setActiveProjectId(sampleProject.id);
          projectsRef.current = initialProjects;
          activeProjectIdRef.current = sampleProject.id;
          setIsEditingSourceByProject({ [sampleProject.id]: true });
          persistStoreNow(initialProjects, sampleProject.id, {
            forceOverwrite: true,
          });
        }
      }

      hasHydratedRef.current = true;
    });

    return () => {
      cancelled = true;
    };
  }, [persistStoreNow]);

  // Flush pending changes when hidden, closing, or unmounting; clean up timers
  React.useEffect(() => {
    const timersMap = successTimersRef.current;
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushPendingSave();
      }
    };
    const handlePageHide = () => {
      flushPendingSave();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      flushPendingSave();
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      for (const timer of timersMap.values()) {
        window.clearTimeout(timer);
      }
      timersMap.clear();
    };
  }, [flushPendingSave]);

  // Cross-tab detection via native storage event
  React.useEffect(() => {
    const handleStorageEvent = (event: StorageEvent) => {
      if (event.key !== PROJECTS_STORE_STORAGE_KEY || !event.newValue) return;
      const loaded = loadProjectStore(undefined, {
        recoverInterruptedAnalysis: false,
      });
      if (
        loaded.status === "ok" &&
        loaded.store.revision > storeRevisionRef.current
      ) {
        setCrossTabConflict({
          message:
            "Another browser tab saved newer project changes. Load the latest version or keep this tab's changes.",
          latestStore: loaded.store,
        });
        setStatusAnnouncement(
          "Detected newer project data saved in another browser tab."
        );
      }
    };

    window.addEventListener("storage", handleStorageEvent);
    return () => window.removeEventListener("storage", handleStorageEvent);
  }, []);

  // Printing lifecycle for PDF export
  React.useEffect(() => {
    if (!isPrinting) return;
    const handleAfterPrint = () => setIsPrinting(false);
    window.addEventListener("afterprint", handleAfterPrint);
    window.print();
    const timer = window.setTimeout(() => setIsPrinting(false), 300);
    return () => {
      window.removeEventListener("afterprint", handleAfterPrint);
      window.clearTimeout(timer);
    };
  }, [isPrinting]);

  const updateProjectRecord = React.useCallback(
    (
      targetProjectId: string,
      updater: (project: ProjectRecord) => ProjectRecord,
      options?: { immediate?: boolean }
    ) => {
      hasUserMutatedRef.current = true;
      hasHydratedRef.current = true;
      const currentList = projectsRef.current;
      if (!currentList.some((p) => p.id === targetProjectId)) return;

      const nextProjects = sortProjectsNewestFirst(
        currentList.map((p) => (p.id === targetProjectId ? updater(p) : p))
      );

      projectsRef.current = nextProjects;
      setProjects(nextProjects);

      if (options?.immediate) {
        isDirtyRef.current = true;
        persistStoreNow(nextProjects, activeProjectIdRef.current);
      } else {
        scheduleDebouncedSave(nextProjects, activeProjectIdRef.current);
      }
    },
    [persistStoreNow, scheduleDebouncedSave]
  );

  const handleNewProject = () => {
    hasUserMutatedRef.current = true;
    hasHydratedRef.current = true;
    flushPendingSave();

    const freshProject = createEmptyProjectRecord();
    const nextProjects = sortProjectsNewestFirst([
      freshProject,
      ...projectsRef.current,
    ]);

    projectsRef.current = nextProjects;
    activeProjectIdRef.current = freshProject.id;
    setProjects(nextProjects);
    setActiveProjectId(freshProject.id);
    setIsEditingSourceByProject((prev) => ({
      ...prev,
      [freshProject.id]: true,
    }));
    setRightTabByProject((prev) => ({
      ...prev,
      [freshProject.id]: "results",
    }));
    setMobileTabByProject((prev) => ({
      ...prev,
      [freshProject.id]: "request",
    }));

    persistStoreNow(nextProjects, freshProject.id);
    setStatusAnnouncement("Created new project.");
  };

  const handleSelectProject = (targetId: string) => {
    if (targetId === activeProjectIdRef.current) return;
    flushPendingSave();

    const target = projectsRef.current.find((p) => p.id === targetId);
    if (!target) return;

    activeProjectIdRef.current = target.id;
    setActiveProjectId(target.id);
    setIsEditingSourceByProject((prev) => ({
      ...prev,
      [target.id]: prev[target.id] ?? !target.analysis,
    }));
    persistStoreNow(projectsRef.current, target.id);
    setStatusAnnouncement(`Switched to project "${target.name}".`);
  };

  const handleRenameProject = (targetId: string, nextName: string): boolean => {
    const trimmed = nextName.trim();
    if (!trimmed) {
      return false;
    }
    const now = new Date().toISOString();
    updateProjectRecord(
      targetId,
      (proj) => ({ ...proj, name: trimmed, updatedAt: now }),
      { immediate: true }
    );
    setTitleErrorByProject((prev) => ({ ...prev, [targetId]: null }));
    setStatusAnnouncement(`Renamed project to "${trimmed}".`);
    return true;
  };

  const handleDeleteProject = (targetId: string) => {
    flushPendingSave();
    const target = projectsRef.current.find((p) => p.id === targetId);

    deletedProjectIdsRef.current.add(targetId);
    latestRequestIdByProjectRef.current.delete(targetId);

    const existingTimer = successTimersRef.current.get(targetId);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
      successTimersRef.current.delete(targetId);
    }

    const remaining = sortProjectsNewestFirst(
      projectsRef.current.filter((p) => p.id !== targetId)
    );
    const nextActiveId =
      activeProjectIdRef.current === targetId
        ? remaining[0]?.id ?? null
        : activeProjectIdRef.current;

    projectsRef.current = remaining;
    activeProjectIdRef.current = nextActiveId;
    setProjects(remaining);
    setActiveProjectId(nextActiveId);

    setPendingReanalysisByProject((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    setSelectionByProject((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    setValidationErrorByProject((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    setTitleErrorByProject((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });

    persistStoreNow(remaining, nextActiveId);
    setStatusAnnouncement(
      target ? `Deleted project "${target.name}".` : "Deleted project."
    );
  };

  const handleChangeProjectTitle = (targetId: string, nextTitle: string) => {
    const trimmed = nextTitle.trim();
    if (!trimmed) {
      setTitleErrorByProject((prev) => ({
        ...prev,
        [targetId]: "Project title cannot be empty.",
      }));
      return;
    }

    setTitleErrorByProject((prev) => ({ ...prev, [targetId]: null }));
    const now = new Date().toISOString();
    updateProjectRecord(targetId, (proj) => ({
      ...proj,
      name: nextTitle,
      updatedAt: now,
    }));
  };

  const handleChangeText = (targetId: string, nextText: string) => {
    setValidationErrorByProject((prev) => ({ ...prev, [targetId]: null }));
    setSelectionByProject((prev) => ({ ...prev, [targetId]: null }));

    const now = new Date().toISOString();
    updateProjectRecord(targetId, (proj) => {
      if (!proj.analysis) {
        return {
          ...proj,
          requestText: nextText,
          analysisError: null,
          updatedAt: now,
        };
      }
      const revalidated = revalidateAnalysisAgainstText(proj.analysis, nextText);
      return {
        ...proj,
        requestText: nextText,
        analysis: revalidated,
        brief: assembleBrief(revalidated, proj.brief),
        analysisError: null,
        updatedAt: now,
      };
    });
  };

  const handleBackToEditor = (targetId: string) => {
    updateProjectRecord(
      targetId,
      (proj) => ({
        ...proj,
        analysisStatus: proj.analysis ? "analysed" : "draft",
        analysisError: null,
        updatedAt: new Date().toISOString(),
      }),
      { immediate: true }
    );
    setIsEditingSourceByProject((prev) => ({ ...prev, [targetId]: true }));
    setMobileTabByProject((prev) => ({ ...prev, [targetId]: "request" }));
  };

  const handleAnalyze = async (targetProjectId: string, preferDemo = false) => {
    const project = projectsRef.current.find((p) => p.id === targetProjectId);
    if (!project) return;

    // Prevent concurrent duplicate submissions for the same project
    if (project.analysisStatus === "analysing") {
      return;
    }

    const parsed = AnalyzeApiRequestSchema.safeParse({
      requestText: project.requestText,
      preferDemo: preferDemo || undefined,
    });
    if (!parsed.success) {
      setValidationErrorByProject((prev) => ({
        ...prev,
        [targetProjectId]:
          parsed.error.issues[0]?.message ??
          "Please enter a valid client request before analyzing.",
      }));
      return;
    }

    const requestId = createClientId("req");
    latestRequestIdByProjectRef.current.set(targetProjectId, requestId);

    setValidationErrorByProject((prev) => ({
      ...prev,
      [targetProjectId]: null,
    }));
    setAnalysisStartedAtByProject((prev) => ({
      ...prev,
      [targetProjectId]: Date.now(),
    }));
    setMobileTabByProject((prev) => ({
      ...prev,
      [targetProjectId]: "results",
    }));

    const startTime = new Date().toISOString();
    updateProjectRecord(
      targetProjectId,
      (proj) => ({
        ...proj,
        analysisStatus: "analysing",
        analysisError: null,
        updatedAt: startTime,
      }),
      { immediate: true }
    );

    setStatusAnnouncement(`Analyzing "${project.name}".`);

    const isStillLatestForProject = () => {
      if (deletedProjectIdsRef.current.has(targetProjectId)) return false;
      if (!projectsRef.current.some((p) => p.id === targetProjectId)) {
        return false;
      }
      return (
        latestRequestIdByProjectRef.current.get(targetProjectId) === requestId
      );
    };

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestText: project.requestText,
          ...(preferDemo ? { preferDemo: true } : {}),
        }),
      });

      if (!isStillLatestForProject()) return;

      const rawJson = await response.json().catch(() => null);
      if (!isStillLatestForProject()) return;

      const parsedResponse = AnalyzeApiResponseSchema.safeParse(rawJson);

      if (!parsedResponse.success) {
        const errorObj = {
          message:
            "Received an unexpected response from the server. Your text was kept.",
          retryable: true,
        };
        updateProjectRecord(
          targetProjectId,
          (proj) => ({
            ...proj,
            analysisStatus: "failed",
            analysisError: errorObj,
            updatedAt: new Date().toISOString(),
          }),
          { immediate: true }
        );
        if (activeProjectIdRef.current === targetProjectId) {
          setStatusAnnouncement(errorObj.message);
        }
        return;
      }

      if (!parsedResponse.data.ok) {
        const errorObj = {
          message: parsedResponse.data.error.message,
          retryable: parsedResponse.data.error.retryable,
        };
        updateProjectRecord(
          targetProjectId,
          (proj) => ({
            ...proj,
            analysisStatus: "failed",
            analysisError: errorObj,
            updatedAt: new Date().toISOString(),
          }),
          { immediate: true }
        );
        if (activeProjectIdRef.current === targetProjectId) {
          setStatusAnnouncement(errorObj.message);
        }
        return;
      }

      const nextAnalysis = parsedResponse.data.analysis;
      const latestProj = projectsRef.current.find(
        (p) => p.id === targetProjectId
      );
      if (!latestProj) return;

      if (latestProj.analysis) {
        updateProjectRecord(
          targetProjectId,
          (proj) => ({
            ...proj,
            analysisStatus: "analysed",
            analysisError: null,
            updatedAt: new Date().toISOString(),
          }),
          { immediate: true }
        );
        const diff = computeReanalysisDiff(latestProj.analysis, nextAnalysis);
        setPendingReanalysisByProject((prev) => ({
          ...prev,
          [targetProjectId]: { next: nextAnalysis, diff },
        }));
        setIsEditingSourceByProject((prev) => ({
          ...prev,
          [targetProjectId]: false,
        }));
        setMobileTabByProject((prev) => ({
          ...prev,
          [targetProjectId]: "results",
        }));
        setStatusAnnouncement(
          `Updated analysis ready for "${latestProj.name}".`
        );
      } else {
        updateProjectRecord(
          targetProjectId,
          (proj) => ({
            ...proj,
            analysisStatus: "analysed",
            analysisError: null,
            analysis: nextAnalysis,
            brief: assembleBrief(nextAnalysis, proj.brief),
            checklist: syncChecklistFromAnalysis(nextAnalysis, proj.checklist),
            updatedAt: new Date().toISOString(),
          }),
          { immediate: true }
        );
        setIsEditingSourceByProject((prev) => ({
          ...prev,
          [targetProjectId]: false,
        }));
        setSelectionByProject((prev) => ({
          ...prev,
          [targetProjectId]: null,
        }));
        setMobileTabByProject((prev) => ({
          ...prev,
          [targetProjectId]: "results",
        }));
        setRightTabByProject((prev) => ({
          ...prev,
          [targetProjectId]: "results",
        }));

        if (activeProjectIdRef.current === targetProjectId) {
          setSuccessTransitionByProject((prev) => ({
            ...prev,
            [targetProjectId]: true,
          }));
          const timer = window.setTimeout(() => {
            successTimersRef.current.delete(targetProjectId);
            setSuccessTransitionByProject((prev) => {
              const next = { ...prev };
              delete next[targetProjectId];
              return next;
            });
          }, 200);
          successTimersRef.current.set(targetProjectId, timer);
        }

        setStatusAnnouncement(
          `Analysis complete for "${latestProj.name}": ${nextAnalysis.requirements.length} items extracted.`
        );
      }
    } catch {
      if (!isStillLatestForProject()) return;
      const errorObj = {
        message:
          "Network error while contacting the analysis service. Your text was kept.",
        retryable: true,
      };
      updateProjectRecord(
        targetProjectId,
        (proj) => ({
          ...proj,
          analysisStatus: "failed",
          analysisError: errorObj,
          updatedAt: new Date().toISOString(),
        }),
        { immediate: true }
      );
      if (activeProjectIdRef.current === targetProjectId) {
        setStatusAnnouncement(errorObj.message);
      }
    }
  };

  const handleClearActiveProject = (targetId: string) => {
    latestRequestIdByProjectRef.current.delete(targetId);
    setPendingReanalysisByProject((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    setSelectionByProject((prev) => ({ ...prev, [targetId]: null }));
    setValidationErrorByProject((prev) => ({ ...prev, [targetId]: null }));
    setTitleErrorByProject((prev) => ({ ...prev, [targetId]: null }));
    setIsEditingSourceByProject((prev) => ({ ...prev, [targetId]: true }));
    setRightTabByProject((prev) => ({ ...prev, [targetId]: "results" }));
    setMobileTabByProject((prev) => ({ ...prev, [targetId]: "request" }));

    updateProjectRecord(
      targetId,
      (proj) => ({
        ...proj,
        requestText: "",
        analysisStatus: "draft",
        analysisError: null,
        analysis: null,
        brief: null,
        checklist: [],
        updatedAt: new Date().toISOString(),
      }),
      { immediate: true }
    );
    setStatusAnnouncement("Cleared client request and analysis results.");
  };

  const handleDiscardCorruptStorage = () => {
    clearProjectStoreExplicitly();
    clearCurrentProjectExplicitly();
    storeRevisionRef.current = 0;
    setStorageWarning(null);
    setStatusAnnouncement("Cleared unreadable saved data.");
  };

  const handleReloadFromConflict = () => {
    const latest =
      crossTabConflict?.latestStore ??
      loadProjectStore(undefined, { recoverInterruptedAnalysis: false });
    const store =
      "projects" in latest
        ? latest
        : latest.status === "ok" || latest.status === "empty"
          ? latest.store
          : null;
    if (!store) return;

    storeRevisionRef.current = store.revision;
    isDirtyRef.current = false;
    projectsRef.current = store.projects;
    activeProjectIdRef.current = store.activeProjectId;
    setProjects(store.projects);
    setActiveProjectId(store.activeProjectId);
    setLastSavedAt(store.updatedAt);
    setCrossTabConflict(null);
    setStatusAnnouncement("Loaded latest projects from storage.");
  };

  const handleForceOverwriteConflict = () => {
    persistStoreNow(projectsRef.current, activeProjectIdRef.current, {
      forceOverwrite: true,
    });
    setStatusAnnouncement("Saved this tab's project changes.");
  };

  const handleToggleVerify = (targetId: string, requirementId: string) => {
    const now = new Date().toISOString();
    updateProjectRecord(targetId, (proj) => {
      if (!proj.analysis) return proj;
      const updatedAnalysis: AnalysisResult = {
        ...proj.analysis,
        requirements: proj.analysis.requirements.map((item) =>
          item.id === requirementId
            ? { ...item, userVerified: !item.userVerified }
            : item
        ),
      };
      return {
        ...proj,
        analysis: updatedAnalysis,
        brief: assembleBrief(updatedAnalysis, proj.brief),
        checklist: syncChecklistFromAnalysis(updatedAnalysis, proj.checklist),
        updatedAt: now,
      };
    });
  };

  const handleAcceptReanalysis = (targetId: string) => {
    const pending = pendingReanalysisByProject[targetId];
    if (!pending) return;
    const now = new Date().toISOString();

    updateProjectRecord(
      targetId,
      (proj) => {
        if (!proj.analysis) return proj;
        const merged = applyReanalysisPreservingEdits(
          proj.analysis,
          pending.next,
          proj.brief
        );
        return {
          ...proj,
          analysisStatus: "analysed",
          analysisError: null,
          analysis: merged.analysis,
          brief: merged.brief,
          checklist: syncChecklistFromAnalysis(merged.analysis, proj.checklist),
          updatedAt: now,
        };
      },
      { immediate: true }
    );

    setPendingReanalysisByProject((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    setSelectionByProject((prev) => ({ ...prev, [targetId]: null }));
    setStatusAnnouncement("Accepted updated analysis.");
  };

  const handleRejectReanalysis = (targetId: string) => {
    setPendingReanalysisByProject((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    setStatusAnnouncement("Kept previous analysis.");
  };

  const handleChangeBrief = (targetId: string, nextBrief: ProjectBrief) => {
    const now = new Date().toISOString();
    updateProjectRecord(targetId, (proj) => ({
      ...proj,
      brief: nextBrief,
      updatedAt: now,
    }));
  };

  const handleRebuildBrief = (targetId: string) => {
    const now = new Date().toISOString();
    updateProjectRecord(targetId, (proj) => {
      if (!proj.analysis) return proj;
      return {
        ...proj,
        brief: assembleBrief(proj.analysis, proj.brief),
        updatedAt: now,
      };
    });
    setStatusAnnouncement("Synced brief with verified analysis items.");
  };

  const handleChangeQuestions = (
    targetId: string,
    nextQuestions: ClientQuestion[]
  ) => {
    const now = new Date().toISOString();
    updateProjectRecord(targetId, (proj) => {
      if (!proj.analysis) return proj;
      return {
        ...proj,
        analysis: { ...proj.analysis, questions: nextQuestions },
        updatedAt: now,
      };
    });
  };

  const handleChangeChecklist = (
    targetId: string,
    nextChecklist: ChecklistItem[]
  ) => {
    const now = new Date().toISOString();
    updateProjectRecord(targetId, (proj) => ({
      ...proj,
      checklist: nextChecklist,
      updatedAt: now,
    }));
  };

  const handleSyncChecklist = (targetId: string) => {
    const now = new Date().toISOString();
    updateProjectRecord(targetId, (proj) => {
      if (!proj.analysis) return proj;
      return {
        ...proj,
        checklist: syncChecklistFromAnalysis(proj.analysis, proj.checklist),
        updatedAt: now,
      };
    });
    setStatusAnnouncement("Synced checklist with confirmed scope.");
  };

  const handleExportMarkdown = (proj: ProjectRecord) => {
    if (!proj.brief) return;
    const markdown = briefToMarkdown(proj.brief, {
      analysisMode: proj.analysis?.analysisMode,
    });
    triggerFileDownload(
      `${slugifyTitle(proj.brief.title)}-brief.md`,
      markdown,
      "text/markdown;charset=utf-8"
    );
    setStatusAnnouncement("Exported project brief as Markdown.");
  };

  const handleCopyFullBrief = async (proj: ProjectRecord): Promise<boolean> => {
    if (!proj.brief) return false;
    const markdown = briefToMarkdown(proj.brief, {
      analysisMode: proj.analysis?.analysisMode,
    });
    const ok = await copyTextToClipboard(markdown);
    if (ok) {
      setStatusAnnouncement("Copied full brief to clipboard.");
    }
    return ok;
  };

  const handleCopyQuestions = async (proj: ProjectRecord): Promise<boolean> => {
    if (!proj.analysis || proj.analysis.questions.length === 0) return false;
    const text = formatAllQuestionsForCopy(
      proj.analysis.questions,
      proj.analysis.projectTitle
    );
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setStatusAnnouncement("Copied client questions to clipboard.");
    }
    return ok;
  };

  const handleCopySummary = async (proj: ProjectRecord): Promise<boolean> => {
    if (!proj.brief) return false;
    const text = briefToSummaryText(proj.brief, proj.analysis);
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setStatusAnnouncement("Copied project summary to clipboard.");
    }
    return ok;
  };

  const handleCopyPlainText = async (proj: ProjectRecord): Promise<boolean> => {
    if (!proj.brief) return false;
    const text = briefToPlainText(proj.brief, {
      analysisMode: proj.analysis?.analysisMode,
    });
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setStatusAnnouncement("Copied plain-text brief to clipboard.");
    }
    return ok;
  };

  const handleExportPdf = () => {
    if (!activeProject?.brief) return;
    setStatusAnnouncement("Opened print dialog to save brief as PDF.");
    setIsPrinting(true);
  };

  const handleExportJsonBackup = () => {
    if (projectsRef.current.length === 0) return;
    const json = createJsonBackup({
      currentProject: activeProject,
      history: projectsRef.current,
    });
    const baseName = activeProject
      ? slugifyTitle(activeProject.name)
      : "briefready";
    triggerFileDownload(
      `${baseName}-backup.json`,
      json,
      "application/json;charset=utf-8"
    );
    setStatusAnnouncement("Exported JSON backup.");
  };

  const handleImportJsonBackup = async (file: File) => {
    try {
      const rawText = await file.text();
      const parsed = parseJsonBackup(rawText);
      if (!parsed.ok) {
        setImportStatus({ type: "error", message: parsed.message });
        setStatusAnnouncement(parsed.message);
        return;
      }

      const importedList = [
        ...(parsed.currentProject ? [parsed.currentProject] : []),
        ...parsed.history,
      ];

      if (importedList.length === 0) {
        const msg = "Imported backup (no projects found in file).";
        setImportStatus({ type: "success", message: msg });
        setStatusAnnouncement(msg);
        return;
      }

      for (const item of importedList) {
        deletedProjectIdsRef.current.delete(item.id);
      }

      const merged = mergeProjectHistory(projectsRef.current, importedList, {
        preferImported: true,
      });
      const nextActiveId =
        parsed.currentProject?.id ??
        activeProjectIdRef.current ??
        merged[0]?.id ??
        null;

      projectsRef.current = merged;
      activeProjectIdRef.current = nextActiveId;
      setProjects(merged);
      setActiveProjectId(nextActiveId);

      setIsEditingSourceByProject((prev) => {
        const next = { ...prev };
        for (const item of importedList) {
          next[item.id] = !item.analysis;
        }
        return next;
      });
      if (nextActiveId) {
        setRightTabByProject((prev) => ({ ...prev, [nextActiveId]: "results" }));
      }

      persistStoreNow(merged, nextActiveId, { forceOverwrite: true });

      const restoredLabel = parsed.currentProject
        ? `restored "${parsed.currentProject.name}"`
        : `imported ${importedList.length} project${
            importedList.length === 1 ? "" : "s"
          }`;
      const successMessage = `Imported backup: ${restoredLabel}.`;
      setImportStatus({ type: "success", message: successMessage });
      setStatusAnnouncement(successMessage);
    } catch {
      const message =
        "Could not read the selected file. Your existing workspace was left untouched.";
      setImportStatus({ type: "error", message });
      setStatusAnnouncement(message);
    }
  };

  // Active project derived view state
  const currentId = activeProject?.id ?? null;
  const currentAnalysis = activeProject?.analysis ?? null;
  const currentBrief = activeProject?.brief ?? null;
  const currentChecklist = activeProject?.checklist ?? [];
  const currentPendingReanalysis = currentId
    ? pendingReanalysisByProject[currentId] ?? null
    : null;
  const currentSelection = currentId
    ? selectionByProject[currentId] ?? null
    : null;
  const currentIsEditingSource = currentId
    ? isEditingSourceByProject[currentId] ?? !currentAnalysis
    : true;
  const currentRightTab: RightTab = currentId
    ? rightTabByProject[currentId] ?? "results"
    : "results";
  const currentMobileTab: MobileTab = currentId
    ? mobileTabByProject[currentId] ?? "request"
    : "request";
  const currentValidationError = currentId
    ? validationErrorByProject[currentId] ?? null
    : null;
  const currentTitleError = currentId
    ? titleErrorByProject[currentId] ?? null
    : null;
  const currentIsAnalysing = activeProject?.analysisStatus === "analysing";
  const currentIsSuccessTransition = currentId
    ? Boolean(successTransitionByProject[currentId])
    : false;
  const currentApiError = activeProject?.analysisError ?? null;
  const currentShowErrorView =
    activeProject?.analysisStatus === "failed" &&
    Boolean(currentApiError) &&
    !currentIsAnalysing;

  const showSourceOnMobile = currentMobileTab === "request";
  const showResultsOnMobile = currentMobileTab === "results";
  const completedChecklistCount = currentChecklist.filter(
    (i) => i.completed
  ).length;

  return (
    <>
      <WorkspaceNavbar
        currentRoute="workspace"
        projects={projects}
        activeProject={activeProject}
        onSelectProject={handleSelectProject}
        onNewProject={handleNewProject}
        onRenameProject={handleRenameProject}
        onDeleteProject={handleDeleteProject}
        onCopyBrief={() =>
          activeProject
            ? handleCopyFullBrief(activeProject)
            : Promise.resolve(false)
        }
        onCopyQuestions={() =>
          activeProject
            ? handleCopyQuestions(activeProject)
            : Promise.resolve(false)
        }
        onCopySummary={() =>
          activeProject
            ? handleCopySummary(activeProject)
            : Promise.resolve(false)
        }
        onDownloadPdf={handleExportPdf}
        onCopyMarkdown={() =>
          activeProject
            ? handleCopyFullBrief(activeProject)
            : Promise.resolve(false)
        }
        onDownloadMarkdown={() => {
          if (activeProject) handleExportMarkdown(activeProject);
        }}
        onCopyPlainText={() =>
          activeProject
            ? handleCopyPlainText(activeProject)
            : Promise.resolve(false)
        }
        onExportJson={handleExportJsonBackup}
        onImportJson={handleImportJsonBackup}
      />

      <main
        id="main-content"
        className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-4 sm:px-6 sm:py-6 print:hidden"
      >
        <div className="space-y-4">
          <div className="sr-only" aria-live="polite" role="status">
            {statusAnnouncement}
          </div>

          {storageWarning ? (
            <StorageRecoveryBanner
              message={storageWarning.message}
              rawValue={storageWarning.rawValue}
              onRetrySave={
                storageWarning.canRetrySave
                  ? () =>
                      persistStoreNow(
                        projectsRef.current,
                        activeProjectIdRef.current
                      )
                  : undefined
              }
              onDiscardCorrupt={
                storageWarning.canDiscard
                  ? handleDiscardCorruptStorage
                  : undefined
              }
            />
          ) : null}

          {crossTabConflict ? (
            <CrossTabConflictBanner
              message={crossTabConflict.message}
              onReloadLatest={handleReloadFromConflict}
              onOverwriteWithCurrent={handleForceOverwriteConflict}
            />
          ) : null}

          {importStatus ? (
            <div
              role={importStatus.type === "error" ? "alert" : "status"}
              className={`flex items-center justify-between gap-3 rounded-[12px] border px-4 py-2.5 text-xs ${
                importStatus.type === "error"
                  ? "border-missing/35 bg-missing-bg text-missing"
                  : "border-confirmed/35 bg-confirmed-bg text-confirmed"
              }`}
            >
              <span>{importStatus.message}</span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setImportStatus(null)}
              >
                Dismiss
              </Button>
            </div>
          ) : null}

          {!activeProject ? (
            <EmptyWorkspaceState onNewProject={handleNewProject} />
          ) : (
            <div className="space-y-4">
              {lastSavedAt ? (
                <div className="flex justify-end text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 text-confirmed">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Autosaved locally ({new Date(lastSavedAt).toLocaleTimeString()})
                  </span>
                </div>
              ) : null}

              {/* Mobile View Switcher */}
              <div className="lg:hidden">
                <Tabs
                  value={currentMobileTab}
                  onValueChange={(val) =>
                    setMobileTabByProject((prev) => ({
                      ...prev,
                      [activeProject.id]:
                        val === "results" ? "results" : "request",
                    }))
                  }
                >
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="request">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      Request
                    </TabsTrigger>
                    <TabsTrigger value="results">
                      <LayoutList className="h-4 w-4" aria-hidden="true" />
                      Results{" "}
                      {currentAnalysis
                        ? `(${currentAnalysis.requirements.length})`
                        : ""}
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>

              {/* Single-DOM Responsive Split View */}
              <div className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-6">
                <section
                  aria-label="Client Request Source"
                  className={`${
                    showSourceOnMobile ? "block" : "hidden"
                  } lg:block lg:sticky lg:top-24 min-w-0 space-y-4`}
                >
                  {currentAnalysis && !currentIsEditingSource ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-serif text-lg font-semibold text-primary">
                          Original Request
                        </h2>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            className="lg:hidden"
                            onClick={() =>
                              setMobileTabByProject((prev) => ({
                                ...prev,
                                [activeProject.id]: "results",
                              }))
                            }
                          >
                            <ArrowLeft
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Back to results
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setIsEditingSourceByProject((prev) => ({
                                ...prev,
                                [activeProject.id]: true,
                              }))
                            }
                          >
                            <Edit3
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Edit text
                          </Button>
                        </div>
                      </div>
                      <HighlightedRequest
                        sourceText={activeProject.requestText}
                        selection={currentSelection}
                      />
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {currentAnalysis ? (
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setIsEditingSourceByProject((prev) => ({
                                ...prev,
                                [activeProject.id]: false,
                              }))
                            }
                          >
                            <Eye
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            View highlighted source
                          </Button>
                        </div>
                      ) : null}
                      <RequestInput
                        projectTitle={activeProject.name}
                        onChangeTitle={(nextTitle) =>
                          handleChangeProjectTitle(activeProject.id, nextTitle)
                        }
                        titleError={currentTitleError}
                        requestText={activeProject.requestText}
                        onChangeText={(nextText) =>
                          handleChangeText(activeProject.id, nextText)
                        }
                        onAnalyze={() => handleAnalyze(activeProject.id, false)}
                        onAnalyzeDemo={() =>
                          handleAnalyze(activeProject.id, true)
                        }
                        onClear={() =>
                          handleClearActiveProject(activeProject.id)
                        }
                        isLoading={currentIsAnalysing}
                        validationError={currentValidationError}
                        apiError={null}
                        hasExistingAnalysis={Boolean(currentAnalysis)}
                      />
                    </div>
                  )}
                </section>

                <section
                  aria-label="Analysis and Project Brief"
                  className={`${
                    showResultsOnMobile ? "block" : "hidden"
                  } lg:block min-w-0 space-y-4`}
                >
                  {currentPendingReanalysis ? (
                    <ReanalysisBanner
                      diff={currentPendingReanalysis.diff}
                      onAccept={() => handleAcceptReanalysis(activeProject.id)}
                      onReject={() => handleRejectReanalysis(activeProject.id)}
                    />
                  ) : null}

                  {currentIsAnalysing || currentIsSuccessTransition ? (
                    <AnalysisProcessingView
                      projectName={activeProject.name}
                      phase={
                        currentIsSuccessTransition ? "success" : "processing"
                      }
                      startedAtMs={
                        analysisStartedAtByProject[activeProject.id] ?? null
                      }
                    />
                  ) : currentShowErrorView ? (
                    <AnalysisProcessingView
                      projectName={activeProject.name}
                      phase="error"
                      errorDetail={currentApiError}
                      onRetry={() => handleAnalyze(activeProject.id, false)}
                      onBackToEditor={() =>
                        handleBackToEditor(activeProject.id)
                      }
                    />
                  ) : currentAnalysis ? (
                    <div className="space-y-4">
                      <Tabs
                        value={currentRightTab}
                        onValueChange={(val) => {
                          if (
                            val === "results" ||
                            val === "brief" ||
                            val === "questions" ||
                            val === "checklist"
                          ) {
                            setRightTabByProject((prev) => ({
                              ...prev,
                              [activeProject.id]: val,
                            }));
                          }
                        }}
                      >
                        <TabsList className="grid w-full grid-cols-2 sm:inline-flex sm:w-auto sm:flex-wrap h-auto">
                          <TabsTrigger value="results" className="text-xs sm:text-sm px-2.5 sm:px-3">
                            <LayoutList
                              className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="truncate">Analysis Results</span>
                          </TabsTrigger>
                          <TabsTrigger value="brief" className="text-xs sm:text-sm px-2.5 sm:px-3">
                            <FileCheck2
                              className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="truncate">Project Brief</span>
                          </TabsTrigger>
                          <TabsTrigger value="questions" className="text-xs sm:text-sm px-2.5 sm:px-3">
                            <MessageSquareQuote
                              className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="truncate">
                              Client Questions ({currentAnalysis.questions.length})
                            </span>
                          </TabsTrigger>
                          <TabsTrigger value="checklist" className="text-xs sm:text-sm px-2.5 sm:px-3">
                            <CheckSquare
                              className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="truncate">
                              Checklist ({completedChecklistCount}/
                              {currentChecklist.length})
                            </span>
                          </TabsTrigger>
                        </TabsList>
                      </Tabs>

                      {currentRightTab === "results" ? (
                        <ResultsDashboard
                          analysis={currentAnalysis}
                          onSelectEvidence={(nextSel) => {
                            setSelectionByProject((prev) => ({
                              ...prev,
                              [activeProject.id]: nextSel,
                            }));
                            setIsEditingSourceByProject((prev) => ({
                              ...prev,
                              [activeProject.id]: false,
                            }));
                            setMobileTabByProject((prev) => ({
                              ...prev,
                              [activeProject.id]: "request",
                            }));
                          }}
                          onToggleVerify={(reqId) =>
                            handleToggleVerify(activeProject.id, reqId)
                          }
                        />
                      ) : currentRightTab === "brief" && currentBrief ? (
                        <BriefBuilder
                          brief={currentBrief}
                          onChangeBrief={(nextBrief) =>
                            handleChangeBrief(activeProject.id, nextBrief)
                          }
                          onRebuildFromAnalysis={() =>
                            handleRebuildBrief(activeProject.id)
                          }
                          onExportMarkdown={() =>
                            handleExportMarkdown(activeProject)
                          }
                          onExportPdf={handleExportPdf}
                          onExportJson={handleExportJsonBackup}
                          onCopyFullBrief={() =>
                            handleCopyFullBrief(activeProject)
                          }
                        />
                      ) : currentRightTab === "questions" ? (
                        <QuestionsPanel
                          projectTitle={currentAnalysis.projectTitle}
                          questions={currentAnalysis.questions}
                          onChangeQuestions={(nextQ) =>
                            handleChangeQuestions(activeProject.id, nextQ)
                          }
                          onAnnounce={setStatusAnnouncement}
                        />
                      ) : (
                        <ChecklistPanel
                          checklist={currentChecklist}
                          onChangeChecklist={(nextChk) =>
                            handleChangeChecklist(activeProject.id, nextChk)
                          }
                          onSyncFromScope={() =>
                            handleSyncChecklist(activeProject.id)
                          }
                        />
                      )}
                    </div>
                  ) : (
                    <div className="rounded-[12px] border border-dashed border-border bg-secondary/40 p-8 text-center space-y-2">
                      <h2 className="font-serif text-lg font-semibold text-primary">
                        Evidence-linked results appear here
                      </h2>
                      <p className="mx-auto max-w-md text-sm text-muted-foreground">
                        Paste a client request or choose one of the three
                        sample requests, then select{" "}
                        <strong>Analyze Request</strong> to separate confirmed
                        scope from unclear wording and missing information.
                      </p>
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}
        </div>
      </main>

      {activeProject?.brief && isPrinting ? (
        <PrintableBrief
          brief={activeProject.brief}
          analysis={activeProject.analysis}
          checklist={activeProject.checklist}
        />
      ) : null}
    </>
  );
}
