import { z } from "zod";

export const REQUIREMENT_CATEGORIES = [
  "objective",
  "page",
  "deliverable",
  "feature",
  "functional",
  "non_functional",
  "budget",
  "deadline",
  "responsibility",
  "content",
  "technical",
  "acceptance_criteria",
  "exclusion",
] as const;

export const RequirementCategorySchema = z.enum(REQUIREMENT_CATEGORIES);
export type RequirementCategory = z.infer<typeof RequirementCategorySchema>;

export const RequirementStatusSchema = z.enum(["confirmed", "unclear", "missing"]);
export type RequirementStatus = z.infer<typeof RequirementStatusSchema>;

export const RequirementPolaritySchema = z.enum(["included", "excluded"]);
export type RequirementPolarity = z.infer<typeof RequirementPolaritySchema>;

export const PrioritySchema = z.enum(["high", "medium", "low"]);
export type Priority = z.infer<typeof PrioritySchema>;

export const ProjectTypeSchema = z.enum([
  "marketing_website",
  "web_app",
  "mobile_app",
  "ecommerce",
  "other",
]);
export type ProjectType = z.infer<typeof ProjectTypeSchema>;

export const MatchRangeSchema = z.object({
  start: z.number().int().nonnegative(),
  end: z.number().int().nonnegative(),
});
export type MatchRange = z.infer<typeof MatchRangeSchema>;

export const EvidenceItemSchema = z.object({
  quote: z.string().min(1),
  start: z.number().int().nonnegative(),
  end: z.number().int().nonnegative(),
  multipleMatches: z.boolean().optional(),
  matchRanges: z.array(MatchRangeSchema).optional(),
});
export type EvidenceItem = z.infer<typeof EvidenceItemSchema>;

export const RequirementItemSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    category: RequirementCategorySchema,
    status: RequirementStatusSchema,
    polarity: RequirementPolaritySchema,
    evidence: z.array(EvidenceItemSchema),
    explanation: z.string().min(1),
    needsReview: z.boolean(),
    userVerified: z.boolean(),
  })
  .superRefine((item, ctx) => {
    if (item.status === "missing" && item.evidence.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Missing requirements must have an empty evidence list",
        path: ["evidence"],
      });
    }
    if (item.status === "confirmed" && item.evidence.length === 0 && !item.userVerified) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Confirmed requirements require at least one verified quote",
        path: ["evidence"],
      });
    }
  });
export type RequirementItem = z.infer<typeof RequirementItemSchema>;

export const AmbiguityTypeSchema = z.enum([
  "vague_quality",
  "vague_timeline",
  "vague_scope",
  "unbounded_feature",
  "undefined_metric",
  "open_responsibility",
  "other",
]);
export type AmbiguityType = z.infer<typeof AmbiguityTypeSchema>;

export const AmbiguityWarningSchema = z.object({
  id: z.string().min(1),
  phrase: z.string().min(1),
  type: AmbiguityTypeSchema,
  reason: z.string().min(1),
  question: z.string().min(1),
  priority: PrioritySchema,
  evidence: z.array(EvidenceItemSchema).default([]),
  linkedRequirementId: z.string().optional(),
});
export type AmbiguityWarning = z.infer<typeof AmbiguityWarningSchema>;

export const MISSING_TOPIC_KEYS = [
  "goal",
  "audience",
  "pages_or_screens",
  "core_functions",
  "content",
  "images",
  "budget",
  "deadline",
  "platform",
  "technical_needs",
  "hosting_and_domain",
  "maintenance",
  "revisions",
  "acceptance_criteria",
] as const;

export const MissingTopicKeySchema = z.enum(MISSING_TOPIC_KEYS);
export type MissingTopicKey = z.infer<typeof MissingTopicKeySchema>;

export const MissingRelevanceSchema = z.enum(["not_mentioned", "not_applicable"]);
export type MissingRelevance = z.infer<typeof MissingRelevanceSchema>;

export const MissingInfoItemSchema = z.object({
  id: z.string().min(1),
  topic: MissingTopicKeySchema,
  label: z.string().min(1),
  relevance: MissingRelevanceSchema,
  reason: z.string().min(1),
  question: z.string().optional(),
  priority: PrioritySchema.optional(),
});
export type MissingInfoItem = z.infer<typeof MissingInfoItemSchema>;

export const ContradictionItemSchema = z.object({
  id: z.string().min(1),
  topic: z.string().min(1),
  description: z.string().min(1),
  evidence: z.array(EvidenceItemSchema).min(2),
  question: z.string().min(1),
  priority: PrioritySchema,
  needsReview: z.boolean().default(false),
});
export type ContradictionItem = z.infer<typeof ContradictionItemSchema>;

export const ClientQuestionSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  priority: PrioritySchema,
  reason: z.string().min(1),
  linkedItemId: z.string().optional(),
  linkedItemTitle: z.string().optional(),
  source: z.enum(["ai", "user"]).default("ai"),
  answered: z.boolean().default(false),
});
export type ClientQuestion = z.infer<typeof ClientQuestionSchema>;

// Raw schema returned by the LLM (quotes only; code resolves offsets)
export const RawRequirementSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  category: RequirementCategorySchema,
  status: RequirementStatusSchema,
  polarity: RequirementPolaritySchema,
  quotes: z.array(z.string()),
  explanation: z.string().min(1),
});
export type RawRequirement = z.infer<typeof RawRequirementSchema>;

export const RawAmbiguitySchema = z.object({
  id: z.string().min(1),
  phrase: z.string().min(1),
  type: AmbiguityTypeSchema,
  reason: z.string().min(1),
  question: z.string().min(1),
  priority: PrioritySchema,
  linkedRequirementId: z.string().optional(),
});
export type RawAmbiguity = z.infer<typeof RawAmbiguitySchema>;

export const RawMissingInfoSchema = z.object({
  id: z.string().min(1),
  topic: MissingTopicKeySchema,
  label: z.string().min(1),
  relevance: MissingRelevanceSchema,
  reason: z.string().min(1),
  question: z.string().optional(),
  priority: PrioritySchema.optional(),
});
export type RawMissingInfo = z.infer<typeof RawMissingInfoSchema>;

export const RawContradictionSchema = z.object({
  id: z.string().min(1),
  topic: z.string().min(1),
  description: z.string().min(1),
  quotes: z.array(z.string().min(1)).min(2),
  question: z.string().min(1),
  priority: PrioritySchema,
});
export type RawContradiction = z.infer<typeof RawContradictionSchema>;

export const RawQuestionSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  priority: PrioritySchema,
  reason: z.string().min(1),
  linkedItemId: z.string().optional(),
  linkedItemTitle: z.string().optional(),
});
export type RawQuestion = z.infer<typeof RawQuestionSchema>;

export const RawAnalysisOutputSchema = z.object({
  projectTitle: z.string().min(1),
  projectType: ProjectTypeSchema,
  overview: z.string().min(1),
  requirements: z.array(RawRequirementSchema),
  ambiguities: z.array(RawAmbiguitySchema),
  missingItems: z.array(RawMissingInfoSchema),
  contradictions: z.array(RawContradictionSchema),
  questions: z.array(RawQuestionSchema),
  suggestions: z.array(z.string()).default([]),
});
export type RawAnalysisOutput = z.infer<typeof RawAnalysisOutputSchema>;

// Brief & Project schemas
export const BriefEntrySourceSchema = z.enum([
  "confirmed_quote",
  "user_verified",
  "user_added",
  "tbc",
  "ai_suggestion",
]);
export type BriefEntrySource = z.infer<typeof BriefEntrySourceSchema>;

export const BriefEntrySchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  source: BriefEntrySourceSchema,
  linkedRequirementId: z.string().optional(),
  quotes: z.array(z.string()).default([]),
});
export type BriefEntry = z.infer<typeof BriefEntrySchema>;

export const BriefSectionKeySchema = z.enum([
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
]);
export type BriefSectionKey = z.infer<typeof BriefSectionKeySchema>;

export const ProjectBriefSchema = z.object({
  title: z.string().min(1),
  titleSource: BriefEntrySourceSchema.default("confirmed_quote"),
  overview: z.string().min(1),
  overviewSource: BriefEntrySourceSchema.default("confirmed_quote"),
  objectives: z.array(BriefEntrySchema),
  deliverables: z.array(BriefEntrySchema),
  features: z.array(BriefEntrySchema),
  constraints: z.array(BriefEntrySchema),
  responsibilities: z.array(BriefEntrySchema),
  timeline: z.array(BriefEntrySchema),
  budget: z.array(BriefEntrySchema),
  acceptanceCriteria: z.array(BriefEntrySchema),
  exclusions: z.array(BriefEntrySchema),
  openDecisions: z.array(BriefEntrySchema),
  suggestions: z.array(z.string()).default([]),
});
export type ProjectBrief = z.infer<typeof ProjectBriefSchema>;

export const AnalysisResultSchema = z.object({
  projectTitle: z.string().min(1),
  projectType: ProjectTypeSchema,
  overview: z.string().min(1),
  requirements: z.array(RequirementItemSchema),
  ambiguities: z.array(AmbiguityWarningSchema),
  missingItems: z.array(MissingInfoItemSchema),
  contradictions: z.array(ContradictionItemSchema),
  questions: z.array(ClientQuestionSchema),
  suggestions: z.array(z.string()).default([]),
  analysisMode: z.enum(["live", "demo"]).default("live"),
  providerName: z.string().optional(),
  analyzedAt: z.string(),
});
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;

export const ChecklistItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  category: RequirementCategorySchema,
  completed: z.boolean().default(false),
  sourceQuote: z.string().optional(),
  linkedRequirementId: z.string().optional(),
  userAdded: z.boolean().default(false),
});
export type ChecklistItem = z.infer<typeof ChecklistItemSchema>;

export const AnalysisStatusSchema = z.enum([
  "draft",
  "analysing",
  "analysed",
  "failed",
]);
export type AnalysisStatus = z.infer<typeof AnalysisStatusSchema>;

export const ProjectAnalysisErrorSchema = z.object({
  message: z.string(),
  retryable: z.boolean().default(true),
});
export type ProjectAnalysisError = z.infer<typeof ProjectAnalysisErrorSchema>;

export const ProjectRecordV1Schema = z.object({
  version: z.literal(1),
  id: z.string().min(1),
  name: z.string().min(1),
  requestText: z.string(),
  analysis: AnalysisResultSchema.nullable(),
  brief: ProjectBriefSchema.nullable(),
  checklist: z.array(ChecklistItemSchema).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ProjectRecordV1 = z.infer<typeof ProjectRecordV1Schema>;

export const ProjectRecordV2Schema = z.object({
  version: z.literal(2),
  id: z.string().min(1),
  name: z.string().trim().min(1),
  requestText: z.string(),
  analysisStatus: AnalysisStatusSchema,
  analysisError: ProjectAnalysisErrorSchema.nullable().default(null),
  analysis: AnalysisResultSchema.nullable(),
  brief: ProjectBriefSchema.nullable(),
  checklist: z.array(ChecklistItemSchema).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ProjectRecordV2 = z.infer<typeof ProjectRecordV2Schema>;

export const ProjectRecordSchema = ProjectRecordV2Schema;
export type ProjectRecord = ProjectRecordV2;

export const AnyProjectRecordSchema = z.union([
  ProjectRecordV2Schema,
  ProjectRecordV1Schema,
]);
export type AnyProjectRecord = z.infer<typeof AnyProjectRecordSchema>;

export const ProjectHistoryEnvelopeSchema = z.object({
  version: z.literal(1),
  projects: z.array(AnyProjectRecordSchema),
});
export type ProjectHistoryEnvelope = z.infer<typeof ProjectHistoryEnvelopeSchema>;

export const ProjectWorkspaceStoreSchema = z.object({
  version: z.literal(2),
  activeProjectId: z.string().nullable(),
  revision: z.number().int().nonnegative().default(0),
  updatedAt: z.string(),
  projects: z.array(ProjectRecordV2Schema),
});
export type ProjectWorkspaceStore = z.infer<typeof ProjectWorkspaceStoreSchema>;

export const BriefReadyBackupSchema = z.object({
  format: z.literal("briefready-backup"),
  version: z.union([z.literal(1), z.literal(2)]),
  exportedAt: z.string(),
  currentProject: AnyProjectRecordSchema.nullable(),
  history: z.array(AnyProjectRecordSchema).default([]),
});
export type BriefReadyBackup = z.infer<typeof BriefReadyBackupSchema>;

// API Input & Output Schemas
export const MAX_REQUEST_CHARS = 10_000;
export const MIN_REQUEST_CHARS = 3;

export const AnalyzeApiRequestSchema = z.object({
  requestText: z
    .string()
    .transform((val) => val)
    .refine((val) => val.trim().length >= MIN_REQUEST_CHARS, {
      message: `Please enter at least ${MIN_REQUEST_CHARS} characters of client request text.`,
    })
    .refine((val) => val.length <= MAX_REQUEST_CHARS, {
      message: `Request text must be ${MAX_REQUEST_CHARS.toLocaleString()} characters or fewer.`,
    }),
  preferDemo: z.boolean().optional(),
});
export type AnalyzeApiRequest = z.infer<typeof AnalyzeApiRequestSchema>;

export const AnalyzeApiErrorCodeSchema = z.enum([
  "VALIDATION_ERROR",
  "MISSING_API_KEY",
  "DEMO_UNAVAILABLE_FOR_CUSTOM_TEXT",
  "RATE_LIMITED",
  "TIMEOUT",
  "PROVIDER_ERROR",
  "INVALID_MODEL_OUTPUT",
]);
export type AnalyzeApiErrorCode = z.infer<typeof AnalyzeApiErrorCodeSchema>;

export const AnalyzeApiResponseSchema = z.discriminatedUnion("ok", [
  z.object({
    ok: z.literal(true),
    analysis: AnalysisResultSchema,
  }),
  z.object({
    ok: z.literal(false),
    error: z.object({
      code: AnalyzeApiErrorCodeSchema,
      message: z.string(),
      retryable: z.boolean(),
    }),
  }),
]);
export type AnalyzeApiResponse = z.infer<typeof AnalyzeApiResponseSchema>;
