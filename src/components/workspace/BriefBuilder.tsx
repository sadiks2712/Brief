"use client";

import * as React from "react";
import {
  Check,
  Copy,
  Download,
  FileJson,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  UserPen,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createClientId } from "@/lib/ids";
import type {
  BriefEntry,
  BriefSectionKey,
  ProjectBrief,
} from "@/lib/validation/schemas";

interface BriefBuilderProps {
  brief: ProjectBrief;
  onChangeBrief: (next: ProjectBrief) => void;
  onRebuildFromAnalysis: () => void;
  onExportMarkdown: () => void;
  onExportPdf: () => void;
  onExportJson: () => void;
  onCopyFullBrief: () => Promise<boolean>;
}

const SECTION_META: Array<{
  key: BriefSectionKey;
  label: string;
  description: string;
}> = [
    {
      key: "objectives",
      label: "Objectives",
      description: "Confirmed goals and business outcomes.",
    },
    {
      key: "deliverables",
      label: "Deliverables",
      description: "Concrete pages, apps, or artifacts to hand over.",
    },
    {
      key: "features",
      label: "Features & Functional Scope",
      description: "Confirmed user and system capabilities.",
    },
    {
      key: "constraints",
      label: "Technical & Scope Constraints",
      description: "Non-functional, platform, or technical requirements.",
    },
    {
      key: "responsibilities",
      label: "Responsibilities",
      description: "What the client supplies vs. what the delivery team handles.",
    },
    {
      key: "timeline",
      label: "Timeline",
      description: "Confirmed launch dates or milestones.",
    },
    {
      key: "budget",
      label: "Budget",
      description: "Confirmed budget figures or ranges.",
    },
    {
      key: "acceptanceCriteria",
      label: "Acceptance Criteria",
      description: "How finished work will be reviewed and signed off.",
    },
    {
      key: "exclusions",
      label: "Exclusions (Out of Scope)",
      description: "Items explicitly excluded by the client.",
    },
    {
      key: "openDecisions",
      label: "Open Decisions",
      description: "Unclear items, contradictions, and missing details to confirm.",
    },
  ];

function EntrySourceBadge({ source }: { source: BriefEntry["source"] }) {
  if (source === "confirmed_quote") {
    return <Badge variant="confirmed">Client quote</Badge>;
  }
  if (source === "user_verified") {
    return <Badge variant="confirmed">Verified by you</Badge>;
  }
  if (source === "user_added") {
    return (
      <Badge variant="lavender">
        <UserPen className="h-3 w-3" aria-hidden="true" />
        User-added
      </Badge>
    );
  }
  if (source === "ai_suggestion") {
    return <Badge variant="default">AI suggestion</Badge>;
  }
  return <Badge variant="unclear">To be confirmed</Badge>;
}

export function BriefBuilder({
  brief,
  onChangeBrief,
  onRebuildFromAnalysis,
  onExportMarkdown,
  onExportPdf,
  onExportJson,
  onCopyFullBrief,
}: BriefBuilderProps) {
  const [copiedBrief, setCopiedBrief] = React.useState(false);
  const [draftInputs, setDraftInputs] = React.useState<
    Partial<Record<BriefSectionKey, string>>
  >({});
  const [editingEntry, setEditingEntry] = React.useState<{
    section: BriefSectionKey;
    id: string;
    text: string;
  } | null>(null);

  const handleAddEntry = (section: BriefSectionKey) => {
    const text = (draftInputs[section] ?? "").trim();
    if (!text) return;

    const existingWithoutTbc = brief[section].filter((e) => e.source !== "tbc");
    const nextEntry: BriefEntry = {
      id: createClientId(`user-${section}`),
      text,
      source: "user_added",
      quotes: [],
    };

    onChangeBrief({
      ...brief,
      [section]: [...existingWithoutTbc, nextEntry],
    });
    setDraftInputs((prev) => ({ ...prev, [section]: "" }));
  };

  const handleRemoveEntry = (section: BriefSectionKey, entryId: string) => {
    const remaining = brief[section].filter((e) => e.id !== entryId);
    const nextEntries: BriefEntry[] =
      remaining.length > 0
        ? remaining
        : [
          {
            id: `tbc-${section}`,
            text: "To be confirmed",
            source: "tbc",
            quotes: [],
          },
        ];

    onChangeBrief({
      ...brief,
      [section]: nextEntries,
    });
  };

  const handleSaveEdit = () => {
    if (!editingEntry) return;
    const trimmed = editingEntry.text.trim();
    if (!trimmed) return;

    const { section, id } = editingEntry;
    onChangeBrief({
      ...brief,
      [section]: brief[section].map((entry) =>
        entry.id === id
          ? { ...entry, text: trimmed, source: "user_added", quotes: [] }
          : entry
      ),
    });
    setEditingEntry(null);
  };

  return (
    <div className="space-y-5" data-testid="brief-builder">
      <Card className="bg-secondary/40">
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Editable Project Brief</CardTitle>
              <CardDescription>
                Only confirmed or user-verified requirements appear as agreed
                scope. Anything typed by you is tagged as User-added.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onRebuildFromAnalysis}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Sync verified items
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={async () => {
                  const ok = await onCopyFullBrief();
                  if (ok) {
                    setCopiedBrief(true);
                    window.setTimeout(() => setCopiedBrief(false), 2000);
                  }
                }}
              >
                {copiedBrief ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-confirmed" aria-hidden="true" />
                    Copied brief
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy full brief
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onExportPdf}
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Export PDF
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onExportJson}
              >
                <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
                Export JSON
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={onExportMarkdown}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export Markdown
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="brief-title-input"
                className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Project Title
              </label>
              {brief.titleSource === "user_added" ? (
                <Badge variant="lavender">User-added</Badge>
              ) : null}
            </div>
            <Input
              id="brief-title-input"
              value={brief.title}
              onChange={(e) =>
                onChangeBrief({
                  ...brief,
                  title: e.target.value,
                  titleSource: "user_added",
                })
              }
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="brief-overview-input"
                className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Project Overview
              </label>
              {brief.overviewSource === "user_added" ? (
                <Badge variant="lavender">User-added</Badge>
              ) : null}
            </div>
            <Textarea
              id="brief-overview-input"
              rows={3}
              className="min-h-[84px]"
              value={brief.overview}
              onChange={(e) =>
                onChangeBrief({
                  ...brief,
                  overview: e.target.value,
                  overviewSource: "user_added",
                })
              }
            />
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {SECTION_META.map((sec) => {
          const entries = brief[sec.key];
          return (
            <Card key={sec.key} className="bg-background">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-base">{sec.label}</CardTitle>
                <CardDescription className="text-xs">
                  {sec.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-2 space-y-3">
                <ul className="space-y-2">
                  {entries.map((entry) => {
                    const isEditing =
                      editingEntry?.section === sec.key &&
                      editingEntry.id === entry.id;

                    return (
                      <li
                        key={entry.id}
                        className="rounded-lg border border-border bg-secondary/25 p-3 space-y-2"
                      >
                        {isEditing ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <Input
                              aria-label={`Edit ${sec.label} item`}
                              value={editingEntry.text}
                              onChange={(e) =>
                                setEditingEntry({
                                  ...editingEntry,
                                  text: e.target.value,
                                })
                              }
                              className="min-w-0 flex-1 basis-44"
                            />
                            <Button
                              type="button"
                              size="sm"
                              onClick={handleSaveEdit}
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Save
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() => setEditingEntry(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-medium text-foreground break-words [overflow-wrap:anywhere]">
                                  {entry.text}
                                </span>
                                <EntrySourceBadge source={entry.source} />
                              </div>
                              {entry.quotes.length > 0 ? (
                                <p className="text-xs text-muted-foreground break-words [overflow-wrap:anywhere]">
                                  Quote:{" "}
                                  {entry.quotes.map((q) => `"${q}"`).join("; ")}
                                </p>
                              ) : null}
                            </div>
                            {entry.source !== "tbc" ? (
                              <div className="flex shrink-0 items-center gap-1">
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  aria-label={`Edit ${entry.text}`}
                                  onClick={() =>
                                    setEditingEntry({
                                      section: sec.key,
                                      id: entry.id,
                                      text: entry.text,
                                    })
                                  }
                                >
                                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                </Button>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  aria-label={`Remove ${entry.text}`}
                                  onClick={() =>
                                    handleRemoveEntry(sec.key, entry.id)
                                  }
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-missing" aria-hidden="true" />
                                </Button>
                              </div>
                            ) : null}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <Input
                    aria-label={`Add user-added item to ${sec.label}`}
                    placeholder={`Add ${sec.label.toLowerCase()} note (marked User-added)...`}
                    value={draftInputs[sec.key] ?? ""}
                    onChange={(e) =>
                      setDraftInputs((prev) => ({
                        ...prev,
                        [sec.key]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddEntry(sec.key);
                      }
                    }}
                    className="min-w-0 flex-1 basis-48"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => handleAddEntry(sec.key)}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {brief.suggestions.length > 0 ? (
        <Card className="border-dashed bg-secondary/30">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-base">
              Optional Follow-up Suggestions (Not Confirmed Scope)
            </CardTitle>
            <CardDescription className="text-xs">
              AI suggestions are kept separate from client-confirmed scope.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-2">
            <ul className="list-disc pl-5 space-y-1 text-xs text-muted-foreground">
              {brief.suggestions.map((suggestion, idx) => (
                <li key={idx}>{suggestion}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
