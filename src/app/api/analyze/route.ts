import { NextRequest, NextResponse } from "next/server";
import { analyzeClientRequest } from "@/lib/ai/analyzer";
import { ProviderError } from "@/lib/ai/provider";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  AnalyzeApiRequestSchema,
  type AnalyzeApiResponse,
} from "@/lib/validation/schemas";

function getClientIdentifier(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "local-client";
}

function errorResponse(
  status: number,
  code: Extract<AnalyzeApiResponse, { ok: false }>["error"]["code"],
  message: string,
  retryable: boolean,
  headers?: HeadersInit
) {
  const body: AnalyzeApiResponse = {
    ok: false,
    error: { code, message, retryable },
  };
  return NextResponse.json(body, { status, headers });
}

export async function POST(request: NextRequest) {
  const rateLimit = checkRateLimit(getClientIdentifier(request));
  if (!rateLimit.allowed) {
    return errorResponse(
      429,
      "RATE_LIMITED",
      `Too many analysis requests. Please wait ${rateLimit.retryAfterSeconds}s and try again. Your input was kept.`,
      true,
      { "Retry-After": String(rateLimit.retryAfterSeconds) }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorResponse(
      400,
      "VALIDATION_ERROR",
      "Request body must be valid JSON.",
      false
    );
  }

  const parsed = AnalyzeApiRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue =
      parsed.error.issues[0]?.message ||
      "Invalid request input. Please check your text length and try again.";
    return errorResponse(400, "VALIDATION_ERROR", firstIssue, false);
  }

  try {
    // Do not log client request text.
    const analysis = await analyzeClientRequest(parsed.data.requestText, {
      preferDemo: parsed.data.preferDemo,
    });

    const body: AnalyzeApiResponse = {
      ok: true,
      analysis,
    };
    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    if (err instanceof ProviderError) {
      return errorResponse(
        err.statusCode,
        err.code,
        err.message,
        err.retryable
      );
    }

    return errorResponse(
      500,
      "PROVIDER_ERROR",
      "Unexpected server error during analysis. Your input was preserved so you can retry.",
      true
    );
  }
}
