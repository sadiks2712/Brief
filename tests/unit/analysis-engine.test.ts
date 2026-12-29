import { describe, expect, it } from "vitest";
import { assembleBrief } from "@/lib/analysis/brief";
import { validateContradictions } from "@/lib/analysis/contradiction";
import { finalizeAnalysis } from "@/lib/analysis/finalize";
import { validateMissingInfo } from "@/lib/analysis/missing";
import { buildClientQuestions } from "@/lib/analysis/questions";
import {
  applyReanalysisPreservingEdits,
  computeReanalysisDiff,
  revalidateAnalysisAgainstText,
} from "@/lib/analysis/reanalyze";
import type { ProjectBrief, RawAnalysisOutput } from "@/lib/validation/schemas";

describe("Analysis engine: contradictions, missing, questions, brief, and reanalysis", () => {
  it("retains only contradictions backed by at least two exact quotes", () => {
    const source =
      "Keep it a simple 2-page site. Include Home, About, Pricing, Blog, and Contact pages.";
    const valid = validateContradictions(source, [
      {
        id: "con-pages",
        topic: "Page count",
        description: "Says 2 pages but lists 5 pages.",
        quotes: [
          "simple 2-page site",
          "Home, About, Pricing, Blog, and Contact pages",
        ],
        question: "Do you want 2 pages or all 5 listed pages?",
        priority: "high",
      },
      {
        id: "con-fake",
        topic: "Hallucinated budget conflict",
        description: "Model hallucinated second quote.",
        quotes: ["simple 2-page site", "$50,000 budget"],
        question: "What is the budget?",
        priority: "high",
      },
    ]);

    expect(valid).toHaveLength(1);
    expect(valid[0].id).toBe("con-pages");
    expect(valid[0].evidence).toHaveLength(2);
  });

  it("separates not_mentioned from not_applicable and skips confirmed categories", () => {
    const missing = validateMissingInfo(
      "mobile_app",
      [
        {
          id: "r1",
          title: "Launch budget $5k",
          category: "budget",
          status: "confirmed",
          polarity: "included",
          evidence: [{ quote: "$5k", start: 0, end: 3 }],
          explanation: "Budget confirmed.",
          needsReview: false,
          userVerified: false,
        },
      ],
      [
        {
          id: "m-host",
          topic: "hosting_and_domain",
          label: "Web Hosting",
          relevance: "not_applicable",
          reason: "Native mobile app only.",
        },
      ]
    );

    const budgetItem = missing.find((m) => m.topic === "budget");
    const hostingItem = missing.find((m) => m.topic === "hosting_and_domain");
    const deadlineItem = missing.find((m) => m.topic === "deadline");

    expect(budgetItem).toBeUndefined();
    expect(hostingItem?.relevance).toBe("not_applicable");
    expect(deadlineItem?.relevance).toBe("not_mentioned");
  });

  it("sorts client questions by priority, deduplicates, and omits answered confirmed links", () => {
    const questions = buildClientQuestions(
      [
        {
          id: "req-confirmed",
          title: "Contact form",
          category: "feature",
          status: "confirmed",
          polarity: "included",
          evidence: [{ quote: "contact form", start: 0, end: 12 }],
          explanation: "Confirmed.",
          needsReview: false,
          userVerified: false,
        },
      ],
      [],
      [
        {
          id: "m-budget",
          topic: "budget",
          label: "Budget",
          relevance: "not_mentioned",
          reason: "No budget.",
          question: "What is your budget?",
          priority: "high",
        },
      ],
      [],
      [
        {
          id: "q-answered",
          question: "Do you want a contact form?",
          priority: "high",
          reason: "Already answered",
          linkedItemId: "req-confirmed",
        },
        {
          id: "q-low",
          question: "Any color preference?",
          priority: "low",
          reason: "Style",
        },
        {
          id: "q-dup",
          question: "What is your budget?",
          priority: "medium",
          reason: "Duplicate",
        },
      ]
    );

    expect(questions.map((q) => q.question)).toEqual([
      "What is your budget?",
      "Any color preference?",
    ]);
    expect(questions[0].priority).toBe("high");
    expect(questions[1].priority).toBe("low");
  });

  it("assembles brief using only confirmed/userVerified scope, puts exclusions separately, and marks TBC", () => {
    const source =
      "Build a portfolio site. Include a gallery. We don't need payments. Maybe add a blog.";
    const raw: RawAnalysisOutput = {
      projectTitle: "Portfolio Site",
      projectType: "marketing_website",
      overview: "A portfolio website with a gallery and no payments.",
      requirements: [
        {
          id: "r1",
          title: "Gallery",
          category: "feature",
          status: "confirmed",
          polarity: "included",
          quotes: ["gallery"],
          explanation: "Confirmed gallery.",
        },
        {
          id: "r2",
          title: "Blog",
          category: "feature",
          status: "unclear",
          polarity: "included",
          quotes: ["Maybe add a blog."],
          explanation: "Tentative.",
        },
        {
          id: "r3",
          title: "Payments excluded",
          category: "feature",
          status: "confirmed",
          polarity: "excluded",
          quotes: ["We don't need payments."],
          explanation: "Explicitly excluded.",
        },
      ],
      ambiguities: [],
      missingItems: [],
      contradictions: [],
      questions: [],
      suggestions: [],
    };

    const analysis = finalizeAnalysis(source, raw, { analysisMode: "live" });
    const brief = assembleBrief(analysis);

    expect(brief.features.map((e) => e.text)).toEqual(["Gallery"]);
    expect(brief.exclusions.map((e) => e.text)).toEqual(["Payments excluded"]);
    expect(brief.budget[0].source).toBe("tbc");
    expect(brief.budget[0].text).toContain("To be confirmed");
    expect(brief.openDecisions.some((e) => e.text.includes("Blog"))).toBe(true);
  });

  it("preserves user-added brief entries and revalidates quotes on text changes", () => {
    const originalSource = "Build a bakery site with a menu and contact form.";
    const raw: RawAnalysisOutput = {
      projectTitle: "Bakery Site",
      projectType: "marketing_website",
      overview: "Bakery website.",
      requirements: [
        {
          id: "r1",
          title: "Menu",
          category: "deliverable",
          status: "confirmed",
          polarity: "included",
          quotes: ["menu"],
          explanation: "Menu requested.",
        },
        {
          id: "r2",
          title: "Contact form",
          category: "feature",
          status: "confirmed",
          polarity: "included",
          quotes: ["contact form"],
          explanation: "Contact form requested.",
        },
      ],
      ambiguities: [],
      missingItems: [],
      contradictions: [],
      questions: [],
      suggestions: [],
    };

    const analysis = finalizeAnalysis(originalSource, raw, { analysisMode: "live" });
    analysis.requirements[0].userVerified = true;

    const existingBrief: ProjectBrief = assembleBrief(analysis);
    existingBrief.title = "Custom Bakery Scope";
    existingBrief.titleSource = "user_added";
    existingBrief.constraints.push({
      id: "user-c1",
      text: "WCAG AA accessible",
      source: "user_added",
      quotes: [],
    });

    const editedText = "Build a bakery site with a menu.";
    const revalidated = revalidateAnalysisAgainstText(analysis, editedText);

    const menuReq = revalidated.requirements.find((r) => r.id === "r1");
    const contactReq = revalidated.requirements.find((r) => r.id === "r2");
    expect(menuReq?.status).toBe("confirmed");
    expect(menuReq?.userVerified).toBe(true);
    expect(contactReq?.status).toBe("unclear");
    expect(contactReq?.needsReview).toBe(true);

    const nextRaw: RawAnalysisOutput = {
      ...raw,
      requirements: [
        raw.requirements[0],
        {
          id: "r3",
          title: "Opening hours",
          category: "deliverable",
          status: "confirmed",
          polarity: "included",
          quotes: ["bakery site"],
          explanation: "Implied showcase.",
        },
      ],
    };
    const nextAnalysis = finalizeAnalysis(editedText, nextRaw, {
      analysisMode: "live",
    });

    const diff = computeReanalysisDiff(analysis, nextAnalysis);
    expect(diff.added.map((r) => r.title)).toEqual(["Opening hours"]);
    expect(diff.removed.map((r) => r.title)).toEqual(["Contact form"]);

    const merged = applyReanalysisPreservingEdits(
      analysis,
      nextAnalysis,
      existingBrief
    );
    expect(merged.brief.title).toBe("Custom Bakery Scope");
    expect(
      merged.brief.constraints.some(
        (c) => c.source === "user_added" && c.text === "WCAG AA accessible"
      )
    ).toBe(true);
    expect(
      merged.analysis.requirements.find((r) => r.title === "Menu")?.userVerified
    ).toBe(true);
  });
});
