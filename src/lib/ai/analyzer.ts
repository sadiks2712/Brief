import { getDemoAnalysis } from "@/lib/ai/demo";
import "@/lib/ai/gemini"; // Registers default Gemini provider
import {
  ANALYSIS_SYSTEM_INSTRUCTION,
  buildAnalysisUserPrompt,
} from "@/lib/ai/prompt";
import {
  getConfiguredProvider,
  ProviderError,
  type LLMProvider,
} from "@/lib/ai/provider";
import { finalizeAnalysis } from "@/lib/analysis/finalize";
import {
  RawAnalysisOutputSchema,
  type AnalysisResult,
} from "@/lib/validation/schemas";

export const DEFAULT_ANALYZE_TIMEOUT_MS = 30_000;
const MAX_ATTEMPTS = 2; // Initial attempt + 1 retry on temporary failure or invalid output

export interface AnalyzeOptions {
  preferDemo?: boolean;
  provider?: LLMProvider;
  timeoutMs?: number;
}

function parseAndValidateRawOutput(rawText: string) {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch (err) {
    throw new ProviderError(
      "INVALID_MODEL_OUTPUT",
      "The AI provider returned malformed JSON. Please retry.",
      { retryable: true, statusCode: 502, cause: err }
    );
  }

  const validated = RawAnalysisOutputSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new ProviderError(
      "INVALID_MODEL_OUTPUT",
      "The AI provider returned an incomplete structure. Please retry.",
      { retryable: true, statusCode: 502 }
    );
  }

  return validated.data;
}

function shouldRetryError(err: unknown): boolean {
  if (err instanceof ProviderError) {
    return (
      err.retryable &&
      (err.code === "TIMEOUT" ||
        err.code === "PROVIDER_ERROR" ||
        err.code === "INVALID_MODEL_OUTPUT")
    );
  }
  return false;
}

/**
 * Orchestrates request analysis:
 * - Demo mode strictly serves the 3 prepared sample requests and rejects custom text.
 * - Live mode enforces a 30s timeout, retries once on transient failures/invalid output,
 *   and validates every quote deterministically against `requestText`.
 */
export async function analyzeClientRequest(
  requestText: string,
  options: AnalyzeOptions = {}
): Promise<AnalysisResult> {
  if (options.preferDemo) {
    const demoResult = getDemoAnalysis(requestText);
    if (!demoResult) {
      throw new ProviderError(
        "DEMO_UNAVAILABLE_FOR_CUSTOM_TEXT",
        "Demo mode provides prepared results for the three sample requests only. Live AI analysis is unavailable in Demo mode for custom text, and your input has been kept.",
        { retryable: false, statusCode: 400 }
      );
    }
    return demoResult;
  }

  const provider = options.provider ?? getConfiguredProvider();
  const timeoutMs = options.timeoutMs ?? DEFAULT_ANALYZE_TIMEOUT_MS;
  const userPrompt = buildAnalysisUserPrompt(requestText);

  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const rawText = await provider.generateStructuredAnalysis({
        systemInstruction: ANALYSIS_SYSTEM_INSTRUCTION,
        userPrompt,
        timeoutMs,
      });

      const rawOutput = parseAndValidateRawOutput(rawText);
      return finalizeAnalysis(requestText, rawOutput, {
        analysisMode: "live",
        providerName: provider.name,
      });
    } catch (err) {
      lastError = err;

      // If no API key is configured and the text matches one of the 3 samples,
      // serve clearly labeled Demo Mode rather than failing the sample buttons.
      if (
        err instanceof ProviderError &&
        err.code === "MISSING_API_KEY"
      ) {
        const sampleFallback = getDemoAnalysis(requestText);
        if (sampleFallback) {
          return sampleFallback;
        }
        throw new ProviderError(
          "MISSING_API_KEY",
          "Live AI analysis is unavailable because no provider API key is configured on the server. Your input has been kept—try one of the three sample requests in Demo mode or add GEMINI_API_KEY.",
          { retryable: false, statusCode: 503, cause: err }
        );
      }

      if (attempt < MAX_ATTEMPTS && shouldRetryError(err)) {
        continue;
      }

      throw err;
    }
  }

  throw lastError;
}
