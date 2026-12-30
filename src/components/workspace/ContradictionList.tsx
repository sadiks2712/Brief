"use client";

import { GitCompareArrows, Quote } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { HighlightSelection } from "@/components/workspace/HighlightedRequest";
import { PriorityBadge } from "@/components/workspace/StatusBadge";
import type { ContradictionItem } from "@/lib/validation/schemas";

interface ContradictionListProps {
  contradictions: ContradictionItem[];
  onSelectEvidence: (selection: HighlightSelection) => void;
}

export function ContradictionList({
  contradictions,
  onSelectEvidence,
}: ContradictionListProps) {
  if (contradictions.length === 0) {
    return (
      <p className="rounded-[12px] border border-border bg-secondary/40 px-4 py-3 text-sm text-muted-foreground">
        No contradictions detected between statements in the client request.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {contradictions.map((item) => (
        <Card key={item.id} className="border-missing/30 bg-missing-bg/35">
          <CardContent className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitCompareArrows
                  className="h-4 w-4 text-missing"
                  aria-hidden="true"
                />
                <h4 className="font-serif text-base font-semibold text-foreground">
                  {item.topic}
                </h4>
              </div>
              <PriorityBadge priority={item.priority} />
            </div>

            <p className="text-sm text-foreground">{item.description}</p>

            <div className="grid gap-2 sm:grid-cols-2">
              {item.evidence.map((ev, idx) => (
                <button
                  key={`${item.id}-q-${idx}`}
                  type="button"
                  onClick={() =>
                    onSelectEvidence({
                      label: `Contradiction: ${item.topic}`,
                      ranges:
                        ev.matchRanges && ev.matchRanges.length > 0
                          ? ev.matchRanges
                          : [{ start: ev.start, end: ev.end }],
                      multipleMatches: ev.multipleMatches,
                    })
                  }
                  className="flex max-w-full items-start gap-2 rounded-lg border border-border bg-background p-2.5 text-left text-xs text-foreground whitespace-normal break-words [overflow-wrap:anywhere] transition-colors hover:bg-accent/50 cursor-pointer"
                >
                  <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span>&ldquo;{ev.quote}&rdquo;</span>
                </button>
              ))}
            </div>

            <p className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground">
              <strong>Ask the client:</strong> {item.question}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
