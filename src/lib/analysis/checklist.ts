import type {
  AnalysisResult,
  ChecklistItem,
  RequirementCategory,
} from "@/lib/validation/schemas";

const CHECKLIST_CATEGORIES = new Set<RequirementCategory>([
  "objective",
  "page",
  "deliverable",
  "feature",
  "functional",
  "acceptance_criteria",
  "technical",
]);

/**
 * Generates initial deliverables checklist items strictly from confirmed or
 * user-verified included requirements. Merges with existing items without
 * overwriting user edits or completion state.
 */
export function syncChecklistFromAnalysis(
  analysis: AnalysisResult,
  existingChecklist: ChecklistItem[] = []
): ChecklistItem[] {
  const existingByReqId = new Map(
    existingChecklist
      .filter((item) => item.linkedRequirementId)
      .map((item) => [item.linkedRequirementId!, item])
  );

  const synced: ChecklistItem[] = [];
  const seenReqIds = new Set<string>();

  for (const req of analysis.requirements) {
    const isAgreed = req.status === "confirmed" || req.userVerified;
    if (!isAgreed || req.polarity === "excluded") {
      continue;
    }
    if (!CHECKLIST_CATEGORIES.has(req.category)) {
      continue;
    }

    seenReqIds.add(req.id);
    const prev = existingByReqId.get(req.id);
    if (prev) {
      synced.push(prev);
    } else {
      synced.push({
        id: `chk-${req.id}`,
        title: req.title,
        category: req.category,
        completed: false,
        sourceQuote: req.evidence[0]?.quote,
        linkedRequirementId: req.id,
        userAdded: false,
      });
    }
  }

  for (const item of existingChecklist) {
    if (item.userAdded || !item.linkedRequirementId) {
      synced.push(item);
    } else if (!seenReqIds.has(item.linkedRequirementId) && item.completed) {
      synced.push(item);
    }
  }

  return synced;
}
