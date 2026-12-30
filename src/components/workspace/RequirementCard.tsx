"use client";

import { AlertTriangle, Quote, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { HighlightSelection } from "@/components/workspace/HighlightedRequest";
import {
  ExcludedBadge,
  StatusBadge,
  VerifiedBadge,
} from "@/components/workspace/StatusBadge";
import type { EvidenceItem, RequirementItem } from "@/lib/validation/schemas";

interface RequirementCardProps {
  item: RequirementItem;
  onSelectEvidence: (selection: HighlightSelection) => void;
  onToggleVerify: (requirementId: string) => void;
}

const CATEGORY_LABELS: Record<RequirementItem["category"], string> = {
  objective: "Objective",
  page: "Page / Screen",
  deliverable: "Deliverable",
  feature: "Feature",
  functional: "Functional",
  non_functional: "Non-functional",
  budget: "Budget",
  deadline: "Deadline",
  responsibility: "Responsibility",
  content: "Content",
  technical: "Technical",
  acceptance_criteria: "Acceptance Criteria",
  exclusion: "Exclusion",
};

function toHighlightSelection(
  title: string,
  ev: EvidenceItem
): HighlightSelection {
  const ranges =
    ev.matchRanges && ev.matchRanges.length > 0
      ? ev.matchRanges
      : [{ start: ev.start, end: ev.end }];

  return {
    label: title,
    ranges,
    multipleMatches: Boolean(ev.multipleMatches || ranges.length > 1),
  };
}

export function RequirementCard({
  item,
  onSelectEvidence,
  onToggleVerify,
}: RequirementCardProps) {
  return (
    <Card className="bg-background">
      <CardContent className="p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <h4 className="font-serif text-base font-semibold text-foreground">
              {item.title}
            </h4>
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={item.status} />
              <Badge variant="default">{CATEGORY_LABELS[item.category]}</Badge>
              {item.polarity === "excluded" ? <ExcludedBadge /> : null}
              {item.needsReview ? (
                <Badge variant="unclear">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  Needs review
                </Badge>
              ) : null}
              {item.userVerified ? <VerifiedBadge /> : null}
            </div>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">{item.explanation}</p>

        {item.evidence.length > 0 ? (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">
              Source evidence (click to highlight):
            </p>
            <div className="flex flex-wrap gap-2">
              {item.evidence.map((ev, idx) => (
                <button
                  key={`${item.id}-ev-${idx}`}
                  type="button"
                  aria-label={`Highlight quote: ${ev.quote}`}
                  onClick={() =>
                    onSelectEvidence(toHighlightSelection(item.title, ev))
                  }
                  className="inline-flex max-w-full items-start gap-1.5 rounded-lg border border-primary/25 bg-accent/60 px-2.5 py-1.5 text-left text-xs font-medium text-foreground whitespace-normal break-words [overflow-wrap:anywhere] transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
                >
                  <Quote className="mt-0.5 h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
                  <span>&ldquo;{ev.quote}&rdquo;</span>
                  {ev.multipleMatches ? (
                    <span className="text-[11px] font-semibold text-unclear">
                      ({ev.matchRanges?.length ?? 2}x)
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={item.userVerified}
              onChange={() => onToggleVerify(item.id)}
              className="h-4 w-4 rounded border-border accent-primary cursor-pointer"
            />
            <ShieldCheck className="h-3.5 w-3.5 text-confirmed" aria-hidden="true" />
            <span>Verified by me</span>
          </label>
          <span className="text-xs text-muted-foreground">
            {item.status === "confirmed" || item.userVerified
              ? "Included in agreed brief"
              : "Held in Open Decisions"}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
