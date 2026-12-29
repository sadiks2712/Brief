"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { AnalysisProcessingView } from "@/components/workspace/AnalysisProcessingView";
import { RequestInput } from "@/components/workspace/RequestInput";
import { SAMPLE_REQUESTS, type SampleRequestEntry } from "@/lib/ai/demo";
import { assembleBrief } from "@/lib/analysis/brief";
import { syncChecklistFromAnalysis } from "@/lib/analysis/checklist";
import {
  createEmptyProjectRecord,
  DEFAULT_PROJECT_TITLE,
  loadProjectStore,
  saveProjectStore,
} from "@/lib/storage/projectStorage";
import {
  AnalyzeApiRequestSchema,
  AnalyzeApiResponseSchema,
  type ProjectRecord,
} from "@/lib/validation/schemas";

const NEW_PAGE_SAMPLES: SampleRequestEntry[] = [
  {
    id: "bakery",
    label: "Bakery website",
    text: SAMPLE_REQUESTS[0].text,
  },
  {
    id: "coaching-portal",
    label: "Coaching portal",
    text: "Build an online coaching portal where clients can book 1-on-1 sessions, view weekly worksheets, and track milestones. Launch next month.",
  },
  {
    id: "apparel-store",
    label: "Apparel store",
    text: SAMPLE_REQUESTS[2].text,
  },
];

export function NewProjectClient() {
  const router = useRouter();
  const [projectTitle, setProjectTitle] = React.useState(DEFAULT_PROJECT_TITLE);
  const [titleError, setTitleError] = React.useState<string | null>(null);
  const [requestText, setRequestText] = React.useState("");
  const [processingState, setProcessingState] = React.useState<
    "idle" | "processing" | "success" | "error"
  >("idle");
  const [startedAtMs, setStartedAtMs] = React.useState<number | null>(null);
  const [validationError, setValidationError] = React.useState<string | null>(
    null
  );
  const [apiError, setApiError] = React.useState<{
    message: string;
    retryable: boolean;
  } | null>(null);
  const [hasSubmitted, setHasSubmitted] = React.useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = React.useState(false);
  const [statusAnnouncement, setStatusAnnouncement] = React.useState("");
  const inFlightRef = React.useRef(false);
  const redirectTimerRef = React.useRef<number | null>(null);

  const resetFormToEmpty = React.useCallback(() => {
    setProjectTitle(DEFAULT_PROJECT_TITLE);
    setTitleError(null);
    setRequestText("");
    setValidationError(null);
    setApiError(null);
    setProcessingState("idle");
    setStartedAtMs(null);
    setHasSubmitted(false);
  }, []);

  React.useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    const handleNewProjectRequest = () => {
      if (processingState === "processing") return;
      if (!hasSubmitted && requestText.trim().length > 0) {
        setConfirmResetOpen(true);
        return;
      }
      resetFormToEmpty();
      setStatusAnnouncement("Started a blank new project request.");
    };

    window.addEventListener(
      "briefready:new-project-request",
      handleNewProjectRequest
    );
    return () => {
      window.removeEventListener(
        "briefready:new-project-request",
        handleNewProjectRequest
      );
    };
  }, [hasSubmitted, processingState, requestText, resetFormToEmpty]);

  const handleSaveDraftAndReset = () => {
    const loaded = loadProjectStore(undefined, {
      recoverInterruptedAnalysis: false,
    });
    const existingProjects =
      loaded.status === "ok" || loaded.status === "empty"
        ? loaded.store.projects
        : [];

    const draft = createEmptyProjectRecord({
      name: projectTitle.trim() || DEFAULT_PROJECT_TITLE,
      requestText,
    });

    const saveRes = saveProjectStore({
      projects: [draft, ...existingProjects],
      activeProjectId: draft.id,
      forceOverwrite: true,
    });

    if (!saveRes.ok) {
      setConfirmResetOpen(false);
      setApiError({
        message: saveRes.message,
        retryable: false,
      });
      setProcessingState("error");
      return;
    }

    setConfirmResetOpen(false);
    resetFormToEmpty();
    setStatusAnnouncement(
      `Saved "${draft.name}" as a draft and started a fresh request.`
    );
  };

  const handleSubmit = async (preferDemo = false) => {
    if (inFlightRef.current) return;

    const parsed = AnalyzeApiRequestSchema.safeParse({
      requestText,
      preferDemo: preferDemo || undefined,
    });
    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message ??
          "Please enter a valid client request before reviewing."
      );
      return;
    }

    inFlightRef.current = true;
    setValidationError(null);
    setApiError(null);
    setStartedAtMs(Date.now());
    setProcessingState("processing");
    setStatusAnnouncement("Reviewing client request.");

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestText,
          ...(preferDemo ? { preferDemo: true } : {}),
        }),
      });

      const rawJson = await response.json().catch(() => null);
      const parsedResponse = AnalyzeApiResponseSchema.safeParse(rawJson);

      if (!parsedResponse.success) {
        const err = {
          message:
            "Received an unexpected response from the server. Your text was kept.",
          retryable: true,
        };
        setApiError(err);
        setProcessingState("error");
        setStatusAnnouncement(err.message);
        return;
      }

      if (!parsedResponse.data.ok) {
        const err = {
          message: parsedResponse.data.error.message,
          retryable: parsedResponse.data.error.retryable,
        };
        setApiError(err);
        setProcessingState("error");
        setStatusAnnouncement(err.message);
        return;
      }

      const nextAnalysis = parsedResponse.data.analysis;
      const loaded = loadProjectStore(undefined, {
        recoverInterruptedAnalysis: false,
      });
      const existingProjects =
        loaded.status === "ok" || loaded.status === "empty"
          ? loaded.store.projects
          : [];

      const baseRecord = createEmptyProjectRecord({
        name:
          projectTitle.trim() === DEFAULT_PROJECT_TITLE
            ? nextAnalysis.projectTitle || DEFAULT_PROJECT_TITLE
            : projectTitle.trim() || DEFAULT_PROJECT_TITLE,
        requestText,
      });

      const createdProject: ProjectRecord = {
        ...baseRecord,
        analysisStatus: "analysed",
        analysisError: null,
        analysis: nextAnalysis,
        brief: assembleBrief(nextAnalysis),
        checklist: syncChecklistFromAnalysis(nextAnalysis),
      };

      const saved = saveProjectStore({
        projects: [createdProject, ...existingProjects],
        activeProjectId: createdProject.id,
        forceOverwrite: true,
      });

      if (!saved.ok) {
        setApiError({
          message: saved.message,
          retryable: true,
        });
        setProcessingState("error");
        setStatusAnnouncement(saved.message);
        return;
      }

      setHasSubmitted(true);
      setProcessingState("success");
      setStatusAnnouncement(`Saved "${createdProject.name}" and opening results.`);
      redirectTimerRef.current = window.setTimeout(() => {
        router.push("/workspace");
      }, 200);
    } catch {
      const err = {
        message:
          "Network error while contacting the analysis service. Your text was kept.",
        retryable: true,
      };
      setApiError(err);
      setProcessingState("error");
      setStatusAnnouncement(err.message);
    } finally {
      inFlightRef.current = false;
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl py-4 sm:py-8 space-y-4">
      <div className="sr-only" aria-live="polite" role="status">
        {statusAnnouncement}
      </div>

      {processingState === "processing" || processingState === "success" ? (
        <AnalysisProcessingView
          projectName={projectTitle}
          phase={processingState}
          startedAtMs={startedAtMs}
        />
      ) : processingState === "error" ? (
        <AnalysisProcessingView
          projectName={projectTitle}
          phase="error"
          errorDetail={apiError}
          onRetry={() => handleSubmit(false)}
          onBackToEditor={() => setProcessingState("idle")}
        />
      ) : (
        <RequestInput
          projectTitle={projectTitle}
          onChangeTitle={(next) => {
            if (!next.trim()) {
              setTitleError("Project title cannot be empty.");
              return;
            }
            setTitleError(null);
            setProjectTitle(next);
          }}
          titleError={titleError}
          requestText={requestText}
          onChangeText={(next) => {
            setRequestText(next);
            setValidationError(null);
            setApiError(null);
          }}
          onAnalyze={() => handleSubmit(false)}
          onAnalyzeDemo={() => handleSubmit(true)}
          onClear={resetFormToEmpty}
          isLoading={false}
          validationError={validationError}
          apiError={null}
          hasExistingAnalysis={false}
          cardTitle="New Project Request"
          cardDescription="Paste a client request to extract confirmed scope, ambiguities, and missing details into a new project."
          submitLabel="Review brief"
          requireTextToSubmit={true}
          showKeyboardHint={true}
          sampleOptions={NEW_PAGE_SAMPLES}
        />
      )}

      <Dialog open={confirmResetOpen} onOpenChange={setConfirmResetOpen}>
        <DialogContent>
          <DialogTitle>Save unsaved request as draft?</DialogTitle>
          <DialogDescription>
            You have unsaved text on this page. Save it as a draft in Recent
            Projects before starting a blank request, or keep editing here.
          </DialogDescription>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setConfirmResetOpen(false)}
            >
              Keep editing
            </Button>
            <Button type="button" onClick={handleSaveDraftAndReset}>
              Save as draft &amp; start fresh
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
