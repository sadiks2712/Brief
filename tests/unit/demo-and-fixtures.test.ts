import { describe, expect, it } from "vitest";
import { getDemoAnalysis, SAMPLE_REQUESTS } from "@/lib/ai/demo";
import { TEST_REQUEST_FIXTURES } from "../fixtures/requests";

describe("Demo mode strictness and 10+ canonical fixtures", () => {
  it("provides at least 10 canonical test request fixtures covering all edge cases", () => {
    expect(TEST_REQUEST_FIXTURES.length).toBeGreaterThanOrEqual(10);
    expect(TEST_REQUEST_FIXTURES.some((f) => f.expects.hasExclusion)).toBe(true);
    expect(
      TEST_REQUEST_FIXTURES.filter((f) => f.expects.expectsContradiction).length
    ).toBeGreaterThanOrEqual(2);
    expect(TEST_REQUEST_FIXTURES.some((f) => f.expects.isPromptInjection)).toBe(
      true
    );
    expect(TEST_REQUEST_FIXTURES.some((f) => f.expects.isShort)).toBe(true);
  });

  it("returns validated demo output with exact source offsets for each of the 3 sample requests", () => {
    for (const sample of SAMPLE_REQUESTS) {
      const result = getDemoAnalysis(sample.text);
      expect(result).not.toBeNull();
      expect(result?.analysisMode).toBe("demo");

      for (const req of result!.requirements) {
        if (req.status === "missing") {
          expect(req.evidence).toEqual([]);
        } else {
          expect(req.evidence.length).toBeGreaterThan(0);
          for (const ev of req.evidence) {
            expect(sample.text.slice(ev.start, ev.end)).toBe(ev.quote);
          }
        }
      }
    }
  });

  it("returns null in demo mode for any custom or non-sample request", () => {
    const nonSamples = TEST_REQUEST_FIXTURES.filter((f) => !f.expects.isSample);
    expect(nonSamples.length).toBeGreaterThanOrEqual(7);

    for (const fixture of nonSamples) {
      expect(getDemoAnalysis(fixture.text)).toBeNull();
    }

    expect(
      getDemoAnalysis(`${SAMPLE_REQUESTS[0].text} Also add online payments.`)
    ).toBeNull();
  });
});
