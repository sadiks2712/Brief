import { validateAmbiguities } from "@/lib/analysis/ambiguity";
import { validateContradictions } from "@/lib/analysis/contradiction";
import { validateRequirementEvidence } from "@/lib/analysis/evidence";
import { validateMissingInfo } from "@/lib/analysis/missing";
import { buildClientQuestions } from "@/lib/analysis/questions";
import {
  AnalysisResultSchema,
  type AnalysisResult,
  type RawAnalysisOutput,
} from "@/lib/validation/schemas";

export interface FinalizeMeta {
  analysisMode: "live" | "demo";
  providerName?: string;
  analyzedAt?: string;
}

/**
 * Runs deterministic validation, offset resolution, contradiction/ambiguity/missing checks,
 * and question prioritization on raw LLM (or prepared demo) output.
 */
export function finalizeAnalysis(
  sourceText: string,
  raw: RawAnalysisOutput,
  meta: FinalizeMeta
): AnalysisResult {
  const requirements = raw.requirements.map((req) =>
    validateRequirementEvidence(sourceText, req)
  );
  const ambiguities = validateAmbiguities(sourceText, raw.ambiguities);
  const contradictions = validateContradictions(sourceText, raw.contradictions);
  const missingItems = validateMissingInfo(
    raw.projectType,
    requirements,
    raw.missingItems
  );
  const questions = buildClientQuestions(
    requirements,
    ambiguities,
    missingItems,
    contradictions,
    raw.questions
  );

  return AnalysisResultSchema.parse({
    projectTitle: raw.projectTitle,
    projectType: raw.projectType,
    overview: raw.overview,
    requirements,
    ambiguities,
    missingItems,
    contradictions,
    questions,
    suggestions: raw.suggestions,
    analysisMode: meta.analysisMode,
    providerName: meta.providerName,
    analyzedAt: meta.analyzedAt ?? new Date().toISOString(),
  });
}
