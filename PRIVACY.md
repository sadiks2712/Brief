# Privacy & Data Handling

BriefReady is designed with a local-first persistence model and explicit disclosure before any text leaves your browser.

## What Stays in Your Browser

- **No accounts, no sign-in, no server database**: All active drafts, edited briefs, checklists, and saved project history are stored exclusively in your browser's `localStorage` under versioned keys:
  - `briefready:v1:current-project`
  - `briefready:v1:project-history`
- **Portable backups**: You can export your active project and saved history as a `.json` file and re-import it on another browser or device.
- **Corrupt storage protection**: If `localStorage` contains malformed JSON, BriefReady does not silently erase it—it surfaces a recovery banner allowing you to download the raw data before clearing.

## What Is Sent to the AI Provider

- **Demo mode (offline)**: Selecting any of the three built-in sample requests (`Bakery Website`, `Student Mobile App`, `Clothing Store`) can be served from prepared local fixtures without calling an external AI provider when no key is configured or `preferDemo` is active.
- **Live analysis**: When you click **Analyze Request** with custom text and a server provider key is configured, the request text is sent via `POST /api/analyze` to the configured AI provider (by default, Google Gemini via `@google/genai`).
- **No server logging of client messages**: `src/app/api/analyze/route.ts` validates input and returns structured results without logging client request payloads.

## User Precautions

- **Remove sensitive personal data** (emails, phone numbers, home addresses, credentials, API keys, or payment details) before submitting text for live AI analysis.
- Review your configured AI provider's current data retention and usage terms (for example, Gemini API terms for free-tier vs. paid billing projects).

## Rate Limiting Caveat

- `src/lib/rateLimit.ts` provides a best-effort in-memory sliding-window rate limiter (`ANALYZE_RATE_LIMIT_MAX` / `ANALYZE_RATE_LIMIT_WINDOW_MS`).
- On serverless hosting (such as Vercel), separate function instances do not share memory, so an in-memory limiter is weak against distributed traffic. Always configure spending caps and quota alerts directly in your AI provider dashboard.
