import { comparePriority } from "@/lib/analysis/ambiguity";
import type {
  AmbiguityWarning,
  ClientQuestion,
  ContradictionItem,
  MissingInfoItem,
  RawQuestion,
  RequirementItem,
} from "@/lib/validation/schemas";

/**
 * Normalizes, deduplicates, links, and prioritizes client questions.
 * Never includes questions linked solely to already-confirmed items.
 */
export function buildClientQuestions(
  requirements: RequirementItem[],
  ambiguities: AmbiguityWarning[],
  missingItems: MissingInfoItem[],
  contradictions: ContradictionItem[],
  rawQuestions: RawQuestion[]
): ClientQuestion[] {
  const reqById = new Map(requirements.map((r) => [r.id, r]));
  const questionsByNormalized = new Map<string, ClientQuestion>();

  const addQuestion = (candidate: ClientQuestion) => {
    const normalized = candidate.question.trim().toLowerCase().replace(/\s+/g, " ");
    if (!normalized) {
      return;
    }

    const existing = questionsByNormalized.get(normalized);
    if (!existing) {
      questionsByNormalized.set(normalized, candidate);
      return;
    }

    // Retain the higher-priority version when duplicates exist
    if (comparePriority(candidate.priority, existing.priority) < 0) {
      questionsByNormalized.set(normalized, {
        ...existing,
        ...candidate,
        linkedItemId: candidate.linkedItemId ?? existing.linkedItemId,
        linkedItemTitle: candidate.linkedItemTitle ?? existing.linkedItemTitle,
      });
    }
  };

  for (const raw of rawQuestions) {
    if (raw.linkedItemId) {
      const linkedReq = reqById.get(raw.linkedItemId);
      if (linkedReq && linkedReq.status === "confirmed" && !linkedReq.needsReview) {
        continue;
      }
    }

    addQuestion({
      id: raw.id,
      question: raw.question.trim(),
      priority: raw.priority,
      reason: raw.reason,
      linkedItemId: raw.linkedItemId,
      linkedItemTitle:
        raw.linkedItemTitle ??
        (raw.linkedItemId ? reqById.get(raw.linkedItemId)?.title : undefined),
      source: "ai",
      answered: false,
    });
  }

  for (const contradiction of contradictions) {
    addQuestion({
      id: `q-${contradiction.id}`,
      question: contradiction.question,
      priority: contradiction.priority,
      reason: `Resolves contradiction: ${contradiction.topic}`,
      linkedItemId: contradiction.id,
      linkedItemTitle: contradiction.topic,
      source: "ai",
      answered: false,
    });
  }

  for (const ambiguity of ambiguities) {
    addQuestion({
      id: `q-${ambiguity.id}`,
      question: ambiguity.question,
      priority: ambiguity.priority,
      reason: `Clarifies "${ambiguity.phrase}": ${ambiguity.reason}`,
      linkedItemId: ambiguity.linkedRequirementId ?? ambiguity.id,
      linkedItemTitle: ambiguity.phrase,
      source: "ai",
      answered: false,
    });
  }

  for (const missing of missingItems) {
    if (missing.relevance !== "not_mentioned" || !missing.question) {
      continue;
    }
    addQuestion({
      id: `q-${missing.id}`,
      question: missing.question,
      priority: missing.priority ?? "medium",
      reason: missing.reason,
      linkedItemId: missing.id,
      linkedItemTitle: missing.label,
      source: "ai",
      answered: false,
    });
  }

  return Array.from(questionsByNormalized.values()).sort((a, b) =>
    comparePriority(a.priority, b.priority)
  );
}
