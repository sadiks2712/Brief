import type {
  EvidenceItem,
  MatchRange,
  RawRequirement,
  RequirementItem,
} from "@/lib/validation/schemas";

const TENTATIVE_PATTERN =
  /\b(maybe|perhaps|possibly|if possible|later|eventually|not sure|nice to have|might|could we|would it be possible)\b/i;

const NEGATION_PATTERN =
  /\b(don't need|do not need|don't want|do not want|doesn't need|does not need|won't need|will not need|no need for|not needed|without|exclude|skip)\b/i;

/**
 * Finds all exact, non-overlapping occurrences of `quote` inside `sourceText`
 * without altering `sourceText`.
 */
export function findAllQuoteMatches(
  sourceText: string,
  quote: string
): MatchRange[] {
  if (!sourceText || !quote) {
    return [];
  }

  const ranges: MatchRange[] = [];
  let cursor = 0;

  while (cursor <= sourceText.length - quote.length) {
    const idx = sourceText.indexOf(quote, cursor);
    if (idx === -1) {
      break;
    }
    ranges.push({ start: idx, end: idx + quote.length });
    cursor = idx + quote.length;
  }

  return ranges;
}

export interface ResolvedQuotesResult {
  evidence: EvidenceItem[];
  missingQuotes: string[];
  hasRepeatedMatch: boolean;
}

/**
 * Resolves raw quote strings against unmodified `sourceText`.
 */
export function resolveQuotesAgainstSource(
  sourceText: string,
  quotes: string[]
): ResolvedQuotesResult {
  const evidence: EvidenceItem[] = [];
  const missingQuotes: string[] = [];
  let hasRepeatedMatch = false;
  const seenQuotes = new Set<string>();

  for (const rawQuote of quotes) {
    const quote = rawQuote;
    if (!quote || seenQuotes.has(quote)) {
      continue;
    }
    seenQuotes.add(quote);

    const matches = findAllQuoteMatches(sourceText, quote);
    if (matches.length === 0) {
      missingQuotes.push(quote);
      continue;
    }

    const multipleMatches = matches.length > 1;
    if (multipleMatches) {
      hasRepeatedMatch = true;
    }

    evidence.push({
      quote,
      start: matches[0].start,
      end: matches[0].end,
      multipleMatches: multipleMatches ? true : undefined,
      matchRanges: multipleMatches ? matches : undefined,
    });
  }

  return { evidence, missingQuotes, hasRepeatedMatch };
}

export function isTentativeOrQuestionQuote(quote: string): boolean {
  return TENTATIVE_PATTERN.test(quote) || quote.trim().endsWith("?");
}

export function hasNegationPhrase(quote: string): boolean {
  return NEGATION_PATTERN.test(quote);
}

/**
 * Validates a single raw requirement against exact source text and meaning rules.
 * - Missing items always have empty evidence.
 * - Confirmed items without an exact quote are downgraded to `unclear` with `needsReview: true`.
 * - Confirmed included items with tentative/question/negation quotes are downgraded to `unclear`.
 * - Repeated quotes are flagged with `needsReview: true` and all `matchRanges`.
 */
export function validateRequirementEvidence(
  sourceText: string,
  raw: RawRequirement
): RequirementItem {
  if (raw.status === "missing") {
    return {
      id: raw.id,
      title: raw.title,
      category: raw.category,
      status: "missing",
      polarity: raw.polarity,
      evidence: [],
      explanation: raw.explanation,
      needsReview: false,
      userVerified: false,
    };
  }

  const { evidence, missingQuotes, hasRepeatedMatch } =
    resolveQuotesAgainstSource(sourceText, raw.quotes);

  let status = raw.status;
  let needsReview = hasRepeatedMatch || missingQuotes.length > 0;
  const notes: string[] = [];

  if (missingQuotes.length > 0) {
    notes.push(
      `Quote not found verbatim in request (${missingQuotes.length} unverified).`
    );
  }

  if (hasRepeatedMatch) {
    notes.push(
      "Quote appears multiple times in the request; review all highlighted occurrences."
    );
  }

  if (status === "confirmed" && evidence.length === 0) {
    status = "unclear";
    needsReview = true;
    notes.push(
      "Downgraded from confirmed to unclear because no exact quote matched the request."
    );
  }

  if (status === "confirmed" && raw.polarity === "included") {
    const allTentative =
      evidence.length > 0 &&
      evidence.every((item) => isTentativeOrQuestionQuote(item.quote));
    if (allTentative) {
      status = "unclear";
      needsReview = true;
      notes.push(
        "Tentative wording or a client question cannot enter agreed scope without confirmation."
      );
    }

    const allNegated =
      evidence.length > 0 &&
      evidence.every((item) => hasNegationPhrase(item.quote));
    if (allNegated) {
      status = "unclear";
      needsReview = true;
      notes.push(
        "Negation detected in quote; confirm whether this is an exclusion rather than included scope."
      );
    }
  }

  const explanation =
    notes.length > 0 ? `${raw.explanation} (${notes.join(" ")})` : raw.explanation;

  return {
    id: raw.id,
    title: raw.title,
    category: raw.category,
    status,
    polarity: raw.polarity,
    evidence,
    explanation,
    needsReview,
    userVerified: false,
  };
}
