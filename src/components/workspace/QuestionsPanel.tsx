"use client";

import * as React from "react";
import { Check, Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PriorityBadge } from "@/components/workspace/StatusBadge";
import {
  copyTextToClipboard,
  formatAllQuestionsForCopy,
  formatQuestionForCopy,
} from "@/lib/export/clipboard";
import { createClientId } from "@/lib/ids";
import type { ClientQuestion, Priority } from "@/lib/validation/schemas";

interface QuestionsPanelProps {
  projectTitle: string;
  questions: ClientQuestion[];
  onChangeQuestions: (next: ClientQuestion[]) => void;
  onAnnounce: (msg: string) => void;
}

export function QuestionsPanel({
  projectTitle,
  questions,
  onChangeQuestions,
  onAnnounce,
}: QuestionsPanelProps) {
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editDraft, setEditDraft] = React.useState("");
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);
  const [newQuestion, setNewQuestion] = React.useState("");
  const [newPriority, setNewPriority] = React.useState<Priority>("medium");

  const markCopied = (key: string, announcement: string) => {
    setCopiedKey(key);
    onAnnounce(announcement);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 2000);
  };

  const handleCopyOne = async (q: ClientQuestion) => {
    const ok = await copyTextToClipboard(formatQuestionForCopy(q));
    if (ok) {
      markCopied(q.id, "Copied question to clipboard.");
    }
  };

  const handleCopyAll = async () => {
    const ok = await copyTextToClipboard(
      formatAllQuestionsForCopy(questions, projectTitle)
    );
    if (ok) {
      markCopied("all", `Copied all ${questions.length} questions.`);
    }
  };

  const handleSaveEdit = (id: string) => {
    const trimmed = editDraft.trim();
    if (!trimmed) return;
    onChangeQuestions(
      questions.map((q) => (q.id === id ? { ...q, question: trimmed } : q))
    );
    setEditingId(null);
    onAnnounce("Updated client question.");
  };

  const handleAddQuestion = () => {
    const trimmed = newQuestion.trim();
    if (!trimmed) return;
    const item: ClientQuestion = {
      id: createClientId("q-user"),
      question: trimmed,
      priority: newPriority,
      reason: "Added manually by you.",
      source: "user",
      answered: false,
    };
    onChangeQuestions([...questions, item]);
    setNewQuestion("");
    onAnnounce("Added custom client question.");
  };

  const handleToggleAnswered = (id: string) => {
    onChangeQuestions(
      questions.map((q) => (q.id === id ? { ...q, answered: !q.answered } : q))
    );
  };

  const handleRemove = (id: string) => {
    onChangeQuestions(questions.filter((q) => q.id !== id));
  };

  return (
    <div className="space-y-4" data-testid="questions-panel">
      <Card className="bg-secondary/40">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Client Clarifying Questions ({questions.length})</CardTitle>
              <CardDescription>
                Prioritized questions linked to unresolved, ambiguous, or missing
                items. Edit any question before copying.
              </CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={handleCopyAll}
              disabled={questions.length === 0}
            >
              {copiedKey === "all" ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Copied all
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy all
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <Input
              aria-label="Add a custom client question"
              placeholder="Add another question to ask the client..."
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddQuestion();
                }
              }}
              className="min-w-0 w-full sm:w-auto sm:flex-1 sm:min-w-[200px]"
            />
            <div className="flex items-center gap-2">
              <select
                aria-label="New question priority"
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as Priority)}
                className="h-10 min-w-0 flex-1 sm:flex-initial rounded-lg border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-primary"
              >
                <option value="high">High priority</option>
                <option value="medium">Medium priority</option>
                <option value="low">Low priority</option>
              </select>
              <Button type="button" variant="secondary" size="sm" onClick={handleAddQuestion} className="shrink-0">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add question
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {questions.length === 0 ? (
        <p className="rounded-[12px] border border-border bg-secondary/40 px-4 py-3 text-sm text-muted-foreground">
          No open clarifying questions remaining.
        </p>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => {
            const isEditing = editingId === q.id;
            return (
              <Card
                key={q.id}
                className={q.answered ? "bg-secondary/30 opacity-80" : "bg-background"}
              >
                <CardContent className="p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <PriorityBadge priority={q.priority} />
                      {q.linkedItemTitle ? (
                        <Badge variant="default">Linked: {q.linkedItemTitle}</Badge>
                      ) : null}
                      {q.source === "user" ? (
                        <Badge variant="lavender">User-added</Badge>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => handleCopyOne(q)}
                        aria-label={`Copy question: ${q.question}`}
                      >
                        {copiedKey === q.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-confirmed" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            Copy
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Edit question: ${q.question}`}
                        onClick={() => {
                          setEditingId(q.id);
                          setEditDraft(q.question);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Remove question: ${q.question}`}
                        onClick={() => handleRemove(q.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-missing" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        aria-label="Edit client question text"
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        className="min-w-0 flex-1 basis-44"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleSaveEdit(q.id)}
                      >
                        Save
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <p
                      className={`text-sm font-medium text-foreground break-words ${
                        q.answered ? "line-through text-muted-foreground" : ""
                      }`}
                    >
                      {q.question}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="min-w-0 break-words">Why ask: {q.reason}</span>
                    <label className="inline-flex items-center gap-1.5 text-foreground cursor-pointer">
                      <input
                        type="checkbox"
                        checked={q.answered}
                        onChange={() => handleToggleAnswered(q.id)}
                        className="h-3.5 w-3.5 accent-primary cursor-pointer"
                      />
                      <span>Marked answered</span>
                    </label>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
