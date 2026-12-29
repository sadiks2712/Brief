import type { AnalyzeApiErrorCode } from "@/lib/validation/schemas";

export interface LLMGenerateOptions {
  systemInstruction: string;
  userPrompt: string;
  timeoutMs: number;
}

export interface LLMProvider {
  readonly name: string;
  generateStructuredAnalysis(options: LLMGenerateOptions): Promise<string>;
}

export class ProviderError extends Error {
  readonly code: AnalyzeApiErrorCode;
  readonly retryable: boolean;
  readonly statusCode: number;

  constructor(
    code: AnalyzeApiErrorCode,
    message: string,
    options?: { retryable?: boolean; statusCode?: number; cause?: unknown }
  ) {
    super(message, { cause: options?.cause });
    this.name = "ProviderError";
    this.code = code;
    this.retryable = options?.retryable ?? false;
    this.statusCode = options?.statusCode ?? 500;
  }
}

export type ProviderFactory = () => LLMProvider;

const providerRegistry = new Map<string, ProviderFactory>();

export function registerLLMProvider(name: string, factory: ProviderFactory): void {
  providerRegistry.set(name.toLowerCase(), factory);
}

export function getConfiguredProviderName(): string {
  return (process.env.LLM_PROVIDER || "gemini").trim().toLowerCase();
}

export function getConfiguredProvider(): LLMProvider {
  const providerName = getConfiguredProviderName();
  const factory = providerRegistry.get(providerName);
  if (!factory) {
    throw new ProviderError(
      "PROVIDER_ERROR",
      `Unsupported LLM_PROVIDER "${providerName}". Check server configuration.`,
      { retryable: false, statusCode: 500 }
    );
  }
  return factory();
}
