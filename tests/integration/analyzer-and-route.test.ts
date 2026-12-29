import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/analyze/route";
import { analyzeClientRequest } from "@/lib/ai/analyzer";
import { SAMPLE_REQUESTS } from "@/lib/ai/demo";
import { ProviderError, registerLLMProvider, type LLMProvider } from "@/lib/ai/provider";
import { resetRateLimitStore } from "@/lib/rateLimit";
import { MAX_REQUEST_CHARS } from "@/lib/validation/schemas";

function makeJsonRequest(body: unknown, ip = "127.0.0.1"): NextRequest {
  return new NextRequest("http://localhost:3000/api/analyze", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const VALID_MOCK_RAW_JSON = JSON.stringify({
  projectTitle: "Florist Website",
  projectType: "marketing_website",
  overview: "A 3-page website for a local florist.",
  requirements: [
    {
      id: "req-1",
      title: "3-page website for a local florist",
      category: "objective",
      status: "confirmed",
      polarity: "included",
      quotes: ["3-page website for a local florist"],
      explanation: "Explicitly requested by the client.",
    },
  ],
  ambiguities: [],
  missingItems: [],
  contradictions: [],
  questions: [],
  suggestions: [],
});

describe("POST /api/analyze & analyzer integration", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    resetRateLimitStore();
    process.env.LLM_PROVIDER = "gemini";
    delete process.env.GEMINI_API_KEY;
    delete process.env.ANALYZE_RATE_LIMIT_MAX;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    // Restore default gemini provider registration
    registerLLMProvider("gemini", () => {
      throw new Error("Should be re-imported or mocked per test");
    });
    vi.resetModules();
  });

  it("rejects invalid JSON, too-short text, and >10,000 char text with 400", async () => {
    const badJson = await POST(
      new NextRequest("http://localhost:3000/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{bad json",
      })
    );
    expect(badJson.status).toBe(400);

    const tooShort = await POST(makeJsonRequest({ requestText: "hi" }));
    expect(tooShort.status).toBe(400);

    const tooLong = await POST(
      makeJsonRequest({ requestText: "x".repeat(MAX_REQUEST_CHARS + 1) })
    );
    expect(tooLong.status).toBe(400);
  });

  it("returns 503 MISSING_API_KEY for custom text when no key is set", async () => {
    const { POST: freshPost } = await import("@/app/api/analyze/route");
    const res = await freshPost(
      makeJsonRequest({ requestText: "Build a custom booking portal for yoga classes." })
    );
    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.ok).toBe(false);
    expect(json.error.code).toBe("MISSING_API_KEY");
  });

  it("serves Demo Mode strictly for the 3 sample requests and rejects custom text in Demo Mode", async () => {
    const sampleRes = await POST(
      makeJsonRequest({
        requestText: SAMPLE_REQUESTS[0].text,
        preferDemo: true,
      })
    );
    expect(sampleRes.status).toBe(200);
    const sampleJson = await sampleRes.json();
    expect(sampleJson.ok).toBe(true);
    expect(sampleJson.analysis.analysisMode).toBe("demo");

    const customDemoRes = await POST(
      makeJsonRequest({
        requestText: "Build a custom SaaS dashboard.",
        preferDemo: true,
      })
    );
    expect(customDemoRes.status).toBe(400);
    const customJson = await customDemoRes.json();
    expect(customJson.ok).toBe(false);
    expect(customJson.error.code).toBe("DEMO_UNAVAILABLE_FOR_CUSTOM_TEXT");
  });

  it("processes valid mocked live provider output and verifies offsets", async () => {
    const mockProvider: LLMProvider = {
      name: "mock-gemini",
      generateStructuredAnalysis: vi.fn().mockResolvedValue(VALID_MOCK_RAW_JSON),
    };

    const text = "Build a 3-page website for a local florist.";
    const result = await analyzeClientRequest(text, { provider: mockProvider });

    expect(result.analysisMode).toBe("live");
    expect(result.providerName).toBe("mock-gemini");
    expect(result.requirements[0].status).toBe("confirmed");
    expect(result.requirements[0].evidence[0].start).toBe(8);
    expect(
      text.slice(
        result.requirements[0].evidence[0].start,
        result.requirements[0].evidence[0].end
      )
    ).toBe("3-page website for a local florist");
  });

  it("retries once on malformed JSON / invalid model output and succeeds on retry", async () => {
    const generateMock = vi
      .fn()
      .mockResolvedValueOnce("not valid json")
      .mockResolvedValueOnce(VALID_MOCK_RAW_JSON);

    const result = await analyzeClientRequest(
      "Build a 3-page website for a local florist.",
      {
        provider: {
          name: "mock-gemini",
          generateStructuredAnalysis: generateMock,
        },
      }
    );

    expect(generateMock).toHaveBeenCalledTimes(2);
    expect(result.projectTitle).toBe("Florist Website");
  });

  it("returns 502 INVALID_MODEL_OUTPUT when both attempts return invalid output", async () => {
    registerLLMProvider("gemini", () => ({
      name: "mock-gemini",
      generateStructuredAnalysis: vi.fn().mockResolvedValue('{"bad": true}'),
    }));

    const res = await POST(
      makeJsonRequest({
        requestText: "Build a 3-page website for a local florist.",
      })
    );
    expect(res.status).toBe(502);
    const json = await res.json();
    expect(json.ok).toBe(false);
    expect(json.error.code).toBe("INVALID_MODEL_OUTPUT");
    expect(json.error.retryable).toBe(true);
  });

  it("retries once on timeout and returns 504 TIMEOUT when retries are exhausted", async () => {
    const generateMock = vi.fn().mockRejectedValue(
      new ProviderError("TIMEOUT", "Timed out", {
        retryable: true,
        statusCode: 504,
      })
    );
    registerLLMProvider("gemini", () => ({
      name: "mock-gemini",
      generateStructuredAnalysis: generateMock,
    }));

    const res = await POST(
      makeJsonRequest({
        requestText: "Build a 3-page website for a local florist.",
      })
    );

    expect(generateMock).toHaveBeenCalledTimes(2);
    expect(res.status).toBe(504);
    const json = await res.json();
    expect(json.error.code).toBe("TIMEOUT");
    expect(json.error.retryable).toBe(true);
  });

  it("returns 502 PROVIDER_ERROR on upstream provider failure", async () => {
    registerLLMProvider("gemini", () => ({
      name: "mock-gemini",
      generateStructuredAnalysis: vi.fn().mockRejectedValue(
        new ProviderError("PROVIDER_ERROR", "Upstream 503", {
          retryable: true,
          statusCode: 502,
        })
      ),
    }));

    const res = await POST(
      makeJsonRequest({
        requestText: "Build a 3-page website for a local florist.",
      })
    );
    expect(res.status).toBe(502);
    const json = await res.json();
    expect(json.error.code).toBe("PROVIDER_ERROR");
  });

  it("enforces rate limiting and returns 429 RATE_LIMITED with Retry-After", async () => {
    process.env.ANALYZE_RATE_LIMIT_MAX = "2";
    const reqPayload = {
      requestText: SAMPLE_REQUESTS[0].text,
      preferDemo: true,
    };

    const r1 = await POST(makeJsonRequest(reqPayload, "10.0.0.5"));
    const r2 = await POST(makeJsonRequest(reqPayload, "10.0.0.5"));
    const r3 = await POST(makeJsonRequest(reqPayload, "10.0.0.5"));

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
    expect(r3.headers.get("Retry-After")).toBeTruthy();
    const json = await r3.json();
    expect(json.error.code).toBe("RATE_LIMITED");
  });
});
