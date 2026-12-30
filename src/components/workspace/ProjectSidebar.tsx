"use client";

import * as React from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  MoreVertical,
  Pencil,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { AnalysisStatus, ProjectRecord } from "@/lib/validation/schemas";

interface ProjectSidebarProps {
  projects: ProjectRecord[];
  activeProjectId: string | null;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
  onSelectProject: (projectId: string) => void;
  onRenameProject: (projectId: string, nextName: string) => boolean;
  onDeleteProject: (projectId: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  importStatus?: { type: "success" | "error"; message: string } | null;
}

function ProjectStatusBadge({ status }: { status: AnalysisStatus }) {
  if (status === "analysed") {
    return (
      <Badge variant="confirmed" className="text-[11px] px-2 py-0">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        Analysed
      </Badge>
    );
  }
  if (status === "analysing") {
    return (
      <Badge variant="lavender" className="text-[11px] px-2 py-0">
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
        Analysing
      </Badge>
    );
  }
  if (status === "failed") {
    return (
      <Badge variant="missing" className="text-[11px] px-2 py-0">
        <AlertCircle className="h-3 w-3" aria-hidden="true" />
        Failed
      </Badge>
    );
  }
  return (
    <Badge variant="default" className="text-[11px] px-2 py-0">
      <FileText className="h-3 w-3" aria-hidden="true" />
      Draft
    </Badge>
  );
}

function formatUpdatedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function SidebarContent({
  projects,
  activeProjectId,
  onSelectProject,
  onRenameProject,
  onRequestDelete,
  onExportBackup,
  onImportBackup,
  importStatus,
}: {
  projects: ProjectRecord[];
  activeProjectId: string | null;
  onSelectProject: (projectId: string) => void;
  onRenameProject: (projectId: string, nextName: string) => boolean;
  onRequestDelete: (project: ProjectRecord) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  importStatus?: { type: "success" | "error"; message: string } | null;
}) {
  const [openMenuId, setOpenMenuId] = React.useState<string | null>(null);
  const [renamingId, setRenamingId] = React.useState<string | null>(null);
  const [renameDraft, setRenameDraft] = React.useState("");
  const [renameError, setRenameError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const menuContainerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!openMenuId) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setOpenMenuId(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenuId(null);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenuId]);

  const handleCommitRename = () => {
    if (!renamingId) return;
    const trimmed = renameDraft.trim();
    if (!trimmed) {
      setRenameError("Project name cannot be empty.");
      return;
    }
    const ok = onRenameProject(renamingId, trimmed);
    if (ok) {
      setRenamingId(null);
      setRenameError(null);
    }
  };

  return (
    <div
      ref={menuContainerRef}
      className="flex h-full flex-col gap-4 rounded-[12px] border border-border bg-secondary/40 p-4"
      data-testid="project-sidebar"
    >
      <div className="flex-1 space-y-2.5 overflow-y-auto">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Recent Projects ({projects.length})
          </h2>
        </div>

        {projects.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border bg-background/60 p-3 text-xs text-muted-foreground">
            No projects yet. Click <strong>+ New Brief</strong> to start.
          </p>
        ) : (
          <ul className="space-y-2" aria-label="Recent projects">
            {projects.map((proj) => {
              const isActive = proj.id === activeProjectId;
              const isRenaming = renamingId === proj.id;
              const isMenuOpen = openMenuId === proj.id;

              return (
                <li
                  key={proj.id}
                  data-testid={`sidebar-project-${proj.id}`}
                  className={`relative rounded-[10px] border p-2.5 transition-colors ${
                    isActive
                      ? "border-primary/50 bg-accent/60 shadow-xs"
                      : "border-border bg-background hover:bg-secondary/40"
                  }`}
                >
                  {isRenaming ? (
                    <div className="space-y-2">
                      <Input
                        aria-label="Rename project"
                        value={renameDraft}
                        onChange={(e) => {
                          setRenameDraft(e.target.value);
                          setRenameError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleCommitRename();
                          } else if (e.key === "Escape") {
                            setRenamingId(null);
                            setRenameError(null);
                          }
                        }}
                        autoFocus
                      />
                      {renameError ? (
                        <p role="alert" className="text-xs text-missing">
                          {renameError}
                        </p>
                      ) : null}
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleCommitRename}
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Save
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setRenamingId(null);
                            setRenameError(null);
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        aria-current={isActive ? "true" : undefined}
                        onClick={() => {
                          setOpenMenuId(null);
                          onSelectProject(proj.id);
                        }}
                        className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded cursor-pointer space-y-1.5"
                      >
                        <p className="truncate text-sm font-semibold text-foreground">
                          {proj.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ProjectStatusBadge status={proj.analysisStatus} />
                          <span className="text-[11px] text-muted-foreground">
                            {formatUpdatedDate(proj.updatedAt)}
                          </span>
                        </div>
                      </button>

                      <div className="relative shrink-0">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          aria-label={`Project actions for ${proj.name}`}
                          aria-haspopup="menu"
                          aria-expanded={isMenuOpen}
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuId((curr) =>
                              curr === proj.id ? null : proj.id
                            );
                          }}
                        >
                          <MoreVertical className="h-4 w-4" aria-hidden="true" />
                        </Button>

                        {isMenuOpen ? (
                          <div
                            role="menu"
                            aria-label={`Actions for ${proj.name}`}
                            className="absolute right-0 top-8 z-30 w-36 rounded-lg border border-border bg-background p-1 shadow-md"
                            onKeyDown={(e) => {
                              if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
                              e.preventDefault();
                              const items = Array.from(
                                e.currentTarget.querySelectorAll<HTMLButtonElement>(
                                  '[role="menuitem"]'
                                )
                              );
                              const idx = items.indexOf(
                                document.activeElement as HTMLButtonElement
                              );
                              const nextIdx =
                                e.key === "ArrowDown"
                                  ? (idx + 1) % items.length
                                  : (idx - 1 + items.length) % items.length;
                              items[nextIdx]?.focus();
                            }}
                          >
                            <button
                              type="button"
                              role="menuitem"
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-foreground hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none cursor-pointer"
                              onClick={() => {
                                setOpenMenuId(null);
                                setRenamingId(proj.id);
                                setRenameDraft(proj.name);
                                setRenameError(null);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              Rename
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-missing hover:bg-missing-bg focus-visible:bg-missing-bg focus-visible:outline-none cursor-pointer"
                              onClick={() => {
                                setOpenMenuId(null);
                                onRequestDelete(proj);
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Delete
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="border-t border-border pt-3 space-y-2">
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
        <div className="grid grid-cols-2 gap-2">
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
            disabled={projects.length === 0}
            onClick={onExportBackup}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export JSON
          </Button>
        </div>
        {importStatus ? (
          <div
            role={importStatus.type === "error" ? "alert" : "status"}
            className={`rounded-lg border px-2.5 py-1.5 text-xs ${
              importStatus.type === "error"
                ? "border-missing/35 bg-missing-bg text-missing"
                : "border-confirmed/35 bg-confirmed-bg text-confirmed"
            }`}
          >
            {importStatus.message}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function ProjectSidebar({
  projects,
  activeProjectId,
  mobileOpen,
  onMobileOpenChange,
  onSelectProject,
  onRenameProject,
  onDeleteProject,
  onExportBackup,
  onImportBackup,
  importStatus,
}: ProjectSidebarProps) {
  const [confirmDelete, setConfirmDelete] = React.useState<ProjectRecord | null>(
    null
  );

  return (
    <>
      <aside aria-label="Projects sidebar" className="hidden lg:block lg:sticky lg:top-6">
        <SidebarContent
          projects={projects}
          activeProjectId={activeProjectId}
          onSelectProject={onSelectProject}
          onRenameProject={onRenameProject}
          onRequestDelete={setConfirmDelete}
          onExportBackup={onExportBackup}
          onImportBackup={onImportBackup}
          importStatus={importStatus}
        />
      </aside>

      <Dialog open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <DialogContent className="left-0 top-0 h-full max-h-none w-[min(20rem,calc(100vw-2rem))] max-w-xs translate-x-0 translate-y-0 rounded-none rounded-r-[12px] p-3.5 sm:p-4">
          <DialogTitle className="sr-only">Projects</DialogTitle>
          <DialogDescription className="sr-only">
            Switch, rename, or delete projects.
          </DialogDescription>
          <div className="h-full pt-6">
            <SidebarContent
              projects={projects}
              activeProjectId={activeProjectId}
              onSelectProject={(id) => {
                onMobileOpenChange(false);
                onSelectProject(id);
              }}
              onRenameProject={onRenameProject}
              onRequestDelete={setConfirmDelete}
              onExportBackup={onExportBackup}
              onImportBackup={onImportBackup}
              importStatus={importStatus}
            />
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(confirmDelete)}
        onOpenChange={(open) => {
          if (!open) setConfirmDelete(null);
        }}
      >
        <DialogContent>
          <DialogTitle>Delete &ldquo;{confirmDelete?.name}&rdquo;?</DialogTitle>
          <DialogDescription>
            This removes &ldquo;{confirmDelete?.name}&rdquo; and all of its
            saved request text, analysis, brief, checklist, and questions from
            your browser. This action cannot be undone.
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
    </>
  );
}
