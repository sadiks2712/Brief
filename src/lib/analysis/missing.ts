import { comparePriority } from "@/lib/analysis/ambiguity";
import type {
  MissingInfoItem,
  MissingTopicKey,
  Priority,
  ProjectType,
  RawMissingInfo,
  RequirementCategory,
  RequirementItem,
} from "@/lib/validation/schemas";

interface TopicDefinition {
  topic: MissingTopicKey;
  label: string;
  defaultPriority: Priority;
  defaultQuestion: string;
  relevantFor: ProjectType[] | "all";
  notApplicableReason: string;
  coveredByCategories: RequirementCategory[];
}

export const DISCOVERY_TOPICS: TopicDefinition[] = [
  {
    topic: "goal",
    label: "Business Goal & Success Outcome",
    defaultPriority: "high",
    defaultQuestion: "What primary business or user outcome should this project achieve?",
    relevantFor: "all",
    notApplicableReason: "Always relevant.",
    coveredByCategories: ["objective"],
  },
  {
    topic: "audience",
    label: "Target Audience",
    defaultPriority: "medium",
    defaultQuestion: "Who are the primary users or customers for this product?",
    relevantFor: "all",
    notApplicableReason: "Always relevant.",
    coveredByCategories: [],
  },
  {
    topic: "pages_or_screens",
    label: "Pages or Screens",
    defaultPriority: "high",
    defaultQuestion: "Which specific pages or app screens need to be included?",
    relevantFor: "all",
    notApplicableReason: "Always relevant.",
    coveredByCategories: ["page"],
  },
  {
    topic: "core_functions",
    label: "Core Functions & Flows",
    defaultPriority: "high",
    defaultQuestion: "What core actions must users and admins be able to complete?",
    relevantFor: "all",
    notApplicableReason: "Always relevant.",
    coveredByCategories: ["feature", "functional"],
  },
  {
    topic: "content",
    label: "Copy & Content Ownership",
    defaultPriority: "medium",
    defaultQuestion: "Who is responsible for writing and supplying the final text content?",
    relevantFor: "all",
    notApplicableReason: "Always relevant.",
    coveredByCategories: ["content", "responsibility"],
  },
  {
    topic: "images",
    label: "Images & Brand Assets",
    defaultPriority: "medium",
    defaultQuestion: "Will you provide photography, logos, and brand assets, or do they need to be sourced?",
    relevantFor: ["marketing_website", "ecommerce", "mobile_app", "web_app"],
    notApplicableReason: "Visual assets may not be applicable for non-visual or backend-only deliverables.",
    coveredByCategories: ["content"],
  },
  {
    topic: "budget",
    label: "Budget Range",
    defaultPriority: "high",
    defaultQuestion: "What budget range or cap are you working within?",
    relevantFor: "all",
    notApplicableReason: "Always relevant.",
    coveredByCategories: ["budget"],
  },
  {
    topic: "deadline",
    label: "Target Launch Date / Deadline",
    defaultPriority: "high",
    defaultQuestion: "What exact date do you need the project launched or delivered?",
    relevantFor: "all",
    notApplicableReason: "Always relevant.",
    coveredByCategories: ["deadline"],
  },
  {
    topic: "platform",
    label: "Target Platform & Devices",
    defaultPriority: "high",
    defaultQuestion: "Which platforms or devices must be supported (web browsers, iOS, Android)?",
    relevantFor: ["mobile_app", "web_app", "ecommerce", "marketing_website"],
    notApplicableReason: "Platform selection is not applicable for this project type.",
    coveredByCategories: ["technical"],
  },
  {
    topic: "technical_needs",
    label: "Technical & Integration Needs",
    defaultPriority: "medium",
    defaultQuestion: "Are there specific tech stacks, APIs, payment gateways, or third-party integrations required?",
    relevantFor: "all",
    notApplicableReason: "Always relevant.",
    coveredByCategories: ["technical", "non_functional"],
  },
  {
    topic: "hosting_and_domain",
    label: "Hosting & Domain",
    defaultPriority: "medium",
    defaultQuestion: "Do you already have a domain name and hosting provider, or should setup be included?",
    relevantFor: ["marketing_website", "web_app", "ecommerce"],
    notApplicableReason: "Traditional web hosting and domain setup is not applicable to standalone mobile app stores unless a web backend is required.",
    coveredByCategories: ["technical", "responsibility"],
  },
  {
    topic: "maintenance",
    label: "Post-Launch Maintenance",
    defaultPriority: "low",
    defaultQuestion: "Do you expect ongoing maintenance or support after launch?",
    relevantFor: "all",
    notApplicableReason: "Always relevant.",
    coveredByCategories: ["deliverable", "responsibility"],
  },
  {
    topic: "revisions",
    label: "Review & Revision Rounds",
    defaultPriority: "low",
    defaultQuestion: "How many feedback and revision rounds should be included in the scope?",
    relevantFor: "all",
    notApplicableReason: "Always relevant.",
    coveredByCategories: ["acceptance_criteria", "deliverable"],
  },
  {
    topic: "acceptance_criteria",
    label: "Acceptance Criteria",
    defaultPriority: "medium",
    defaultQuestion: "How will you test and sign off that each deliverable is complete?",
    relevantFor: "all",
    notApplicableReason: "Always relevant.",
    coveredByCategories: ["acceptance_criteria"],
  },
];

function isTopicRelevant(def: TopicDefinition, projectType: ProjectType): boolean {
  if (def.relevantFor === "all") {
    return true;
  }
  return def.relevantFor.includes(projectType);
}

/**
 * Reconciles AI-detected missing information against confirmed requirements
 * and project type relevance, keeping `not_mentioned` separate from `not_applicable`.
 */
export function validateMissingInfo(
  projectType: ProjectType,
  requirements: RequirementItem[],
  rawMissing: RawMissingInfo[]
): MissingInfoItem[] {
  const rawByTopic = new Map<MissingTopicKey, RawMissingInfo>();
  for (const item of rawMissing) {
    if (!rawByTopic.has(item.topic)) {
      rawByTopic.set(item.topic, item);
    }
  }

  const confirmedCategories = new Set(
    requirements
      .filter((r) => r.status === "confirmed")
      .map((r) => r.category)
  );

  const missingRequirements = requirements.filter((r) => r.status === "missing");

  const results: MissingInfoItem[] = [];

  for (const def of DISCOVERY_TOPICS) {
    const raw = rawByTopic.get(def.topic);
    const relevantByType = isTopicRelevant(def, projectType);

    // If the model marked it not_applicable, keep it only as not_applicable
    if (raw?.relevance === "not_applicable" || !relevantByType) {
      results.push({
        id: raw?.id ?? `missing-${def.topic}`,
        topic: def.topic,
        label: raw?.label ?? def.label,
        relevance: "not_applicable",
        reason: raw?.reason ?? def.notApplicableReason,
      });
      continue;
    }

    // Do not report as missing if at least one confirmed requirement already covers this category
    // AND the model did not explicitly flag it missing due to remaining gaps.
    const hasConfirmedCoverage = def.coveredByCategories.some((cat) =>
      confirmedCategories.has(cat)
    );
    const explicitlyMissingReq = missingRequirements.some((r) =>
      def.coveredByCategories.includes(r.category)
    );

    if (hasConfirmedCoverage && !raw && !explicitlyMissingReq) {
      continue;
    }

    if (raw) {
      results.push({
        id: raw.id,
        topic: def.topic,
        label: raw.label,
        relevance: "not_mentioned",
        reason: raw.reason,
        question: raw.question ?? def.defaultQuestion,
        priority: raw.priority ?? def.defaultPriority,
      });
    } else if (!hasConfirmedCoverage) {
      results.push({
        id: `missing-${def.topic}`,
        topic: def.topic,
        label: def.label,
        relevance: "not_mentioned",
        reason: `${def.label} was not specified in the client request.`,
        question: def.defaultQuestion,
        priority: def.defaultPriority,
      });
    }
  }

  return results.sort((a, b) => {
    if (a.relevance !== b.relevance) {
      return a.relevance === "not_mentioned" ? -1 : 1;
    }
    return comparePriority(a.priority ?? "low", b.priority ?? "low");
  });
}
