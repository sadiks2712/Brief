"use client";

import { AlertTriangle, CheckCircle2, HelpCircle, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AmbiguityPanel } from "@/components/workspace/AmbiguityPanel";
import { ContradictionList } from "@/components/workspace/ContradictionList";
import type { HighlightSelection } from "@/components/workspace/HighlightedRequest";
import { MissingInfoPanel } from "@/components/workspace/MissingInfoPanel";
import { RequirementCard } from "@/components/workspace/RequirementCard";
import type { AnalysisResult } from "@/lib/validation/schemas";

interface ResultsDashboardProps {
  analysis: AnalysisResult;
  onSelectEvidence: (selection: HighlightSelection) => void;
  onToggleVerify: (requirementId: string) => void;
}

export function ResultsDashboard({
  analysis,
  onSelectEvidence,
  onToggleVerify,
}: ResultsDashboardProps) {
  const confirmed = analysis.requirements.filter((r) => r.status === "confirmed");
  const unclear = analysis.requirements.filter((r) => r.status === "unclear");
  const missing = analysis.requirements.filter((r) => r.status === "missing");

  return (
    <div className="space-y-6" data-testid="results-dashboard">
      <div className="rounded-[12px] border border-border bg-secondary/50 p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-serif text-[clamp(1.125rem,1rem+0.6vw,1.35rem)] font-semibold text-primary break-words">
              {analysis.projectTitle}
            </h2>
            <p className="text-sm text-muted-foreground break-words">{analysis.overview}</p>
          </div>
          {analysis.analysisMode === "demo" ? (
            <Badge variant="lavender" data-testid="demo-mode-badge">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Demo mode
            </Badge>
          ) : (
            <Badge variant="default">
              Live AI ({analysis.providerName ?? "gemini"})
            </Badge>
          )}
        </div>

        <div
          className="flex flex-wrap items-center gap-2.5"
          aria-label="Requirement status summary"
        >
          <Badge variant="confirmed" data-testid="count-confirmed">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Confirmed: {confirmed.length}
          </Badge>
          <Badge variant="unclear" data-testid="count-unclear">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Unclear: {unclear.length}
          </Badge>
          <Badge variant="missing" data-testid="count-missing">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Missing: {missing.length}
          </Badge>
          <Badge variant="default" data-testid="count-contradictions">
            Contradictions: {analysis.contradictions.length}
          </Badge>
          <Badge variant="default" data-testid="count-ambiguities">
            Ambiguities: {analysis.ambiguities.length}
          </Badge>
        </div>
      </div>

      {analysis.contradictions.length > 0 ? (
        <section className="space-y-2.5" aria-labelledby="heading-contradictions">
          <h3
            id="heading-contradictions"
            className="font-serif text-lg font-semibold text-missing"
          >
            Contradictions ({analysis.contradictions.length})
          </h3>
          <ContradictionList
            contradictions={analysis.contradictions}
            onSelectEvidence={onSelectEvidence}
          />
        </section>
      ) : null}

      <section className="space-y-2.5" aria-labelledby="heading-confirmed">
        <h3
          id="heading-confirmed"
          className="flex items-center gap-2 font-serif text-lg font-semibold text-confirmed"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Confirmed ({confirmed.length})
        </h3>
        {confirmed.length === 0 ? (
          <p className="rounded-[12px] border border-border bg-secondary/40 px-4 py-3 text-sm text-muted-foreground">
            No requirements had an unambiguous verbatim quote yet. Review Unclear
            items and verify any confirmed decisions.
          </p>
        ) : (
          <div className="space-y-2.5">
            {confirmed.map((item) => (
              <RequirementCard
                key={item.id}
                item={item}
                onSelectEvidence={onSelectEvidence}
                onToggleVerify={onToggleVerify}
              />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-2.5" aria-labelledby="heading-unclear">
        <h3
          id="heading-unclear"
          className="flex items-center gap-2 font-serif text-lg font-semibold text-unclear"
        >
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          Unclear ({unclear.length})
        </h3>
        {unclear.length === 0 ? (
          <p className="rounded-[12px] border border-border bg-secondary/40 px-4 py-3 text-sm text-muted-foreground">
            No unclear requirement items.
          </p>
        ) : (
          <div className="space-y-2.5">
            {unclear.map((item) => (
              <RequirementCard
                key={item.id}
                item={item}
                onSelectEvidence={onSelectEvidence}
                onToggleVerify={onToggleVerify}
              />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-2.5" aria-labelledby="heading-missing">
        <h3
          id="heading-missing"
          className="flex items-center gap-2 font-serif text-lg font-semibold text-missing"
        >
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
          Missing ({missing.length})
        </h3>
        {missing.length > 0 ? (
          <div className="space-y-2.5">
            {missing.map((item) => (
              <RequirementCard
                key={item.id}
                item={item}
                onSelectEvidence={onSelectEvidence}
                onToggleVerify={onToggleVerify}
              />
            ))}
          </div>
        ) : null}
        <MissingInfoPanel missingItems={analysis.missingItems} />
      </section>

      <section className="space-y-2.5" aria-labelledby="heading-ambiguities">
        <h3
          id="heading-ambiguities"
          className="font-serif text-lg font-semibold text-primary"
        >
          Ambiguity Warnings ({analysis.ambiguities.length})
        </h3>
        <AmbiguityPanel
          ambiguities={analysis.ambiguities}
          onSelectEvidence={onSelectEvidence}
        />
      </section>

      {analysis.contradictions.length === 0 ? (
        <section className="space-y-2.5" aria-labelledby="heading-contradictions-empty">
          <h3
            id="heading-contradictions-empty"
            className="font-serif text-lg font-semibold text-primary"
          >
            Contradictions (0)
          </h3>
          <ContradictionList
            contradictions={analysis.contradictions}
            onSelectEvidence={onSelectEvidence}
          />
        </section>
      ) : null}
    </div>
  );
}
