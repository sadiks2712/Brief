import { comparePriority } from "@/lib/analysis/ambiguity";
import { resolveQuotesAgainstSource } from "@/lib/analysis/evidence";
import type {
  ContradictionItem,
  RawContradiction,
} from "@/lib/validation/schemas";

/**
 * Validates contradictions against the original request.
 * Only contradictions with at least two exact quotes present in `sourceText`
 * are retained so ungrounded conflicts are never fabricated.
 */
export function validateContradictions(
  sourceText: string,
  rawContradictions: RawContradiction[]
): ContradictionItem[] {
  const validated: ContradictionItem[] = [];
  const seenTopics = new Set<string>();

  for (const item of rawContradictions) {
    const { evidence, hasRepeatedMatch } = resolveQuotesAgainstSource(
      sourceText,
      item.quotes
    );

    if (evidence.length < 2) {
      continue;
    }

    const topicKey = item.topic.trim().toLowerCase();
    if (seenTopics.has(topicKey)) {
      continue;
    }
    seenTopics.add(topicKey);

    validated.push({
      id: item.id,
      topic: item.topic,
      description: item.description,
      evidence,
      question: item.question,
      priority: item.priority,
      needsReview: hasRepeatedMatch,
    });
  }

  return validated.sort((a, b) => comparePriority(a.priority, b.priority));
}
