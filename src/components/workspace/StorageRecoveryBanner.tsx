"use client";

import { AlertTriangle, Download, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface StorageRecoveryBannerProps {
  message: string;
  rawValue?: string;
  onRetrySave?: () => void;
  onDiscardCorrupt?: () => void;
}

export function StorageRecoveryBanner({
  message,
  rawValue,
  onRetrySave,
  onDiscardCorrupt,
}: StorageRecoveryBannerProps) {
  const handleDownloadRaw = () => {
    if (!rawValue) return;
    const blob = new Blob([rawValue], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "briefready-corrupt-storage-backup.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-unclear/35 bg-unclear-bg px-4 py-3 text-sm text-foreground"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-unclear" aria-hidden="true" />
        <p>{message}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {onRetrySave ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={onRetrySave}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry save
          </Button>
        ) : null}
        {rawValue ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={handleDownloadRaw}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download raw backup
          </Button>
        ) : null}
        {onDiscardCorrupt ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onDiscardCorrupt}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear &amp; start fresh
          </Button>
        ) : null}
      </div>
    </div>
  );
}
