# Roadmap & Known Limitations

## Delivered Scope

- **P0 (Core Reliability & Brief Workflow)**: Request input, character count & validation, Demo mode for the 3 samples, `POST /api/analyze` with Zod validation/timeout/retry, deterministic quote & multi-match offset highlighting, Results dashboard (`Confirmed`, `Unclear`, `Missing`, Ambiguity warnings, Contradictions, `"Verified by me"` toggle), editable 12-section Brief builder with origin tags (`Client quote`, `Verified by you`, `User-added`, `To be confirmed`), Markdown export, `localStorage` autosave with corrupt/full storage recovery, and landing page.
- **P1 (Discovery & Project Tracking)**: Prioritized Client Questions (edit, add, mark answered, copy one, copy all), Deliverables Checklist (add, edit, remove, complete, category, source quote, progress bar), Project History (save, reopen, rename, delete with confirmation), and Copy full brief.
- **P2 (Portability & Extra Landing Sections)**: Print-ready PDF export (`PrintableBrief` + `window.print()`), versioned JSON backup & import with quote revalidation, and extra landing page sections with sample deep links.

## Known Limitations

1. **Live AI verification requires an API key**: Live Gemini analysis on arbitrary custom text is disabled until `GEMINI_API_KEY` is configured in `.env.local` (or hosting environment variables). Without a key, only the three prepared sample requests run in Demo mode.
2. **Serverless rate limiting**: The built-in rate limiter (`src/lib/rateLimit.ts`) is in-memory per server instance and does not coordinate across distributed serverless instances. Configure provider-level billing/spending caps in production.
3. **Browser-based PDF export**: PDF export uses the browser's print-to-PDF engine (`window.print()` with `@media print` styling) rather than a server-side PDF renderer, so output appearance depends slightly on the user's browser print settings (e.g., headers/footers toggle).
4. **Single-browser storage**: `localStorage` has no cross-device sync or collaborative multi-user editing; users move projects between browsers via JSON backup & import.
5. **Exact substring matching**: Quote verification checks exact substring matches (with whitespace-normalized matching fallback) so paraphrased quotes from an LLM are intentionally downgraded to `unclear` (`needsReview: true`) rather than trusted implicitly.

## Planned Next Steps

1. Run and document live Gemini evaluations across all 10 reliability fixtures in `tests/fixtures/requests.ts` and edge-case real client emails.
2. Add an optional Redis/Upstash-backed rate limiter adapter for multi-instance serverless deployments.
3. Add additional `LLMProvider` adapters (e.g., Anthropic / OpenAI) behind `src/lib/ai/provider.ts`.
4. Support DOCX or shareable read-only brief link export if server-side storage is ever opted into.
