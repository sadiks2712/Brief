import type {
  AnalysisResult,
  BriefEntry,
  ProjectBrief,
} from "@/lib/validation/schemas";

function formatEntryMarkdown(entry: BriefEntry): string {
  if (entry.source === "tbc") {
    return `- *To be confirmed:* ${entry.text.replace(/^To be confirmed\s*—\s*/i, "")}`;
  }

  const tag =
    entry.source === "user_added"
      ? " [User-added]"
      : entry.source === "user_verified"
        ? " [Verified by user]"
        : "";

  const quoteSuffix =
    entry.quotes.length > 0
      ? ` — Evidence: ${entry.quotes.map((q) => `"${q}"`).join("; ")}`
      : "";

  return `- ${entry.text}${tag}${quoteSuffix}`;
}

function renderSection(title: string, entries: BriefEntry[]): string {
  const lines = entries.map(formatEntryMarkdown);
  return [`## ${title}`, ...lines, ""].join("\n");
}

export function briefToMarkdown(
  brief: ProjectBrief,
  options?: { analysisMode?: "live" | "demo"; projectName?: string }
): string {
  const headerNote =
    options?.analysisMode === "demo"
      ? "> Generated in BriefReady Demo mode (prepared sample output). Verify all items before sending.\n\n"
      : "";

  const titleLabel =
    brief.titleSource === "user_added"
      ? `${brief.title} (User-edited)`
      : brief.title;

  const overviewNote =
    brief.overviewSource === "user_added" ? " *(User-edited)*" : "";

  const sections = [
    `# ${titleLabel}`,
    "",
    headerNote + "## Overview" + overviewNote,
    brief.overview,
    "",
    renderSection("Objectives", brief.objectives),
    renderSection("Deliverables", brief.deliverables),
    renderSection("Features & Functional Scope", brief.features),
    renderSection("Technical & Project Constraints", brief.constraints),
    renderSection("Responsibilities", brief.responsibilities),
    renderSection("Timeline", brief.timeline),
    renderSection("Budget", brief.budget),
    renderSection("Acceptance Criteria", brief.acceptanceCriteria),
    renderSection("Exclusions (Out of Scope)", brief.exclusions),
    renderSection("Open Decisions & Questions", brief.openDecisions),
  ];

  if (brief.suggestions.length > 0) {
    sections.push(
      "## Optional Follow-up Suggestions (Not Confirmed Scope)",
      ...brief.suggestions.map((s) => `- ${s}`),
      ""
    );
  }

  return sections.join("\n").trim() + "\n";
}

function formatEntryPlainText(entry: BriefEntry): string {
  if (entry.source === "tbc") {
    return `- To be confirmed: ${entry.text.replace(/^To be confirmed\s*—\s*/i, "")}`;
  }
  const tag =
    entry.source === "user_added"
      ? " [User-added]"
      : entry.source === "user_verified"
        ? " [Verified by user]"
        : "";
  const quoteSuffix =
    entry.quotes.length > 0
      ? ` (Evidence: ${entry.quotes.map((q) => `"${q}"`).join("; ")})`
      : "";
  return `- ${entry.text}${tag}${quoteSuffix}`;
}

export function briefToPlainText(
  brief: ProjectBrief,
  options?: { analysisMode?: "live" | "demo" }
): string {
  const headerNote =
    options?.analysisMode === "demo"
      ? "[Demo mode — prepared sample output. Verify all items before sending.]\n\n"
      : "";

  const sectionPairs: Array<[string, BriefEntry[]]> = [
    ["OBJECTIVES", brief.objectives],
    ["DELIVERABLES", brief.deliverables],
    ["FEATURES & FUNCTIONAL SCOPE", brief.features],
    ["TECHNICAL & PROJECT CONSTRAINTS", brief.constraints],
    ["RESPONSIBILITIES", brief.responsibilities],
    ["TIMELINE", brief.timeline],
    ["BUDGET", brief.budget],
    ["ACCEPTANCE CRITERIA", brief.acceptanceCriteria],
    ["EXCLUSIONS (OUT OF SCOPE)", brief.exclusions],
    ["OPEN DECISIONS & QUESTIONS", brief.openDecisions],
  ];

  const blocks = [
    brief.title,
    "=".repeat(Math.min(60, Math.max(12, brief.title.length))),
    "",
    `${headerNote}OVERVIEW`,
    brief.overview,
    "",
    ...sectionPairs.flatMap(([title, entries]) => [
      title,
      ...entries.map(formatEntryPlainText),
      "",
    ]),
  ];

  if (brief.suggestions.length > 0) {
    blocks.push(
      "OPTIONAL FOLLOW-UP SUGGESTIONS (NOT CONFIRMED SCOPE)",
      ...brief.suggestions.map((s) => `- ${s}`),
      ""
    );
  }

  return blocks.join("\n").trim() + "\n";
}

export function briefToSummaryText(
  brief: ProjectBrief,
  analysis: AnalysisResult | null
): string {
  const confirmedCount =
    analysis?.requirements.filter((r) => r.status === "confirmed").length ?? 0;
  const unclearCount =
    analysis?.requirements.filter((r) => r.status === "unclear").length ?? 0;
  const missingCount =
    analysis?.requirements.filter((r) => r.status === "missing").length ?? 0;

  const confirmedDeliverables = [...brief.deliverables, ...brief.features]
    .filter((e) => e.source === "confirmed_quote" || e.source === "user_verified")
    .map((e) => `- ${e.text}`);

  const lines = [
    `Project Brief Summary: ${brief.title}`,
    "",
    brief.overview,
    "",
    `Scope status: ${confirmedCount} confirmed · ${unclearCount} unclear · ${missingCount} missing`,
  ];

  if (confirmedDeliverables.length > 0) {
    lines.push("", "Confirmed Deliverables & Features:", ...confirmedDeliverables);
  }

  if (analysis && analysis.questions.length > 0) {
    lines.push(
      "",
      `Open Client Questions (${analysis.questions.length}):`,
      ...analysis.questions
        .slice(0, 5)
        .map((q, i) => `${i + 1}. [${q.priority.toUpperCase()}] ${q.question}`)
    );
  }

  return lines.join("\n").trim() + "\n";
}
