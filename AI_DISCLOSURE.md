# AI & Third-Party Disclosures

## AI Coding Assistance

- Application code, tests, and documentation in this repository were built during this project session with AI coding assistance (Gemini).
- All requirements, architecture choices, reliability rules, and verification checks were run and verified in this workspace. No pre-existing application code was presented as newly written, and no synthetic user interviews, feedback quotes, or accuracy percentages are claimed.

## Runtime AI Provider & Model

- **Default Live Provider**: Google Gemini via the official `@google/genai` SDK (`src/lib/ai/gemini.ts`), configured via server-side environment variables (`GEMINI_API_KEY`, `GEMINI_MODEL`, defaulting to `gemini-3.5-flash-lite`).
- **Provider Abstraction**: `src/lib/ai/provider.ts` defines a provider-independent `LLMProvider` interface so alternative model providers can be registered without rewriting the analysis pipeline or UI.
- **Demo Mode**: Prepared sample outputs in `src/lib/ai/demo.ts` cover only the three sample requests and are visibly labeled **Demo mode** in both the UI and Markdown/PDF exports. Demo mode never attempts to pass off keyword heuristics as live AI analysis on arbitrary user text.

## Reused Templates & Open-Source Libraries

- **Framework & Starter**: Bootstrapped with `create-next-app` (Next.js 16 App Router, React 19, TypeScript, ESLint, Tailwind CSS v4).
- **UI & Components**: `shadcn/ui`-style component wrappers in `src/components/ui/` built on `@radix-ui/react-dialog`, `@radix-ui/react-tabs`, `@radix-ui/react-slot`, `class-variance-authority`, `clsx`, `tailwind-merge`, and `lucide-react`.
- **Validation & Testing**: `zod`, `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`, and `@playwright/test`.
