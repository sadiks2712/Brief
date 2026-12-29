# Architecture

BriefReady separates **LLM extraction** (one structured JSON call) from **deterministic verification and state assembly** (quotes, offsets, status downgrades, prioritization, brief construction, and persistence).

## High-Level Flow

```text
Client Request Text
  │
  ▼
POST /api/analyze (src/app/api/analyze/route.ts)
  ├─ Rate limit check (src/lib/rateLimit.ts)
  ├─ Zod input validation (AnalyzeApiRequestSchema: 3–10,000 chars)
  └─ analyzeClientRequest (src/lib/ai/analyzer.ts)
        ├─ Demo sample match / preferDemo ─► Prepared demo payload (src/lib/ai/demo.ts)
        └─ Live LLMProvider (src/lib/ai/gemini.ts via src/lib/ai/provider.ts)
              ├─ 30s AbortController timeout
              ├─ 1 retry on transient error / malformed JSON
              └─ RawAnalysisOutputSchema validation
                    │
                    ▼
              finalizeAnalysis (src/lib/analysis/finalize.ts)
                ├─ resolveQuotesAgainstSource (src/lib/analysis/evidence.ts)
                ├─ Negation & uncertainty guards
                ├─ Ambiguity, contradiction, missing-info & question builders
                └─ Returns AnalysisResult (src/lib/validation/schemas.ts)
```

## Module Layout

- `src/app/`
  - `page.tsx`: Editorial landing page featuring live-data sample breakdown, workflow overview, reliability safeguards, three clickable sample deep links (`/workspace?sample=...`), audience, and local-first privacy overview.
  - `workspace/page.tsx` & `src/components/workspace/WorkspaceClient.tsx`: Single-DOM responsive workspace (sticky source panel + scrollable results/brief/questions/checklist on desktop; Request/Results switcher on mobile).
  - `api/analyze/route.ts`: Server-only Route Handler for analysis requests.
- `src/lib/ai/`
  - `provider.ts`: `LLMProvider` registry and `ProviderError` contract.
  - `gemini.ts`: `@google/genai` implementation using `responseMimeType: "application/json"`, `responseSchema`, `temperature: 0.1`, and `AbortSignal`.
  - `prompt.ts`: Prompt instructions treating client text strictly as untrusted data and requesting verbatim quotes only (no offsets).
  - `analyzer.ts`: Orchestrates Demo mode vs. live provider, 30s timeout, and single retry.
  - `demo.ts`: Prepared, schema-validated results for the three sample requests only.
- `src/lib/analysis/`
  - `evidence.ts`: Exact substring matching (normalized whitespace fallback only for unambiguous lookup when needed, preserving exact source text), multi-match detection, and missing-quote flagging.
  - `finalize.ts`: Enforces reliability rules (missing quotes downgrade `confirmed` → `unclear` with `needsReview: true`; exclusions never enter confirmed positive features; missing items keep empty `evidence`).
  - `ambiguity.ts`, `contradiction.ts`, `missing.ts`, `questions.ts`: Deterministic enrichment, 14-topic completeness mapping, and priority sorting (`high` > `medium` > `low`).
  - `brief.ts`: Assembles the 12-section `ProjectBrief`, keeping only `confirmed` / `user_verified` items in agreed scope and preserving `user_added` / `user_edited` entries across updates.
  - `checklist.ts`: Seeds and syncs `ChecklistItem[]` from confirmed/verified scope without overwriting user edits.
  - `reanalyze.ts`: Revalidates existing quotes immediately when `requestText` is edited and computes `ReanalysisDiff` (`added`, `changed`, `removed`) for accept/reject review.
- `src/lib/export/`
  - `markdown.ts`: Formats `ProjectBrief` to clean Markdown with origin tags and verbatim quotes.
  - `clipboard.ts`: Copies single questions, all questions, or the full Markdown brief.
  - `jsonBackup.ts`: Creates, parses, validates (`BriefReadyBackupSchema` v1), revalidates quotes, and merges JSON backups.
- `src/lib/storage/projectStorage.ts`
  - Versioned `localStorage` keys: `briefready:v1:current-project` and `briefready:v1:project-history`.
  - Never silently deletes corrupt JSON; surfaces raw backup download and explicit clear actions via `StorageRecoveryBanner`.

## Security & Reliability Boundaries

- **Server-only secrets**: `GEMINI_API_KEY` is read strictly on the server; no `NEXT_PUBLIC_` API secrets exist.
- **XSS prevention**: Client text is rendered as plain text and React `<mark>` slices in `HighlightedRequest.tsx` (never `dangerouslySetInnerHTML`).
- **Response headers**: `next.config.ts` sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `X-Frame-Options: DENY`.
