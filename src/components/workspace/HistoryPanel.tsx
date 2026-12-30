"use client";

import * as React from "react";
import {
  BookmarkPlus,
  Check,
  Download,
  FolderOpen,
  Pencil,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { ProjectRecord } from "@/lib/validation/schemas";

interface HistoryPanelProps {
  history: ProjectRecord[];
  activeProjectId: string;
  canSaveCurrent: boolean;
  onSaveCurrent: () => void;
  onReopenProject: (record: ProjectRecord) => void;
  onRenameProject: (projectId: string, nextName: string) => void;
  onDeleteProject: (projectId: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  importStatus?: { type: "success" | "error"; message: string } | null;
}

export function HistoryPanel({
  history,
  activeProjectId,
  canSaveCurrent,
  onSaveCurrent,
  onReopenProject,
  onRenameProject,
  onDeleteProject,
  onExportBackup,
  onImportBackup,
  importStatus,
}: HistoryPanelProps) {
  const [renamingId, setRenamingId] = React.useState<string | null>(null);
  const [renameDraft, setRenameDraft] = React.useState("");
  const [confirmDelete, setConfirmDelete] = React.useState<ProjectRecord | null>(
    null
  );
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleCommitRename = () => {
    if (!renamingId) return;
    const trimmed = renameDraft.trim();
    if (!trimmed) return;
    onRenameProject(renamingId, trimmed);
    setRenamingId(null);
  };

  return (
    <Card className="bg-secondary/40" data-testid="history-panel">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">
              Project History ({history.length})
            </CardTitle>
            <CardDescription className="text-xs">
              Saved locally in your browser. Reopen, rename, or delete saved
              briefs.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="Import JSON backup file"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportBackup(file);
                }
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Import JSON
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!canSaveCurrent && history.length === 0}
              onClick={onExportBackup}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export JSON backup
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={onSaveCurrent}
              disabled={!canSaveCurrent}
            >
              <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Save current to history
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0 space-y-3">
        {importStatus ? (
          <div
            role={importStatus.type === "error" ? "alert" : "status"}
            className={`rounded-lg border px-3 py-2 text-xs ${
              importStatus.type === "error"
                ? "border-missing/35 bg-missing-bg text-missing"
                : "border-confirmed/35 bg-confirmed-bg text-confirmed"
            }`}
          >
            {importStatus.message}
          </div>
        ) : null}
        {history.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No saved projects yet. Analyze or draft a brief, then click{" "}
            <strong>Save current to history</strong>.
          </p>
        ) : (
          <ul className="space-y-2">
            {history.map((proj) => {
              const isRenaming = renamingId === proj.id;
              const isActive = proj.id === activeProjectId;
              return (
                <li
                  key={proj.id}
                  className={`rounded-lg border p-3 ${
                    isActive
                      ? "border-primary/40 bg-accent/40"
                      : "border-border bg-background"
                  }`}
                >
                  {isRenaming ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        aria-label="Rename saved project"
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        className="min-w-0 flex-1 basis-40"
                      />
                      <Button type="button" size="sm" onClick={handleCommitRename}>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Save
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => setRenamingId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {proj.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Updated {new Date(proj.updatedAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => onReopenProject(proj)}
                        >
                          <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          Reopen
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Rename ${proj.name}`}
                          onClick={() => {
                            setRenamingId(proj.id);
                            setRenameDraft(proj.name);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete ${proj.name}`}
                          onClick={() => setConfirmDelete(proj)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-missing" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>

      <Dialog
        open={Boolean(confirmDelete)}
        onOpenChange={(open) => {
          if (!open) setConfirmDelete(null);
        }}
      >
        <DialogContent>
          <DialogTitle>Delete saved project?</DialogTitle>
          <DialogDescription>
            This removes &ldquo;{confirmDelete?.name}&rdquo; from your browser
            history. This action cannot be undone.
          </DialogDescription>
          <div className="mt-5 flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setConfirmDelete(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (confirmDelete) {
                  onDeleteProject(confirmDelete.id);
                  setConfirmDelete(null);
                }
              }}
            >
              Confirm delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
