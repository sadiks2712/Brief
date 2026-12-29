import { describe, expect, it } from "vitest";
import {
  AnalyzeApiRequestSchema,
  ContradictionItemSchema,
  MAX_REQUEST_CHARS,
  ProjectRecordSchema,
  ProjectRecordV1Schema,
  RequirementItemSchema,
} from "@/lib/validation/schemas";

describe("Validation schemas", () => {
  it("enforces request length bounds (3..10,000 chars)", () => {
    expect(AnalyzeApiRequestSchema.safeParse({ requestText: "hi" }).success).toBe(false);
    expect(
      AnalyzeApiRequestSchema.safeParse({ requestText: "   " }).success
    ).toBe(false);
    expect(
      AnalyzeApiRequestSchema.safeParse({
        requestText: "a".repeat(MAX_REQUEST_CHARS + 1),
      }).success
    ).toBe(false);
    expect(
      AnalyzeApiRequestSchema.safeParse({
        requestText: "Build a bakery website.",
      }).success
    ).toBe(true);
  });

  it("rejects confirmed requirements without evidence unless userVerified", () => {
    const unverifiedEmpty = RequirementItemSchema.safeParse({
      id: "r1",
      title: "Contact form",
      category: "feature",
      status: "confirmed",
      polarity: "included",
      evidence: [],
      explanation: "Needed",
      needsReview: false,
      userVerified: false,
    });
    expect(unverifiedEmpty.success).toBe(false);

    const missingWithEvidence = RequirementItemSchema.safeParse({
      id: "r2",
      title: "Budget",
      category: "budget",
      status: "missing",
      polarity: "included",
      evidence: [{ quote: "budget", start: 0, end: 6 }],
      explanation: "Not mentioned",
      needsReview: false,
      userVerified: false,
    });
    expect(missingWithEvidence.success).toBe(false);
  });

  it("requires at least two evidence items on contradictions", () => {
    const oneQuote = ContradictionItemSchema.safeParse({
      id: "c1",
      topic: "Page count",
      description: "Conflict",
      evidence: [{ quote: "2 pages", start: 0, end: 7 }],
      question: "How many pages?",
      priority: "high",
    });
    expect(oneQuote.success).toBe(false);
  });

  it("validates versioned ProjectRecord v1 and v2", () => {
    const validV1 = ProjectRecordV1Schema.safeParse({
      version: 1,
      id: "proj-1",
      name: "Bakery Brief",
      requestText: "Build a bakery website.",
      analysis: null,
      brief: null,
      checklist: [],
      createdAt: "2026-12-29T09:00:00.000Z",
      updatedAt: "2026-12-29T09:00:00.000Z",
    });
    expect(validV1.success).toBe(true);

    const validV2 = ProjectRecordSchema.safeParse({
      version: 2,
      id: "proj-2",
      name: "Bakery Brief v2",
      requestText: "Build a bakery website.",
      analysisStatus: "draft",
      analysisError: null,
      analysis: null,
      brief: null,
      checklist: [],
      createdAt: "2026-12-29T09:00:00.000Z",
      updatedAt: "2026-12-29T09:00:00.000Z",
    });
    expect(validV2.success).toBe(true);
  });
});
