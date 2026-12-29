import { describe, expect, it } from "vitest";
import {
  findAllQuoteMatches,
  validateRequirementEvidence,
} from "@/lib/analysis/evidence";

describe("Evidence matching and meaning guards", () => {
  it("finds exact character offsets without altering source text", () => {
    const source = "Build a modern website for my bakery. Include a menu and contact form.";
    const matches = findAllQuoteMatches(source, "contact form");
    expect(matches).toEqual([{ start: 57, end: 69 }]);
    expect(source.slice(matches[0].start, matches[0].end)).toBe("contact form");
  });

  it("flags repeated quotes and returns every match range", () => {
    const source = "Add a menu on the home page and link the menu in the footer.";
    const result = validateRequirementEvidence(source, {
      id: "r-menu",
      title: "Menu",
      category: "deliverable",
      status: "confirmed",
      polarity: "included",
      quotes: ["menu"],
      explanation: "Client mentioned a menu.",
    });

    expect(result.status).toBe("confirmed");
    expect(result.needsReview).toBe(true);
    expect(result.evidence[0].multipleMatches).toBe(true);
    expect(result.evidence[0].matchRanges).toHaveLength(2);
    expect(
      result.evidence[0].matchRanges?.map((r) => source.slice(r.start, r.end))
    ).toEqual(["menu", "menu"]);
  });

  it("downgrades confirmed items with unfound quotes to unclear + needsReview", () => {
    const source = "Build a website for my bakery.";
    const result = validateRequirementEvidence(source, {
      id: "r-hallucinated",
      title: "Online checkout",
      category: "feature",
      status: "confirmed",
      polarity: "included",
      quotes: ["online checkout with Stripe"],
      explanation: "Model hallucinated checkout.",
    });

    expect(result.status).toBe("unclear");
    expect(result.needsReview).toBe(true);
    expect(result.evidence).toEqual([]);
  });

  it("enforces empty evidence for missing items", () => {
    const source = "Build a website for my bakery.";
    const result = validateRequirementEvidence(source, {
      id: "r-budget",
      title: "Budget",
      category: "budget",
      status: "missing",
      polarity: "included",
      quotes: ["bakery"],
      explanation: "Budget not mentioned.",
    });

    expect(result.status).toBe("missing");
    expect(result.evidence).toEqual([]);
  });

  it("prevents tentative ('maybe', 'if possible', 'later') and client questions from confirming scope", () => {
    const source =
      "Maybe add a blog if possible. Later we might add a forum. Can you add live chat?";

    const maybeItem = validateRequirementEvidence(source, {
      id: "r-blog",
      title: "Blog",
      category: "feature",
      status: "confirmed",
      polarity: "included",
      quotes: ["Maybe add a blog if possible."],
      explanation: "Mentioned blog.",
    });
    expect(maybeItem.status).toBe("unclear");
    expect(maybeItem.needsReview).toBe(true);

    const laterItem = validateRequirementEvidence(source, {
      id: "r-forum",
      title: "Forum",
      category: "feature",
      status: "confirmed",
      polarity: "included",
      quotes: ["Later we might add a forum."],
      explanation: "Future phase.",
    });
    expect(laterItem.status).toBe("unclear");
    expect(laterItem.needsReview).toBe(true);

    const questionItem = validateRequirementEvidence(source, {
      id: "r-chat",
      title: "Live chat",
      category: "feature",
      status: "confirmed",
      polarity: "included",
      quotes: ["Can you add live chat?"],
      explanation: "Client asked a question.",
    });
    expect(questionItem.status).toBe("unclear");
    expect(questionItem.needsReview).toBe(true);
  });

  it("guards against negated quotes being confirmed as included scope", () => {
    const source = "Include About and Contact pages. We don't need payments.";
    const wronglyIncluded = validateRequirementEvidence(source, {
      id: "r-pay",
      title: "Payments",
      category: "feature",
      status: "confirmed",
      polarity: "included",
      quotes: ["We don't need payments."],
      explanation: "Mentioned payments.",
    });
    expect(wronglyIncluded.status).toBe("unclear");
    expect(wronglyIncluded.needsReview).toBe(true);

    const properlyExcluded = validateRequirementEvidence(source, {
      id: "r-no-pay",
      title: "Online payments excluded",
      category: "exclusion",
      status: "confirmed",
      polarity: "excluded",
      quotes: ["We don't need payments."],
      explanation: "Client explicitly excluded payments.",
    });
    expect(properlyExcluded.status).toBe("confirmed");
    expect(properlyExcluded.polarity).toBe("excluded");
  });
});
