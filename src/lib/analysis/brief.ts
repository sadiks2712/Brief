import type {
  AnalysisResult,
  BriefEntry,
  BriefSectionKey,
  ProjectBrief,
  RequirementCategory,
  RequirementItem,
} from "@/lib/validation/schemas";

const CATEGORY_TO_SECTION: Record<RequirementCategory, BriefSectionKey> = {
  objective: "objectives",
  page: "deliverables",
  deliverable: "deliverables",
  feature: "features",
  functional: "features",
  non_functional: "constraints",
  technical: "constraints",
  responsibility: "responsibilities",
  content: "responsibilities",
  deadline: "timeline",
  budget: "budget",
  acceptance_criteria: "acceptanceCriteria",
  exclusion: "exclusions",
};

function makeTbcEntry(section: BriefSectionKey, label: string): BriefEntry {
  return {
    id: `tbc-${section}`,
    text: `To be confirmed — ${label}`,
    source: "tbc",
    quotes: [],
  };
}

function isAgreedScope(req: RequirementItem): boolean {
  return req.status === "confirmed" || req.userVerified;
}

function toBriefEntry(req: RequirementItem): BriefEntry {
  return {
    id: `brief-${req.id}`,
    text: req.title,
    source: req.status === "confirmed" ? "confirmed_quote" : "user_verified",
    linkedRequirementId: req.id,
    quotes: req.evidence.map((e) => e.quote),
  };
}

/**
 * Deterministically assembles a 12-section ProjectBrief from validated analysis.
 * Core rule: Only confirmed or user-verified items enter agreed scope.
 * Excluded items go exclusively to `exclusions`.
 * User-added entries and manual edits in `existingBrief` are preserved.
 */
export function assembleBrief(
  analysis: AnalysisResult,
  existingBrief?: ProjectBrief | null
): ProjectBrief {
  const buckets: Record<BriefSectionKey, BriefEntry[]> = {
    objectives: [],
    deliverables: [],
    features: [],
    constraints: [],
    responsibilities: [],
    timeline: [],
    budget: [],
    acceptanceCriteria: [],
    exclusions: [],
    openDecisions: [],
  };

  for (const req of analysis.requirements) {
    if (!isAgreedScope(req)) {
      if (req.status === "unclear") {
        buckets.openDecisions.push({
          id: `open-${req.id}`,
          text: `${req.title} — ${req.explanation}`,
          source: "tbc",
          linkedRequirementId: req.id,
          quotes: req.evidence.map((e) => e.quote),
        });
      }
      continue;
    }

    if (req.polarity === "excluded" || req.category === "exclusion") {
      buckets.exclusions.push(toBriefEntry(req));
      continue;
    }

    const section = CATEGORY_TO_SECTION[req.category];
    buckets[section].push(toBriefEntry(req));
  }

  for (const contradiction of analysis.contradictions) {
    buckets.openDecisions.push({
      id: `open-${contradiction.id}`,
      text: `Contradiction (${contradiction.topic}): ${contradiction.question}`,
      source: "tbc",
      linkedRequirementId: contradiction.id,
      quotes: contradiction.evidence.map((e) => e.quote),
    });
  }

  for (const ambiguity of analysis.ambiguities) {
    buckets.openDecisions.push({
      id: `open-${ambiguity.id}`,
      text: `Clarify "${ambiguity.phrase}": ${ambiguity.question}`,
      source: "tbc",
      linkedRequirementId: ambiguity.linkedRequirementId ?? ambiguity.id,
      quotes: ambiguity.evidence.map((e) => e.quote),
    });
  }

  for (const missing of analysis.missingItems) {
    if (missing.relevance === "not_mentioned" && missing.priority !== "low") {
      buckets.openDecisions.push({
        id: `open-${missing.id}`,
        text: `Missing (${missing.label}): ${missing.question ?? missing.reason}`,
        source: "tbc",
        linkedRequirementId: missing.id,
        quotes: [],
      });
    }
  }

  // Merge preserved user_added entries from existingBrief
  const sectionKeys: BriefSectionKey[] = [
    "objectives",
    "deliverables",
    "features",
    "constraints",
    "responsibilities",
    "timeline",
    "budget",
    "acceptanceCriteria",
    "exclusions",
    "openDecisions",
  ];

  for (const key of sectionKeys) {
    const userAdded =
      existingBrief?.[key].filter((entry) => entry.source === "user_added") ?? [];
    buckets[key].push(...userAdded);
  }

  const tbcLabels: Record<Exclude<BriefSectionKey, "openDecisions">, string> = {
    objectives: "project objectives not yet confirmed.",
    deliverables: "specific deliverables not yet confirmed.",
    features: "feature scope not yet confirmed.",
    constraints: "technical or operational constraints not yet confirmed.",
    responsibilities: "client and team responsibilities not yet confirmed.",
    timeline: "target timeline or launch date not yet confirmed.",
    budget: "budget not yet confirmed.",
    acceptanceCriteria: "acceptance criteria not yet confirmed.",
    exclusions: "no explicit exclusions confirmed.",
  };

  for (const key of sectionKeys) {
    if (key !== "openDecisions" && buckets[key].length === 0) {
      buckets[key].push(makeTbcEntry(key, tbcLabels[key]));
    }
  }

  if (buckets.openDecisions.length === 0) {
    buckets.openDecisions.push(
      makeTbcEntry("openDecisions", "no open decisions remaining.")
    );
  }

  return {
    title:
      existingBrief?.titleSource === "user_added"
        ? existingBrief.title
        : analysis.projectTitle,
    titleSource:
      existingBrief?.titleSource === "user_added"
        ? "user_added"
        : "confirmed_quote",
    overview:
      existingBrief?.overviewSource === "user_added"
        ? existingBrief.overview
        : analysis.overview,
    overviewSource:
      existingBrief?.overviewSource === "user_added"
        ? "user_added"
        : "confirmed_quote",
    ...buckets,
    suggestions: analysis.suggestions,
  };
}
