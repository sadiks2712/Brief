"use client";

import * as React from "react";
import { Check, Pencil, Plus, Quote, RefreshCw, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createClientId } from "@/lib/ids";
import {
  REQUIREMENT_CATEGORIES,
  type ChecklistItem,
  type RequirementCategory,
} from "@/lib/validation/schemas";

interface ChecklistPanelProps {
  checklist: ChecklistItem[];
  onChangeChecklist: (next: ChecklistItem[]) => void;
  onSyncFromScope: () => void;
}

const CATEGORY_LABELS: Record<RequirementCategory, string> = {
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

export function ChecklistPanel({
  checklist,
  onChangeChecklist,
  onSyncFromScope,
}: ChecklistPanelProps) {
  const [newTitle, setNewTitle] = React.useState("");
  const [newCategory, setNewCategory] =
    React.useState<RequirementCategory>("deliverable");
  const [newQuote, setNewQuote] = React.useState("");
  const [editing, setEditing] = React.useState<{
    id: string;
    title: string;
    category: RequirementCategory;
  } | null>(null);

  const totalCount = checklist.length;
  const completedCount = checklist.filter((i) => i.completed).length;
  const percent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const handleAdd = () => {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    const item: ChecklistItem = {
      id: createClientId("chk-user"),
      title: trimmed,
      category: newCategory,
      completed: false,
      sourceQuote: newQuote.trim() || undefined,
      userAdded: true,
    };
    onChangeChecklist([...checklist, item]);
    setNewTitle("");
    setNewQuote("");
  };

  const handleToggle = (id: string) => {
    onChangeChecklist(
      checklist.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    );
  };

  const handleRemove = (id: string) => {
    onChangeChecklist(checklist.filter((item) => item.id !== id));
  };

  const handleSaveEdit = () => {
    if (!editing) return;
    const trimmed = editing.title.trim();
    if (!trimmed) return;
    onChangeChecklist(
      checklist.map((item) =>
        item.id === editing.id
          ? { ...item, title: trimmed, category: editing.category }
          : item
      )
    );
    setEditing(null);
  };

  return (
    <div className="space-y-4" data-testid="checklist-panel">
      <Card className="bg-secondary/40">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Deliverables Checklist</CardTitle>
              <CardDescription>
                Track confirmed deliverables and add project execution items.
              </CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={onSyncFromScope}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Sync confirmed scope
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-foreground">
              <span>
                Progress: {completedCount} of {totalCount} completed
              </span>
              <span>{percent}%</span>
            </div>
            <div
              role="progressbar"
              aria-label="Deliverables completion progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="h-2.5 w-full overflow-hidden rounded-full bg-border"
            >
              <div
                className="h-full rounded-full bg-confirmed transition-all"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
            <Input
              aria-label="New deliverable item title"
              placeholder="Add deliverable or task..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              className="min-w-0"
            />
            <select
              aria-label="New deliverable category"
              value={newCategory}
              onChange={(e) =>
                setNewCategory(e.target.value as RequirementCategory)
              }
              className="h-10 w-full sm:w-auto rounded-lg border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-primary"
            >
              {REQUIREMENT_CATEGORIES.filter((c) => c !== "exclusion").map(
                (cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                )
              )}
            </select>
            <Button type="button" onClick={handleAdd}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add item
            </Button>
          </div>
          <Input
            aria-label="Optional source quote for new deliverable"
            placeholder="Optional source quote reference..."
            value={newQuote}
            onChange={(e) => setNewQuote(e.target.value)}
          />
        </CardContent>
      </Card>

      {checklist.length === 0 ? (
        <p className="rounded-[12px] border border-border bg-secondary/40 px-4 py-3 text-sm text-muted-foreground">
          No checklist items yet. Confirm requirements or add items above.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {checklist.map((item) => {
            const isEditing = editing?.id === item.id;
            return (
              <li
                key={item.id}
                className="rounded-[12px] border border-border bg-background p-3.5"
              >
                {isEditing ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      aria-label="Edit deliverable title"
                      value={editing.title}
                      onChange={(e) =>
                        setEditing({ ...editing, title: e.target.value })
                      }
                      className="min-w-0 flex-1 basis-40"
                    />
                    <select
                      aria-label="Edit deliverable category"
                      value={editing.category}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          category: e.target.value as RequirementCategory,
                        })
                      }
                      className="h-10 max-w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground"
                    >
                      {REQUIREMENT_CATEGORIES.filter(
                        (c) => c !== "exclusion"
                      ).map((cat) => (
                        <option key={cat} value={cat}>
                          {CATEGORY_LABELS[cat]}
                        </option>
                      ))}
                    </select>
                    <Button type="button" size="sm" onClick={handleSaveEdit}>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Save
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => setEditing(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2 sm:gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <input
                        type="checkbox"
                        aria-label={`Mark "${item.title}" complete`}
                        checked={item.completed}
                        onChange={() => handleToggle(item.id)}
                        className="mt-1 h-4 w-4 shrink-0 accent-confirmed cursor-pointer"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-sm font-medium break-words ${
                              item.completed
                                ? "line-through text-muted-foreground"
                                : "text-foreground"
                            }`}
                          >
                            {item.title}
                          </span>
                          <Badge variant="default">
                            {CATEGORY_LABELS[item.category]}
                          </Badge>
                          {item.userAdded ? (
                            <Badge variant="lavender">User-added</Badge>
                          ) : null}
                        </div>
                        {item.sourceQuote ? (
                          <p className="inline-flex max-w-full items-start gap-1 text-xs text-muted-foreground break-words">
                            <Quote className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>&ldquo;{item.sourceQuote}&rdquo;</span>
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Edit ${item.title}`}
                        onClick={() =>
                          setEditing({
                            id: item.id,
                            title: item.title,
                            category: item.category,
                          })
                        }
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Remove ${item.title}`}
                        onClick={() => handleRemove(item.id)}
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
    </div>
  );
}
