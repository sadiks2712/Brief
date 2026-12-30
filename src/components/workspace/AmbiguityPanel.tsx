"use client";

import { AlertTriangle, Quote } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { HighlightSelection } from "@/components/workspace/HighlightedRequest";
import { PriorityBadge } from "@/components/workspace/StatusBadge";
import type { AmbiguityWarning } from "@/lib/validation/schemas";

interface AmbiguityPanelProps {
  ambiguities: AmbiguityWarning[];
  onSelectEvidence: (selection: HighlightSelection) => void;
}

const AMBIGUITY_TYPE_LABELS: Record<AmbiguityWarning["type"], string> = {
  vague_quality: "Vague Quality",
  vague_timeline: "Vague Timeline",
  vague_scope: "Vague Scope",
  unbounded_feature: "Unbounded Feature",
  undefined_metric: "Undefined Metric",
  open_responsibility: "Open Responsibility",
  other: "Ambiguity",
};

export function AmbiguityPanel({
  ambiguities,
  onSelectEvidence,
}: AmbiguityPanelProps) {
  if (ambiguities.length === 0) {
    return (
      <p className="rounded-[12px] border border-border bg-secondary/40 px-4 py-3 text-sm text-muted-foreground">
        No ambiguous wording flagged.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {ambiguities.map((amb) => (
        <Card key={amb.id} className="bg-background">
          <CardContent className="p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <AlertTriangle
                  className="h-4 w-4 text-unclear"
                  aria-hidden="true"
                />
                {amb.evidence.length > 0 ? (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectEvidence({
                        label: `Ambiguity: "${amb.phrase}"`,
                        ranges:
                          amb.evidence[0].matchRanges ?? [
                            {
                              start: amb.evidence[0].start,
                              end: amb.evidence[0].end,
                            },
                          ],
                        multipleMatches: amb.evidence[0].multipleMatches,
                      })
                    }
                    className="inline-flex max-w-full items-start gap-1 rounded bg-accent px-2 py-0.5 text-left text-sm font-semibold text-primary whitespace-normal break-words [overflow-wrap:anywhere] hover:bg-accent/80 cursor-pointer"
                  >
                    <Quote className="mt-1 h-3 w-3 shrink-0" aria-hidden="true" />
                    &ldquo;{amb.phrase}&rdquo;
                  </button>
                ) : (
                  <span className="font-semibold text-sm text-foreground">
                    &ldquo;{amb.phrase}&rdquo;
                  </span>
                )}
                <Badge variant="default">{AMBIGUITY_TYPE_LABELS[amb.type]}</Badge>
              </div>
              <PriorityBadge priority={amb.priority} />
            </div>

            <p className="text-sm text-muted-foreground">{amb.reason}</p>
            <p className="rounded-lg border border-border bg-secondary/50 px-3 py-2 text-xs text-foreground">
              <strong>Clarifying question:</strong> {amb.question}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
