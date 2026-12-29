import { resolveQuotesAgainstSource } from "@/lib/analysis/evidence";
import type {
  AmbiguityWarning,
  Priority,
  RawAmbiguity,
} from "@/lib/validation/schemas";

const PRIORITY_RANK: Record<Priority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function comparePriority(a: Priority, b: Priority): number {
  return PRIORITY_RANK[a] - PRIORITY_RANK[b];
}

/**
 * Resolves exact source offsets for ambiguity phrases, deduplicates,
 * and sorts by priority (high -> medium -> low).
 */
export function validateAmbiguities(
  sourceText: string,
  rawAmbiguities: RawAmbiguity[]
): AmbiguityWarning[] {
  const seen = new Set<string>();
  const validated: AmbiguityWarning[] = [];

  for (const item of rawAmbiguities) {
    const dedupKey = `${item.phrase.trim().toLowerCase()}::${item.type}`;
    if (seen.has(dedupKey)) {
      continue;
    }
    seen.add(dedupKey);

    const { evidence } = resolveQuotesAgainstSource(sourceText, [item.phrase]);

    validated.push({
      id: item.id,
      phrase: item.phrase,
      type: item.type,
      reason: item.reason,
      question: item.question,
      priority: item.priority,
      evidence,
      linkedRequirementId: item.linkedRequirementId,
    });
  }

  return validated.sort((a, b) => comparePriority(a.priority, b.priority));
}
