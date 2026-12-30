"use client";

import * as React from "react";
import type { MatchRange } from "@/lib/validation/schemas";

export interface HighlightSelection {
  label: string;
  ranges: MatchRange[];
  multipleMatches?: boolean;
}

interface HighlightedRequestProps {
  sourceText: string;
  selection: HighlightSelection | null;
}

interface TextSegment {
  text: string;
  highlighted: boolean;
  isFirstHighlight: boolean;
}

function splitTextByRanges(
  sourceText: string,
  ranges: MatchRange[]
): TextSegment[] {
  if (!ranges.length) {
    return [{ text: sourceText, highlighted: false, isFirstHighlight: false }];
  }

  const sorted = [...ranges]
    .filter((r) => r.start >= 0 && r.end > r.start && r.end <= sourceText.length)
    .sort((a, b) => a.start - b.start);

  if (!sorted.length) {
    return [{ text: sourceText, highlighted: false, isFirstHighlight: false }];
  }

  const merged: MatchRange[] = [];
  for (const r of sorted) {
    const prev = merged[merged.length - 1];
    if (prev && r.start <= prev.end) {
      prev.end = Math.max(prev.end, r.end);
    } else {
      merged.push({ ...r });
    }
  }

  const segments: TextSegment[] = [];
  let cursor = 0;

  merged.forEach((range, idx) => {
    if (range.start > cursor) {
      segments.push({
        text: sourceText.slice(cursor, range.start),
        highlighted: false,
        isFirstHighlight: false,
      });
    }
    segments.push({
      text: sourceText.slice(range.start, range.end),
      highlighted: true,
      isFirstHighlight: idx === 0,
    });
    cursor = range.end;
  });

  if (cursor < sourceText.length) {
    segments.push({
      text: sourceText.slice(cursor),
      highlighted: false,
      isFirstHighlight: false,
    });
  }

  return segments;
}

export function HighlightedRequest({
  sourceText,
  selection,
}: HighlightedRequestProps) {
  const firstMarkRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (
      selection &&
      firstMarkRef.current &&
      typeof firstMarkRef.current.scrollIntoView === "function"
    ) {
      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      firstMarkRef.current.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "center",
      });
    }
  }, [selection]);

  const segments = React.useMemo(
    () => splitTextByRanges(sourceText, selection?.ranges ?? []),
    [sourceText, selection]
  );

  return (
    <div className="space-y-2">
      {selection ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/20 bg-accent/60 px-3 py-2 text-xs text-foreground"
          role="status"
          aria-live="polite"
        >
          <span>
            Highlighting evidence for <strong>{selection.label}</strong>
          </span>
          {selection.multipleMatches ? (
            <span className="font-medium text-unclear">
              Multiple occurrences ({selection.ranges.length}) highlighted
            </span>
          ) : null}
        </div>
      ) : null}

      <div
        className="rounded-[12px] border border-border bg-background p-3.5 sm:p-4 text-sm leading-relaxed text-foreground whitespace-pre-wrap break-words [overflow-wrap:anywhere]"
        data-testid="highlighted-request-text"
      >
        {segments.map((seg, i) =>
          seg.highlighted ? (
            <mark
              key={`${i}-${seg.text.length}`}
              ref={seg.isFirstHighlight ? firstMarkRef : undefined}
              className="rounded bg-accent px-1 py-0.5 font-medium text-foreground ring-1 ring-primary/40"
            >
              {seg.text}
            </mark>
          ) : (
            <React.Fragment key={`${i}-${seg.text.length}`}>
              {seg.text}
            </React.Fragment>
          )
        )}
      </div>
    </div>
  );
}
