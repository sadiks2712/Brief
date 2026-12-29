"use client";

import { AlertTriangle, RefreshCw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CrossTabConflictBannerProps {
  message: string;
  onReloadLatest: () => void;
  onOverwriteWithCurrent: () => void;
}

export function CrossTabConflictBanner({
  message,
  onReloadLatest,
  onOverwriteWithCurrent,
}: CrossTabConflictBannerProps) {
  return (
    <div
      role="alert"
      data-testid="cross-tab-conflict-banner"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-missing/35 bg-missing-bg px-4 py-3 text-sm text-foreground"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-missing"
          aria-hidden="true"
        />
        <p>{message}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={onReloadLatest}
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Load latest from storage
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onOverwriteWithCurrent}
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          Keep this tab&apos;s changes
        </Button>
      </div>
    </div>
  );
}
