import { describe, expect, it } from "vitest";
import { getDemoAnalysis, SAMPLE_REQUESTS } from "@/lib/ai/demo";
import { assembleBrief } from "@/lib/analysis/brief";
import { briefToMarkdown } from "@/lib/export/markdown";

describe("Markdown export", () => {
  it("exports all 12 sections, evidence quotes, TBC markers, and user-added tags", () => {
    const analysis = getDemoAnalysis(SAMPLE_REQUESTS[0].text)!;
    const brief = assembleBrief(analysis);
    brief.constraints.push({
      id: "user-1",
      text: "Must support mobile screens",
      source: "user_added",
      quotes: [],
    });

    const md = briefToMarkdown(brief, { analysisMode: "demo" });

    expect(md).toContain("# Bakery Website");
    expect(md).toContain("Demo mode");
    expect(md).toContain("## Overview");
    expect(md).toContain("## Objectives");
    expect(md).toContain("## Deliverables");
    expect(md).toContain("## Features & Functional Scope");
    expect(md).toContain("## Technical & Project Constraints");
    expect(md).toContain("## Responsibilities");
    expect(md).toContain("## Timeline");
    expect(md).toContain("## Budget");
    expect(md).toContain("## Acceptance Criteria");
    expect(md).toContain("## Exclusions (Out of Scope)");
    expect(md).toContain("## Open Decisions & Questions");
    expect(md).toContain('Evidence: "contact form"');
    expect(md).toContain("Must support mobile screens [User-added]");
    expect(md).toContain("*To be confirmed:*");
  });
});
