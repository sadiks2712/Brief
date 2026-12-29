import { GoogleGenAI } from "@google/genai";
import { ANALYSIS_RESPONSE_SCHEMA } from "@/lib/ai/prompt";
import {
  ProviderError,
  registerLLMProvider,
  type LLMGenerateOptions,
  type LLMProvider,
} from "@/lib/ai/provider";

const PLACEHOLDER_KEY = "your_gemini_api_key_here";
const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

export function hasConfiguredGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== PLACEHOLDER_KEY);
}

function isAbortOrTimeoutError(err: unknown): boolean {
  if (err instanceof Error) {
    const name = err.name.toLowerCase();
    const msg = err.message.toLowerCase();
    return (
      name === "aborterror" ||
      name === "timeouterror" ||
      msg.includes("abort") ||
      msg.includes("timed out") ||
      msg.includes("timeout")
    );
  }
  return false;
}

function isTransientProviderError(err: unknown): boolean {
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    return (
      msg.includes("429") ||
      msg.includes("500") ||
      msg.includes("502") ||
      msg.includes("503") ||
      msg.includes("504") ||
      msg.includes("unavailable") ||
      msg.includes("network") ||
      msg.includes("fetch failed") ||
      msg.includes("econnreset")
    );
  }
  return false;
}

export class GeminiProvider implements LLMProvider {
  readonly name = "gemini";

  async generateStructuredAnalysis(options: LLMGenerateOptions): Promise<string> {
    if (!hasConfiguredGeminiKey()) {
      throw new ProviderError(
        "MISSING_API_KEY",
        "Live AI analysis is unavailable because GEMINI_API_KEY is not configured on the server.",
        { retryable: false, statusCode: 503 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY!.trim();
    const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
    const client = new GoogleGenAI({ apiKey });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort(new Error("Gemini request timed out"));
    }, options.timeoutMs);

    try {
      const response = await client.models.generateContent({
        model,
        contents: options.userPrompt,
        config: {
          systemInstruction: options.systemInstruction,
          responseMimeType: "application/json",
          responseSchema: ANALYSIS_RESPONSE_SCHEMA,
          temperature: 0.1,
          abortSignal: controller.signal,
        },
      });

      const text = response.text;
      if (!text || !text.trim()) {
        throw new ProviderError(
          "INVALID_MODEL_OUTPUT",
          "The AI provider returned an empty response.",
          { retryable: true, statusCode: 502 }
        );
      }

      return text;
    } catch (err) {
      if (err instanceof ProviderError) {
        throw err;
      }

      if (controller.signal.aborted || isAbortOrTimeoutError(err)) {
        throw new ProviderError(
          "TIMEOUT",
          "The AI analysis timed out after 30 seconds. Your text was preserved so you can retry.",
          { retryable: true, statusCode: 504, cause: err }
        );
      }

      throw new ProviderError(
        "PROVIDER_ERROR",
        "The AI provider could not complete the request. Your text was preserved so you can retry.",
        {
          retryable: isTransientProviderError(err),
          statusCode: 502,
          cause: err,
        }
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

registerLLMProvider("gemini", () => new GeminiProvider());
