"use client";

import * as React from "react";
import { AlertCircle, Eraser, Info, Loader2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  isSampleRequest,
  SAMPLE_REQUESTS,
  type SampleRequestEntry,
} from "@/lib/ai/demo";
import { MAX_REQUEST_CHARS, MIN_REQUEST_CHARS } from "@/lib/validation/schemas";

interface RequestInputProps {
  projectTitle?: string;
  onChangeTitle?: (title: string) => void;
  titleError?: string | null;
  requestText: string;
  onChangeText: (text: string) => void;
  onAnalyze: () => void;
  onAnalyzeDemo?: () => void;
  onClear: () => void;
  isLoading: boolean;
  validationError: string | null;
  apiError: { message: string; retryable: boolean } | null;
  hasExistingAnalysis: boolean;
  cardTitle?: string;
  cardDescription?: string;
  submitLabel?: string;
  requireTextToSubmit?: boolean;
  showKeyboardHint?: boolean;
  sampleOptions?: SampleRequestEntry[];
}

export function RequestInput({
  projectTitle,
  onChangeTitle,
  titleError,
  requestText,
  onChangeText,
  onAnalyze,
  onAnalyzeDemo,
  onClear,
  isLoading,
  validationError,
  apiError,
  hasExistingAnalysis,
  cardTitle = "Client Request Input",
  cardDescription = "Paste an email, chat message, or project note. BriefReady separates what is quoted from what is unclear or missing.",
  submitLabel,
  requireTextToSubmit = false,
  showKeyboardHint = false,
  sampleOptions = SAMPLE_REQUESTS,
}: RequestInputProps) {
  const [titleDraft, setTitleDraft] = React.useState(projectTitle ?? "");
  const [lastPropTitle, setLastPropTitle] = React.useState(projectTitle ?? "");
  const [localTitleError, setLocalTitleError] = React.useState<string | null>(
    null
  );

  if ((projectTitle ?? "") !== lastPropTitle) {
    setLastPropTitle(projectTitle ?? "");
    setTitleDraft(projectTitle ?? "");
    setLocalTitleError(null);
  }

  const charCount = requestText.length;
  const trimmedLen = requestText.trim().length;
  const isOverLimit = charCount > MAX_REQUEST_CHARS;
  const isTooShort = trimmedLen > 0 && trimmedLen < MIN_REQUEST_CHARS;
  const matchedSample = isSampleRequest(requestText);
  const displayedTitleError = titleError ?? localTitleError;
  const resolvedSubmitLabel =
    submitLabel ?? (hasExistingAnalysis ? "Reanalyze Request" : "Analyze Request");
  const isSubmitDisabled =
    isLoading || isOverLimit || (requireTextToSubmit && trimmedLen === 0);

  return (
    <Card className="bg-background">
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>{cardTitle}</CardTitle>
            <CardDescription>{cardDescription}</CardDescription>
          </div>
          {matchedSample ? (
            <Badge variant="lavender">Sample ready (Demo mode supported)</Badge>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {onChangeTitle !== undefined ? (
          <div className="space-y-1.5">
            <label
              htmlFor="project-title-input"
              className="text-xs font-medium text-muted-foreground"
            >
              Project title
            </label>
            <Input
              id="project-title-input"
              value={titleDraft}
              onChange={(e) => {
                const next = e.target.value;
                setTitleDraft(next);
                if (!next.trim()) {
                  setLocalTitleError("Project title cannot be empty.");
                } else {
                  setLocalTitleError(null);
                  onChangeTitle(next);
                }
              }}
              onBlur={() => {
                if (!titleDraft.trim()) {
                  setTitleDraft(projectTitle ?? "");
                  setLocalTitleError(null);
                }
              }}
              placeholder="Untitled project"
              aria-invalid={Boolean(displayedTitleError)}
              disabled={isLoading}
            />
            {displayedTitleError ? (
              <p role="alert" className="text-xs text-missing">
                {displayedTitleError}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Try a sample request:
            </span>
            <div className="flex flex-wrap gap-2">
              {sampleOptions.map((sample) => (
                <Button
                  key={sample.id}
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onChangeText(sample.text)}
                  disabled={isLoading}
                >
                  {sample.label}
                </Button>
              ))}
            </div>
          </div>

          <label
            htmlFor="client-request-textarea"
            className="sr-only"
          >
            Client project request text
          </label>
          <Textarea
            id="client-request-textarea"
            value={requestText}
            onChange={(e) => onChangeText(e.target.value)}
            onKeyDown={(e) => {
              if (
                showKeyboardHint &&
                (e.ctrlKey || e.metaKey) &&
                e.key === "Enter" &&
                !isSubmitDisabled
              ) {
                e.preventDefault();
                onAnalyze();
              }
            }}
            placeholder="Paste the client's message here (e.g., emails, Slack notes, RFP snippets)..."
            rows={7}
            aria-invalid={Boolean(validationError || isOverLimit)}
            aria-describedby="request-char-count request-privacy-notice"
            disabled={isLoading}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span
              id="request-char-count"
              className={
                isOverLimit
                  ? "font-medium text-missing"
                  : isTooShort
                    ? "font-medium text-unclear"
                    : "text-muted-foreground"
              }
            >
              {charCount.toLocaleString()} / {MAX_REQUEST_CHARS.toLocaleString()}{" "}
              characters
            </span>
            {isOverLimit ? (
              <span className="font-medium text-missing">
                Exceeds {MAX_REQUEST_CHARS.toLocaleString()} character limit
              </span>
            ) : null}
          </div>
        </div>

        <div
          id="request-privacy-notice"
          className="flex items-start gap-2.5 rounded-lg border border-border bg-secondary/60 px-3 py-2.5 text-xs text-muted-foreground"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            When running live analysis, this text is sent to our configured AI
            provider (Gemini) to extract quotes and ambiguities. BriefReady does
            not log client messages on the server, and projects are saved only in
            your browser. Please remove sensitive personal data (emails, phone
            numbers, passwords, or payment details) before analyzing.
          </p>
        </div>

        {validationError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-missing/30 bg-missing-bg px-3 py-2.5 text-sm text-missing"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{validationError}</span>
          </div>
        ) : null}

        {apiError ? (
          <div
            role="alert"
            className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-missing/30 bg-missing-bg px-3 py-2.5 text-sm text-missing"
          >
            <div className="flex min-w-0 items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="break-words">{apiError.message}</span>
            </div>
            {apiError.retryable ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onAnalyze}
                disabled={isLoading}
              >
                Retry
              </Button>
            ) : null}
          </div>
        ) : null}

        {isLoading ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded-lg border border-primary/20 bg-accent/50 px-3 py-2 text-sm text-primary"
          >
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>
              Analyzing client request and checking every quote against your source text...
            </span>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              onClick={onAnalyze}
              disabled={isSubmitDisabled}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {resolvedSubmitLabel}
            </Button>
            {matchedSample && onAnalyzeDemo ? (
              <Button
                type="button"
                variant="outline"
                onClick={onAnalyzeDemo}
                disabled={isLoading || isOverLimit}
              >
                Run Demo Mode
              </Button>
            ) : null}
            <Button
              type="button"
              variant="secondary"
              onClick={onClear}
              disabled={isLoading || (!requestText && !hasExistingAnalysis)}
            >
              <Eraser className="h-4 w-4" aria-hidden="true" />
              Clear
            </Button>
          </div>
          {showKeyboardHint ? (
            <span className="text-xs text-muted-foreground">
              Ctrl + Enter to review
            </span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
