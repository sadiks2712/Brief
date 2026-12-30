"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CircleDot,
  FileSearch,
  HelpCircle,
  Layers,
  ListChecks,
  Loader2,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const ANALYSIS_STAGES = [
  {
    label: "Reading original project request.",
    statusText: "Reading your request...",
    Icon: FileSearch,
  },
  {
    label: "Understanding project requirements.",
    statusText: "Understanding project scope...",
    Icon: Sparkles,
  },
  {
    label: "Extracting deliverables and features.",
    statusText: "Extracting deliverables and features...",
    Icon: Layers,
  },
  {
    label: "Identifying confirmed requirements.",
    statusText: "Identifying confirmed requirements...",
    Icon: ShieldCheck,
  },
  {
    label: "Detecting unclear wording.",
    statusText: "Finding ambiguous statements...",
    Icon: CircleDot,
  },
  {
    label: "Finding missing information.",
    statusText: "Checking missing decisions...",
    Icon: HelpCircle,
  },
  {
    label: "Checking contradictions.",
    statusText: "Checking for conflicting details...",
    Icon: Scale,
  },
  {
    label: "Generating client clarification questions.",
    statusText: "Preparing client clarification questions...",
    Icon: ListChecks,
  },
  {
    label: "Preparing editable project brief.",
    statusText: "Preparing your project brief...",
    Icon: FileSearch,
  },
  {
    label: "Finalizing analysis.",
    statusText: "Finalizing evidence-backed brief...",
    Icon: CheckCircle2,
  },
] as const;

interface AnalysisProcessingViewProps {
  projectName: string;
  phase: "processing" | "success" | "error";
  startedAtMs?: number | null;
  errorDetail?: { message: string; retryable: boolean } | null;
  onRetry?: () => void;
  onBackToEditor?: () => void;
}

export function AnalysisProcessingView({
  projectName,
  phase,
  startedAtMs,
  errorDetail,
  onRetry,
  onBackToEditor,
}: AnalysisProcessingViewProps) {
  const [stageIndex, setStageIndex] = React.useState(0);

  React.useEffect(() => {
    if (phase !== "processing") return;

    const computeInitialStage = () => {
      if (!startedAtMs) return 0;
      const elapsed = Math.max(0, Date.now() - startedAtMs);
      return Math.min(8, Math.floor(elapsed / 1200));
    };

    const syncTimer = window.setTimeout(() => {
      setStageIndex(computeInitialStage());
    }, 0);

    const intervalId = window.setInterval(() => {
      setStageIndex((prev) => (prev < 8 ? prev + 1 : 8));
    }, 1200);

    return () => {
      window.clearTimeout(syncTimer);
      window.clearInterval(intervalId);
    };
  }, [phase, startedAtMs]);

  if (phase === "error") {
    return (
      <Card
        role="alert"
        data-testid="analysis-error-view"
        className="border-missing/35 bg-missing-bg/70"
      >
        <CardContent className="p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-missing/15 text-missing">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-serif text-xl font-semibold text-missing">
                We couldn&apos;t complete this analysis right now.
              </h2>
              <p className="text-sm font-medium text-foreground">
                Your project request is safe. Please retry.
              </p>
              {errorDetail?.message ? (
                <p className="text-xs text-muted-foreground">
                  {errorDetail.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {onRetry && (errorDetail?.retryable ?? true) ? (
              <Button type="button" onClick={onRetry}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry Analysis
              </Button>
            ) : null}
            {onBackToEditor ? (
              <Button type="button" variant="outline" onClick={onBackToEditor}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to Editor
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>
    );
  }

  const effectiveStage = phase === "success" ? 9 : stageIndex;
  const activeStage = ANALYSIS_STAGES[effectiveStage];
  const ActiveIcon = activeStage.Icon;

  return (
    <Card
      role="region"
      aria-live="polite"
      aria-label="Analysis in progress"
      data-testid="analysis-processing-view"
      className="border-primary/25 bg-background shadow-sm"
    >
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                phase === "success"
                  ? "bg-confirmed-bg text-confirmed"
                  : "bg-accent text-primary"
              }`}
            >
              {phase === "success" ? (
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              ) : (
                <ActiveIcon className="h-5 w-5 animate-pulse" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <CardTitle className="text-base sm:text-lg break-words">
                {phase === "success"
                  ? `Analysis ready for “${projectName}”`
                  : `Reviewing “${projectName}”`}
              </CardTitle>
              <p className="text-xs sm:text-sm font-medium text-primary">
                {phase === "success"
                  ? "All checks complete. Opening your project brief..."
                  : activeStage.statusText}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
            {phase === "success" ? (
              <>
                <CheckCircle2
                  className="h-3.5 w-3.5 text-confirmed"
                  aria-hidden="true"
                />
                Complete
              </>
            ) : (
              <>
                <Loader2
                  className="h-3.5 w-3.5 animate-spin text-primary"
                  aria-hidden="true"
                />
                In progress
              </>
            )}
          </span>
        </div>

        {/* Indeterminate / realistic progress track */}
        <div className="mt-4 space-y-1.5">
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-secondary">
            {phase === "success" ? (
              <div className="h-full w-full rounded-full bg-confirmed transition-all duration-300" />
            ) : (
              <div className="analysis-indeterminate-bar h-full w-1/3 rounded-full bg-primary" />
            )}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {phase === "success"
              ? "Evidence verification and brief assembly finished."
              : "Illustrative stage guide while the AI provider evaluates your request."}
          </p>
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
        <ol className="grid gap-2 sm:grid-cols-2">
          {ANALYSIS_STAGES.map((stage, idx) => {
            const isCompleted = phase === "success" || idx < effectiveStage;
            const isCurrent = phase === "processing" && idx === effectiveStage;
            const StageIcon = stage.Icon;

            return (
              <li
                key={stage.label}
                data-stage-state={
                  isCompleted ? "done" : isCurrent ? "active" : "pending"
                }
                className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition-all duration-300 ${
                  isCurrent
                    ? "border-primary/45 bg-accent/60 font-medium text-foreground"
                    : isCompleted
                      ? "border-confirmed/25 bg-confirmed-bg/50 text-foreground"
                      : "border-border/70 bg-secondary/25 text-muted-foreground"
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2
                    className="h-3.5 w-3.5 shrink-0 text-confirmed"
                    aria-hidden="true"
                  />
                ) : isCurrent ? (
                  <Loader2
                    className="h-3.5 w-3.5 shrink-0 animate-spin text-primary"
                    aria-hidden="true"
                  />
                ) : (
                  <StageIcon
                    className="h-3.5 w-3.5 shrink-0 text-muted-foreground/70"
                    aria-hidden="true"
                  />
                )}
                <span>{stage.label}</span>
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
