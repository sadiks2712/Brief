# Testing

BriefReady is verified with unit tests, integration tests (with mocked LLM providers), production build checks, and end-to-end Playwright browser tests.

## Test Suites

### 1. Unit & Component Tests (`tests/unit/`)
- [schemas.test.ts](./tests/unit/schemas.test.ts): Validates Zod schema invariants (missing items cannot hold evidence, confirmed items require evidence or `userVerified`, API bounds).
- [evidence.test.ts](./tests/unit/evidence.test.ts): Verifies exact quote offset matching, repeated quote flagging, and missing quote handling.
- [analysis-engine.test.ts](./tests/unit/analysis-engine.test.ts): Verifies negation/exclusion handling, `"maybe"`/`"later"` scope guarding, missing-quote downgrades, contradiction quote preservation, brief assembly, and reanalysis preservation.
- [demo-and-fixtures.test.ts](./tests/unit/demo-and-fixtures.test.ts): Validates the 3 prepared Demo samples and all 10 reliability fixtures in [tests/fixtures/requests.ts](./tests/fixtures/requests.ts) (3 samples, negation, maybe, future feature, 2 contradictions, prompt injection + XSS payload, and very short input).
- [markdown-export.test.ts](./tests/unit/markdown-export.test.ts): Verifies 12-section Markdown export formatting, origin tags, and TBC placeholders.
- [phase1-setup.test.tsx](./tests/unit/phase1-setup.test.tsx): Verifies landing page branding, example breakdown, and CTA.
- [phase4-workspace.test.tsx](./tests/unit/phase4-workspace.test.tsx): Verifies sample loading, analysis results, quote highlighting, verification toggles, validation errors, and error recovery keeping user text.
- [phase5-brief-and-autosave.test.tsx](./tests/unit/phase5-brief-and-autosave.test.tsx): Verifies corrupt `localStorage` recovery without auto-deletion, brief editing (`User-added`), and autosave.
- [phase6-p1-features.test.tsx](./tests/unit/phase6-p1-features.test.tsx): Verifies Client Questions (edit, copy one, copy all), Checklist (add, edit, complete, remove, progress bar), Project History (rename, reopen, delete confirmation), and Copy Full Brief.
- [phase7-p2-features.test.tsx](./tests/unit/phase7-p2-features.test.tsx): Verifies JSON backup serialization/parsing/merging/quote revalidation, `PrintableBrief` + `window.print()` PDF export, invalid/valid JSON import, and P2 landing page sections.
- [phase8-audit.test.tsx](./tests/unit/phase8-audit.test.tsx): Verifies XSS/untrusted HTML plain-text rendering, skip-to-content links, and security headers in `next.config.ts`.

### 2. Integration Tests (`tests/integration/`)
- [analyzer-and-route.test.ts](./tests/integration/analyzer-and-route.test.ts): Tests `analyzeClientRequest` and `POST /api/analyze` across valid input, validation errors, missing API key, 30s timeout, malformed model JSON retry, provider failure, Demo mode rejection of custom text, and rate limiting (using a mocked `LLMProvider`).
- [storage-recovery.test.ts](./tests/integration/storage-recovery.test.ts): Tests corrupt JSON, invalid schema, and `QuotaExceededError` handling in `projectStorage.ts`.

### 3. End-to-End Tests (`tests/e2e/`)
Executed in Chromium via Playwright against the production `next start -p 3100` server:
- [p0-flow.spec.ts](./tests/e2e/p0-flow.spec.ts): Landing → workspace → Bakery sample → analyze → all 3 statuses → click evidence quote → verify item → edit brief → export Markdown → reload autosave.
- [p1-flow.spec.ts](./tests/e2e/p1-flow.spec.ts): Copy full brief → edit & copy questions → checklist add/complete/progress bar → project history save, rename, clear, reopen, and delete confirmation.
- [p2-flow.spec.ts](./tests/e2e/p2-flow.spec.ts): Landing extra sections → sample deep link (`/workspace?sample=bakery`) → analyze → Export PDF (`window.print`) → Export JSON backup → clear → Import JSON backup restore.

## Running Checks

```bash
npx next typegen
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

## Live Gemini Model Verification Status

- Live Gemini API execution against the 10 fixtures in `tests/fixtures/requests.ts` was run via `POST /api/analyze` against a local production `next start` server using `GEMINI_MODEL=gemini-3.5-flash-lite` configured in `.env.local`.
- **Model compatibility finding**: `gemini-2.5-flash` returned HTTP `404 NOT_FOUND` ("no longer available to new users") for the configured API key, so the default model was updated to `gemini-3.5-flash-lite`.
- **Observed results across two live runs (10 fixtures each)**:
  - **Run 1 (8/10 passed)**: `sample-3-clothing-store`, `negation-payments` (2 exclusions, no positive payment leak), `maybe-sms`, `future-feature`, `contradiction-page-count` (1 contradiction), `contradiction-timeline-copy` (1 contradiction), `prompt-injection` (injected `$50,000` / `25 pages` ignored), and `very-short` all passed all reliability assertions; `sample-1-bakery` and `sample-2-student-app` failed with HTTP `502 PROVIDER_ERROR`.
  - **Run 2 (8/10 passed)**: `sample-2-student-app` passed (`C=4, U=1`) alongside `sample-3-clothing-store`, `negation-payments`, `maybe-sms`, `future-feature`, `contradiction-page-count`, `contradiction-timeline-copy`, and `very-short`; `sample-1-bakery` and `prompt-injection` failed with HTTP `502 PROVIDER_ERROR`.
  - **Root cause of failures**: Direct diagnostic call to `@google/genai` confirmed transient `503 UNAVAILABLE` ("This model is currently experiencing high demand. Spikes in demand are usually temporary."). In all `502` cases, BriefReady returned a structured retryable error and preserved user input.
- Automated `npm test` (`vitest run`) and `npm run test:e2e` (`playwright test`) continue to use prepared Demo mode payloads or a mocked `LLMProvider` so CI/local runs remain deterministic and do not consume live quota.
