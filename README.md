# BriefReady — Clarity Before Commitment

BriefReady turns vague client messages into structured, evidence-backed, editable project briefs—without ever inventing a requirement or presenting an assumption as confirmed scope.

## Problem

Freelancers, developers, designers, small agencies, and student teams frequently receive unstructured, ambiguous client requests (emails, chat snippets, brief RFPs) before quoting or starting work. Generic chatbots and summarizers often smooth over gaps, guess timelines or budgets, or treat tentative ideas ("maybe", "later") and exclusions ("we don't need payments") as confirmed deliverables.

## Target Users

- **Freelancers & solo developers** scoping fixed-price or milestone projects
- **Designers & small agencies** running discovery and kickoff alignment
- **Student & capstone teams** turning sponsor notes into concrete acceptance criteria

## Solution & Key Capabilities

1. **Evidence-Linked Results**
   - Every confirmed requirement requires at least one exact verbatim quote located deterministically (`start` / `end` offsets) in the original request.
   - Clicking any evidence quote highlights and scrolls to every matching occurrence in the source panel.
   - Unmatched quotes are automatically downgraded to `unclear` (`needsReview: true`) and kept out of agreed scope until verified by the user.
2. **Ambiguity & Completeness Radar**
   - Distinguishes exclusions (`polarity: "excluded"`), tentative phrasing (`maybe`, `if possible`, `later`), contextual ambiguity (*"modern"*, *"before the festival"*), and contradictions (showing both quotes side-by-side without picking a side).
   - Evaluates 14 discovery topics and separates `not_mentioned` from `not_applicable`.
3. **Interactive Scope Builder & Exports**
   - **Editable 12-Section Brief** (Title, Overview, Objectives, Deliverables, Features & Functional Scope, Technical & Scope Constraints, Responsibilities, Timeline, Budget, Acceptance Criteria, Exclusions, Open Decisions) with origin badges (`Client quote`, `Verified by you`, `User-added`, `To be confirmed`).
   - **Client Clarifying Questions** with priority (`High`, `Medium`, `Low`), linked item, inline edit, and single/bulk copy.
   - **Deliverables Checklist** with add, edit, complete, remove, category, optional source quote, and progress bar.
   - **Project History & Local Autosave** in browser `localStorage` with corrupt-storage backup recovery.
   - **Exports & Portability**: Markdown (`.md`), copy full brief, print-ready PDF (`window.print()`), and versioned JSON backup & import (`.json`).

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript (strict)
- **Styling & UI**: Tailwind CSS v4, shadcn/ui primitives (Radix UI Dialog & Tabs), Lucide icons, Fraunces + Inter fonts
- **Validation & AI**: Zod v4, `@google/genai` (behind a provider-independent `LLMProvider` interface)
- **Storage**: Browser `localStorage` (no sign-in, no database)
- **Testing**: Vitest, React Testing Library, Playwright

## Local Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables (optional for Demo mode)

Copy `.env.example` to `.env.local` and add your server-side Gemini API key if you want live AI analysis on arbitrary text:

```bash
cp .env.example .env.local
```

```env
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
ANALYZE_RATE_LIMIT_MAX=20
ANALYZE_RATE_LIMIT_WINDOW_MS=60000
```

> **Note:** Never prefix `GEMINI_API_KEY` with `NEXT_PUBLIC_`. Without a live key, the three built-in sample requests still run locally under a visible **Demo mode** label.

### 3. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the landing page or [http://localhost:3000/workspace](http://localhost:3000/workspace) for the analysis workspace.

## Available Scripts

- `npm run dev` — Start Next.js development server
- `npm run build` — Create production build
- `npm run start` — Start production server
- `npm run typecheck` — Run TypeScript strict typecheck (`tsc --noEmit`)
- `npm run lint` — Run ESLint
- `npm test` — Run Vitest unit and integration suite
- `npm run test:e2e` — Run Playwright end-to-end tests against `next start`

## Project Plan, Build, and Finished Product

- **Phase 1**: Repository audit, Next.js 16 + Tailwind v4 + design tokens (`#49345D`, `#FFFCF7`, `#F5EFE3`, `#E8DFEF`), typography (`Fraunces`, `Inter`), base UI primitives.
- **Phase 2**: Zod schemas, deterministic quote/offset matcher, ambiguity/missing/contradiction/question/brief builders, prepared Demo mode data, and 10 reliability test fixtures.
- **Phase 3**: Provider-independent LLM adapter (`src/lib/ai/provider.ts`), `@google/genai` adapter (`src/lib/ai/gemini.ts`), `POST /api/analyze` with 30s timeout, single retry, and rate limiting.
- **Phase 4**: Split-pane Workspace (`RequestInput`, `HighlightedRequest`, `ResultsDashboard`, `RequirementCard`, `AmbiguityPanel`, `MissingInfoPanel`, `ContradictionList`, `ReanalysisBanner`).
- **Phase 5 (P0 Complete)**: Editable 12-section `BriefBuilder`, `briefToMarkdown` export, `localStorage` autosave + corrupt/full storage recovery, and editorial landing page.
- **Phase 6 (P1 Complete)**: `QuestionsPanel`, `ChecklistPanel`, `HistoryPanel` (save/reopen/rename/delete with confirmation), and copy actions.
- **Phase 7 (P2 Complete)**: Print-ready `PrintableBrief` PDF export, versioned JSON backup & import (`jsonBackup.ts`), and extra landing page sections with sample deep links.
- **Phase 8**: Security & accessibility audit (`next.config.ts` headers, skip links, untrusted input verification) and documentation suite.

## Team Contributions

- *[Supply team member names and roles here before final hackathon submission.]*

## Additional Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [TESTING.md](./TESTING.md)
- [PRIVACY.md](./PRIVACY.md)
- [AI_DISCLOSURE.md](./AI_DISCLOSURE.md)
- [ROADMAP.md](./ROADMAP.md)
