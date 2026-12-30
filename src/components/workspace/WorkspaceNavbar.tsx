"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  FileCheck2,
  FileCode2,
  FileJson,
  FileText,
  FolderOpen,
  Home,
  Loader2,
  Menu,
  Moon,
  Pencil,
  Plus,
  Printer,
  Share2,
  Sun,
  Trash2,
  Upload,
  X,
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
import { applyTheme, getStoredTheme, type ThemeMode } from "@/lib/theme";
import type { AnalysisStatus, ProjectRecord } from "@/lib/validation/schemas";

interface WorkspaceNavbarProps {
  currentRoute?: "workspace" | "new";
  projects?: ProjectRecord[];
  activeProject?: ProjectRecord | null;
  onSelectProject?: (projectId: string) => void;
  onNewProject?: () => void;
  onRenameProject?: (projectId: string, nextName: string) => boolean;
  onDeleteProject?: (projectId: string) => void;
  onCopyBrief?: () => Promise<boolean>;
  onCopyQuestions?: () => Promise<boolean>;
  onCopySummary?: () => Promise<boolean>;
  onDownloadPdf?: () => void;
  onCopyMarkdown?: () => Promise<boolean>;
  onDownloadMarkdown?: () => void;
  onCopyPlainText?: () => Promise<boolean>;
  onExportJson?: () => void;
  onImportJson?: (file: File) => void;
  onBeforeNavigate?: () => void;
}

type OpenDropdown = "project" | "share" | "export" | "mobile" | null;

function StatusMiniBadge({ status }: { status: AnalysisStatus }) {
  if (status === "analysed") {
    return (
      <Badge variant="confirmed" className="text-[10px] px-1.5 py-0">
        <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
        Analysed
      </Badge>
    );
  }
  if (status === "analysing") {
    return (
      <Badge variant="lavender" className="text-[10px] px-1.5 py-0">
        <Loader2 className="h-2.5 w-2.5 animate-spin" aria-hidden="true" />
        Analysing
      </Badge>
    );
  }
  if (status === "failed") {
    return (
      <Badge variant="missing" className="text-[10px] px-1.5 py-0">
        <AlertCircle className="h-2.5 w-2.5" aria-hidden="true" />
        Failed
      </Badge>
    );
  }
  return (
    <Badge variant="default" className="text-[10px] px-1.5 py-0">
      <FileText className="h-2.5 w-2.5" aria-hidden="true" />
      Draft
    </Badge>
  );
}

export function WorkspaceNavbar({
  currentRoute = "workspace",
  projects = [],
  activeProject = null,
  onSelectProject,
  onNewProject,
  onRenameProject,
  onDeleteProject,
  onCopyBrief,
  onCopyQuestions,
  onCopySummary,
  onDownloadPdf,
  onCopyMarkdown,
  onDownloadMarkdown,
  onCopyPlainText,
  onExportJson,
  onImportJson,
  onBeforeNavigate,
}: WorkspaceNavbarProps) {
  const [openDropdown, setOpenDropdown] = React.useState<OpenDropdown>(null);
  const [theme, setTheme] = React.useState<ThemeMode>("light");
  const [copiedFeedback, setCopiedFeedback] = React.useState<string | null>(
    null
  );
  const [renamingId, setRenamingId] = React.useState<string | null>(null);
  const [renameDraft, setRenameDraft] = React.useState("");
  const [renameError, setRenameError] = React.useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] =
    React.useState<ProjectRecord | null>(null);

  const navRef = React.useRef<HTMLElement | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setTheme(getStoredTheme());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  React.useEffect(() => {
    if (!openDropdown) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
        setRenamingId(null);
        setRenameError(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenDropdown(null);
        setRenamingId(null);
        setRenameError(null);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openDropdown]);

  const handleToggleTheme = () => {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    setTheme(next);
    applyTheme(next);
  };

  const handleCopyAction = async (
    label: string,
    fn?: () => Promise<boolean>
  ) => {
    if (!fn) return;
    const ok = await fn();
    if (ok) {
      setCopiedFeedback(label);
      window.setTimeout(() => setCopiedFeedback(null), 1800);
    }
    setOpenDropdown(null);
  };

  const handleCommitRename = () => {
    if (!renamingId || !onRenameProject) return;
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

  const hasActiveBrief = Boolean(activeProject?.brief);
  const hasActiveQuestions = Boolean(
    activeProject?.analysis && activeProject.analysis.questions.length > 0
  );
  const canExportAny = Boolean(activeProject || projects.length > 0);

  return (
    <>
      <header
        ref={navRef}
        data-testid="workspace-navbar"
        className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur print:hidden"
      >
        <div className="mx-auto flex h-16 sm:h-[70px] max-w-[1440px] items-center justify-between gap-1.5 px-2.5 sm:gap-4 sm:px-6">
          {/* LEFT SECTION: Logo, Brand Name, Project Selector */}
          <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3">
            <Link
              href="/"
              onClick={onBeforeNavigate}
              className="flex shrink-0 items-center gap-1.5 sm:gap-2 rounded-lg px-0.5 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-[#49345D] text-[#F5EFE3] shadow-xs">
                <FileCheck2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              </span>
              <span className="font-serif text-[15px] sm:text-lg font-semibold tracking-tight text-foreground">
                BriefReady
              </span>
            </Link>

            {/* Compact Current Project Selector Dropdown */}
            {currentRoute === "workspace" ? (
              <div className="relative min-w-0 flex-1 sm:flex-initial">
                <button
                  type="button"
                  data-testid="project-selector-trigger"
                  aria-haspopup="menu"
                  aria-expanded={openDropdown === "project"}
                  aria-label="Select active project"
                  onClick={() =>
                    setOpenDropdown((prev) =>
                      prev === "project" ? null : "project"
                    )
                  }
                  className="flex w-full max-w-[140px] min-[420px]:max-w-[180px] sm:w-auto sm:max-w-[240px] items-center gap-1 sm:gap-1.5 rounded-lg border border-border bg-secondary/70 px-2 py-1.5 sm:px-2.5 text-xs sm:text-sm font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
                >
                  <FolderOpen
                    className="h-3.5 w-3.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {activeProject?.name ??
                      (projects.length > 0
                        ? "Select project"
                        : "No projects")}
                  </span>
                  <ChevronDown
                    className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </button>

                {openDropdown === "project" ? (
                  <div
                    role="menu"
                    aria-label="Project selector"
                    data-testid="project-selector-menu"
                    className="nav-panel-animate fixed inset-x-3 top-[68px] z-50 max-h-[calc(100dvh-84px)] overflow-y-auto rounded-[12px] border border-border bg-background p-2 shadow-lg sm:absolute sm:inset-x-auto sm:left-0 sm:top-[calc(100%+8px)] sm:w-80 sm:max-h-none sm:overflow-visible"
                  >
                    <div className="flex items-center justify-between px-2 py-1.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Projects ({projects.length})
                      </span>
                      {onNewProject ? (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenDropdown(null);
                            onNewProject();
                          }}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-primary hover:bg-accent cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          New Brief
                        </button>
                      ) : null}
                    </div>

                    {projects.length === 0 ? (
                      <p className="px-2 py-3 text-xs text-muted-foreground">
                        No saved projects yet.
                      </p>
                    ) : (
                      <ul className="max-h-72 space-y-1 overflow-y-auto py-1">
                        {projects.map((proj) => {
                          const isActive = proj.id === activeProject?.id;
                          const isRenaming = renamingId === proj.id;

                          return (
                            <li
                              key={proj.id}
                              data-testid={`navbar-project-${proj.id}`}
                              className={`rounded-lg border p-2 transition-colors ${
                                isActive
                                  ? "border-primary/45 bg-accent/55"
                                  : "border-transparent hover:bg-secondary/60"
                              }`}
                            >
                              {isRenaming ? (
                                <div className="space-y-1.5">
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
                                    <p
                                      role="alert"
                                      className="text-xs text-missing"
                                    >
                                      {renameError}
                                    </p>
                                  ) : null}
                                  <div className="flex items-center gap-1.5">
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={handleCommitRename}
                                    >
                                      <Check
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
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
                                <div className="flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    role="menuitem"
                                    aria-current={isActive ? "true" : undefined}
                                    onClick={() => {
                                      setOpenDropdown(null);
                                      onSelectProject?.(proj.id);
                                    }}
                                    className="min-w-0 flex-1 text-left cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-primary"
                                  >
                                    <p className="truncate text-xs font-semibold text-foreground">
                                      {proj.name}
                                    </p>
                                    <div className="mt-1 flex items-center gap-1.5">
                                      <StatusMiniBadge
                                        status={proj.analysisStatus}
                                      />
                                      <span className="text-[10px] text-muted-foreground">
                                        {new Date(
                                          proj.updatedAt
                                        ).toLocaleDateString()}
                                      </span>
                                    </div>
                                  </button>
                                  <div className="flex shrink-0 items-center gap-0.5">
                                    {onRenameProject ? (
                                      <Button
                                        type="button"
                                        size="icon"
                                        variant="ghost"
                                        className="h-7 w-7"
                                        aria-label={`Rename ${proj.name}`}
                                        onClick={() => {
                                          setRenamingId(proj.id);
                                          setRenameDraft(proj.name);
                                          setRenameError(null);
                                        }}
                                      >
                                        <Pencil
                                          className="h-3.5 w-3.5"
                                          aria-hidden="true"
                                        />
                                      </Button>
                                    ) : null}
                                    {onDeleteProject ? (
                                      <Button
                                        type="button"
                                        size="icon"
                                        variant="ghost"
                                        className="h-7 w-7"
                                        aria-label={`Delete ${proj.name}`}
                                        onClick={() => {
                                          setOpenDropdown(null);
                                          setConfirmDelete(proj);
                                        }}
                                      >
                                        <Trash2
                                          className="h-3.5 w-3.5 text-missing"
                                          aria-hidden="true"
                                        />
                                      </Button>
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
                ) : null}
              </div>
            ) : (
              <Link
                href="/workspace"
                onClick={onBeforeNavigate}
                className="text-xs sm:text-sm font-medium text-muted-foreground hover:text-primary"
              >
                Back to Workspace
              </Link>
            )}
          </div>

          {/* Hidden file input for JSON import */}
          {onImportJson ? (
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="Import JSON backup file"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportJson(file);
                }
                e.target.value = "";
              }}
            />
          ) : null}

          {/* RIGHT SECTION: + New Brief, Share, Export dropdown, Theme toggle */}
          <nav
            aria-label="Workspace navigation"
            className="flex shrink-0 items-center gap-1 sm:gap-2"
          >
            {copiedFeedback ? (
              <span
                role="status"
                aria-live="polite"
                className="hidden md:inline-flex items-center gap-1 rounded-full bg-confirmed-bg px-2.5 py-1 text-xs font-medium text-confirmed"
              >
                <Check className="h-3 w-3" aria-hidden="true" />
                {copiedFeedback}
              </span>
            ) : null}

            {/* Home Button */}
            <Button
              asChild
              size="sm"
              variant="ghost"
              className="hidden sm:inline-flex"
            >
              <Link href="/" onClick={onBeforeNavigate}>
                <Home className="h-3.5 w-3.5" aria-hidden="true" />
                Home
              </Link>
            </Button>

            {/* 1. New Brief */}
            {onNewProject ? (
              <Button
                type="button"
                size="sm"
                aria-label="New Brief"
                onClick={() => {
                  setOpenDropdown(null);
                  onNewProject();
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">New Brief</span>
              </Button>
            ) : (
              <Button asChild size="sm">
                <Link
                  href="/new"
                  aria-label="New Brief"
                  onClick={() => {
                    onBeforeNavigate?.();
                    window.dispatchEvent(
                      new CustomEvent("briefready:new-project-request")
                    );
                  }}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">New Brief</span>
                </Link>
              </Button>
            )}

            {/* 2. Share Dropdown (Desktop & Tablet) */}
            {currentRoute === "workspace" ? (
              <div className="relative hidden md:block">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-haspopup="menu"
                  aria-expanded={openDropdown === "share"}
                  onClick={() =>
                    setOpenDropdown((prev) =>
                      prev === "share" ? null : "share"
                    )
                  }
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Share
                  <ChevronDown
                    className="h-3.5 w-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Button>

                {openDropdown === "share" ? (
                  <div
                    role="menu"
                    aria-label="Share options"
                    className="nav-panel-animate absolute right-0 top-[calc(100%+8px)] z-50 w-56 max-w-[calc(100vw-1.5rem)] rounded-[12px] border border-border bg-background p-1.5 shadow-lg"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      disabled={!hasActiveBrief}
                      onClick={() =>
                        handleCopyAction("Copied brief", onCopyBrief)
                      }
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary disabled:opacity-45 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy project brief
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      disabled={!hasActiveQuestions}
                      onClick={() =>
                        handleCopyAction("Copied questions", onCopyQuestions)
                      }
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary disabled:opacity-45 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy client questions
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      disabled={!hasActiveBrief}
                      onClick={() =>
                        handleCopyAction("Copied summary", onCopySummary)
                      }
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary disabled:opacity-45 cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy summary
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* 3. Export Dropdown */}
            {currentRoute === "workspace" ? (
              <div className="relative">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-label="Export"
                  aria-haspopup="menu"
                  aria-expanded={openDropdown === "export"}
                  onClick={() =>
                    setOpenDropdown((prev) =>
                      prev === "export" ? null : "export"
                    )
                  }
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Export</span>
                  <ChevronDown
                    className="h-3.5 w-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Button>

                {openDropdown === "export" ? (
                  <div
                    role="menu"
                    aria-label="Export options"
                    className="nav-panel-animate absolute right-0 top-[calc(100%+8px)] z-50 w-56 max-w-[calc(100vw-1.5rem)] rounded-[12px] border border-border bg-background p-1.5 shadow-lg"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      disabled={!hasActiveBrief}
                      onClick={() => {
                        setOpenDropdown(null);
                        onDownloadPdf?.();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary disabled:opacity-45 cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                      Download PDF
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      disabled={!hasActiveBrief}
                      onClick={() =>
                        handleCopyAction("Copied Markdown", onCopyMarkdown)
                      }
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary disabled:opacity-45 cursor-pointer"
                    >
                      <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy Markdown
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      disabled={!hasActiveBrief}
                      onClick={() => {
                        setOpenDropdown(null);
                        onDownloadMarkdown?.();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary disabled:opacity-45 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Download Markdown (.md)
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      disabled={!hasActiveBrief}
                      onClick={() =>
                        handleCopyAction("Copied plain text", onCopyPlainText)
                      }
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary disabled:opacity-45 cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy plain text
                    </button>
                    <div className="my-1 border-t border-border" />
                    <button
                      type="button"
                      role="menuitem"
                      disabled={!canExportAny}
                      onClick={() => {
                        setOpenDropdown(null);
                        onExportJson?.();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary disabled:opacity-45 cursor-pointer"
                    >
                      <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
                      Export JSON
                    </button>
                    {onImportJson ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpenDropdown(null);
                          fileInputRef.current?.click();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary cursor-pointer"
                      >
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        Import JSON backup
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* 4. Theme Toggle */}
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="hidden sm:inline-flex h-8 w-8"
              data-testid="theme-toggle"
              aria-label={
                theme === "dark"
                  ? "Switch to light theme"
                  : "Switch to dark theme"
              }
              onClick={handleToggleTheme}
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>

            {/* Mobile Secondary Actions Menu (< md) */}
            <div className="relative md:hidden">
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="h-8 w-8"
                aria-label={
                  openDropdown === "mobile"
                    ? "Close workspace actions"
                    : "More workspace actions"
                }
                aria-haspopup="menu"
                aria-expanded={openDropdown === "mobile"}
                onClick={() =>
                  setOpenDropdown((prev) =>
                    prev === "mobile" ? null : "mobile"
                  )
                }
              >
                {openDropdown === "mobile" ? (
                  <X className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Menu className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>

              {openDropdown === "mobile" ? (
                <div
                  role="menu"
                  aria-label="More actions"
                  className="nav-panel-animate absolute right-0 top-[calc(100%+8px)] z-50 w-56 max-w-[calc(100vw-1.5rem)] rounded-[12px] border border-border bg-background p-1.5 shadow-lg"
                >
                  <Link
                    href="/"
                    role="menuitem"
                    onClick={() => {
                      setOpenDropdown(null);
                      onBeforeNavigate?.();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary"
                  >
                    <Home className="h-3.5 w-3.5" aria-hidden="true" />
                    Home
                  </Link>
                  <div className="my-1 border-t border-border" />
                  {currentRoute === "workspace" ? (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={!hasActiveBrief}
                        onClick={() =>
                          handleCopyAction("Copied brief", onCopyBrief)
                        }
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary disabled:opacity-45 cursor-pointer"
                      >
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy project brief
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={!hasActiveQuestions}
                        onClick={() =>
                          handleCopyAction("Copied questions", onCopyQuestions)
                        }
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary disabled:opacity-45 cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy client questions
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={!hasActiveBrief}
                        onClick={() =>
                          handleCopyAction("Copied summary", onCopySummary)
                        }
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary disabled:opacity-45 cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy summary
                      </button>
                      <div className="my-1 border-t border-border" />
                    </>
                  ) : null}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      handleToggleTheme();
                      setOpenDropdown(null);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-secondary cursor-pointer"
                  >
                    {theme === "dark" ? (
                      <>
                        <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                        Switch to light theme
                      </>
                    ) : (
                      <>
                        <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                        Switch to dark theme
                      </>
                    )}
                  </button>
                </div>
              ) : null}
            </div>
          </nav>
        </div>
      </header>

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
                  onDeleteProject?.(confirmDelete.id);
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
