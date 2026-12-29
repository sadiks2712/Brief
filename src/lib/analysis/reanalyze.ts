import { resolveQuotesAgainstSource } from "@/lib/analysis/evidence";
import { assembleBrief } from "@/lib/analysis/brief";
import type {
  AnalysisResult,
  ProjectBrief,
  RequirementItem,
} from "@/lib/validation/schemas";

export interface ReanalysisDiff {
  added: RequirementItem[];
  changed: Array<{ previous: RequirementItem; next: RequirementItem }>;
  removed: RequirementItem[];
}

/**
 * Revalidates existing requirements and ambiguities when the user edits `requestText`.
 * Any previously matched quote that no longer exists in `updatedText` is marked
 * `unclear` with `needsReview: true` and `userVerified: false`.
 */
export function revalidateAnalysisAgainstText(
  analysis: AnalysisResult,
  updatedText: string
): AnalysisResult {
  const requirements: RequirementItem[] = analysis.requirements.map((req) => {
    if (req.status === "missing") {
      return req;
    }

    const quotes = req.evidence.map((e) => e.quote);
    const { evidence, missingQuotes, hasRepeatedMatch } =
      resolveQuotesAgainstSource(updatedText, quotes);

    const quoteLost = evidence.length === 0 || missingQuotes.length > 0;

    return {
      ...req,
      status: quoteLost && req.status === "confirmed" ? "unclear" : req.status,
      evidence,
      needsReview: req.needsReview || quoteLost || hasRepeatedMatch,
      userVerified: quoteLost ? false : req.userVerified,
      explanation: quoteLost
        ? `${req.explanation} (Source text changed; re-verify quote.)`
        : req.explanation,
    };
  });

  const ambiguities = analysis.ambiguities.map((amb) => {
    const { evidence } = resolveQuotesAgainstSource(updatedText, [amb.phrase]);
    return { ...amb, evidence };
  });

  const contradictions = analysis.contradictions.flatMap((con) => {
    const { evidence, hasRepeatedMatch } = resolveQuotesAgainstSource(
      updatedText,
      con.evidence.map((e) => e.quote)
    );
    if (evidence.length < 2) {
      return [];
    }
    return [{ ...con, evidence, needsReview: hasRepeatedMatch }];
  });

  return {
    ...analysis,
    requirements,
    ambiguities,
    contradictions,
  };
}

/**
 * Computes a diff between a previous AnalysisResult and a newly returned AnalysisResult
 * using normalized requirement titles so the user can review changes without losing edits.
 */
export function computeReanalysisDiff(
  previous: AnalysisResult,
  next: AnalysisResult
): ReanalysisDiff {
  const norm = (title: string) => title.trim().toLowerCase();
  const prevByTitle = new Map(previous.requirements.map((r) => [norm(r.title), r]));
  const nextByTitle = new Map(next.requirements.map((r) => [norm(r.title), r]));

  const added: RequirementItem[] = [];
  const changed: Array<{ previous: RequirementItem; next: RequirementItem }> = [];
  const removed: RequirementItem[] = [];

  for (const item of next.requirements) {
    const prev = prevByTitle.get(norm(item.title));
    if (!prev) {
      added.push(item);
    } else if (
      prev.status !== item.status ||
      prev.polarity !== item.polarity ||
      prev.explanation !== item.explanation
    ) {
      changed.push({ previous: prev, next: item });
    }
  }

  for (const prev of previous.requirements) {
    if (!nextByTitle.has(norm(prev.title))) {
      removed.push(prev);
    }
  }

  return { added, changed, removed };
}

/**
 * Applies an accepted reanalysis while preserving user verification flags on matching
 * verified quotes and keeping all user-added brief content intact.
 */
export function applyReanalysisPreservingEdits(
  previousAnalysis: AnalysisResult,
  nextAnalysis: AnalysisResult,
  existingBrief: ProjectBrief | null
): { analysis: AnalysisResult; brief: ProjectBrief } {
  const prevVerifiedByTitle = new Map(
    previousAnalysis.requirements
      .filter((r) => r.userVerified)
      .map((r) => [r.title.trim().toLowerCase(), r])
  );

  const mergedRequirements = nextAnalysis.requirements.map((req) => {
    const prev = prevVerifiedByTitle.get(req.title.trim().toLowerCase());
    if (!prev) {
      return req;
    }
    const prevQuotes = new Set(prev.evidence.map((e) => e.quote));
    const stillMatches =
      req.evidence.length > 0 && req.evidence.some((e) => prevQuotes.has(e.quote));
    return stillMatches ? { ...req, userVerified: true } : req;
  });

  const mergedAnalysis: AnalysisResult = {
    ...nextAnalysis,
    requirements: mergedRequirements,
  };

  return {
    analysis: mergedAnalysis,
    brief: assembleBrief(mergedAnalysis, existingBrief),
  };
}
