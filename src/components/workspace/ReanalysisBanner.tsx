"use client";

import { GitCompareArrows } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { ReanalysisDiff } from "@/lib/analysis/reanalyze";

interface ReanalysisBannerProps {
  diff: ReanalysisDiff;
  onAccept: () => void;
  onReject: () => void;
}

export function ReanalysisBanner({
  diff,
  onAccept,
  onReject,
}: ReanalysisBannerProps) {
  return (
    <Card className="border-primary/30 bg-accent/50" role="region" aria-label="Reanalysis changes">
      <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
            <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
            Updated analysis ready — your manual edits will be kept
          </p>
          <p className="text-xs text-foreground">
            {diff.added.length} added, {diff.changed.length} changed,{" "}
            {diff.removed.length} removed requirements.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" onClick={onAccept}>
            Accept updates
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={onReject}>
            Keep previous
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
