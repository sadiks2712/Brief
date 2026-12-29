import type {
  AnalysisResult,
  BriefEntry,
  BriefSectionKey,
  ChecklistItem,
  ProjectBrief,
} from "@/lib/validation/schemas";

interface PrintableBriefProps {
  brief: ProjectBrief;
  analysis: AnalysisResult | null;
  checklist: ChecklistItem[];
}

const PRINT_SECTIONS: Array<{ key: BriefSectionKey; label: string }> = [
  { key: "objectives", label: "Objectives" },
  { key: "deliverables", label: "Deliverables" },
  { key: "features", label: "Features & Functional Scope" },
  { key: "constraints", label: "Technical & Scope Constraints" },
  { key: "responsibilities", label: "Responsibilities" },
  { key: "timeline", label: "Timeline" },
  { key: "budget", label: "Budget" },
  { key: "acceptanceCriteria", label: "Acceptance Criteria" },
  { key: "exclusions", label: "Exclusions (Out of Scope)" },
  { key: "openDecisions", label: "Open Decisions" },
];

function formatSourceTag(source: BriefEntry["source"]): string {
  if (source === "confirmed_quote") return "Client quote";
  if (source === "user_verified") return "Verified by user";
  if (source === "user_added") return "User-added";
  if (source === "ai_suggestion") return "AI suggestion";
  return "To be confirmed";
}

export function PrintableBrief({
  brief,
  analysis,
  checklist,
}: PrintableBriefProps) {
  return (
    <article
      className="hidden print:block space-y-6 text-black"
      data-testid="printable-brief"
    >
      <header className="border-b border-neutral-300 pb-4 space-y-1">
        <div className="flex items-baseline justify-between gap-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-neutral-600">
            BriefReady — Clarity Before Commitment
          </p>
          <p className="text-xs text-neutral-600">
            {analysis?.analysisMode === "demo"
              ? "Demo mode (prepared sample)"
              : "Evidence-backed brief"}
          </p>
        </div>
        <h1 className="font-serif text-2xl font-semibold">
          {brief.title}
          {brief.titleSource === "user_added" ? " (User-edited)" : ""}
        </h1>
        <p className="text-sm leading-relaxed text-neutral-800">
          {brief.overview}
          {brief.overviewSource === "user_added" ? " (User-edited)" : ""}
        </p>
      </header>

      <div className="space-y-4">
        {PRINT_SECTIONS.map((sec) => (
          <section key={sec.key} className="break-inside-avoid space-y-1.5">
            <h2 className="font-serif text-base font-semibold border-b border-neutral-200 pb-1">
              {sec.label}
            </h2>
            <ul className="list-disc pl-5 space-y-1 text-sm">
              {brief[sec.key].map((entry) => (
                <li key={entry.id}>
                  <span>{entry.text}</span>{" "}
                  <span className="text-xs text-neutral-600">
                    [{formatSourceTag(entry.source)}]
                  </span>
                  {entry.quotes.length > 0 ? (
                    <div className="text-xs text-neutral-600">
                      Evidence: {entry.quotes.map((q) => `"${q}"`).join("; ")}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {analysis && analysis.questions.length > 0 ? (
        <section className="break-inside-avoid space-y-1.5">
          <h2 className="font-serif text-base font-semibold border-b border-neutral-200 pb-1">
            Client Questions
          </h2>
          <ol className="list-decimal pl-5 space-y-1.5 text-sm">
            {analysis.questions.map((q) => (
              <li key={q.id}>
                <span className="font-medium">
                  [{q.priority.toUpperCase()}]
                </span>{" "}
                {q.question}
                {q.answered ? " (Answered)" : ""}
                <div className="text-xs text-neutral-600">{q.reason}</div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {checklist.length > 0 ? (
        <section className="break-inside-avoid space-y-1.5">
          <h2 className="font-serif text-base font-semibold border-b border-neutral-200 pb-1">
            Deliverables Checklist
          </h2>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            {checklist.map((item) => (
              <li key={item.id}>
                [{item.completed ? "Done" : "Pending"}] {item.title}{" "}
                <span className="text-xs text-neutral-600">
                  ({item.category.replace(/_/g, " ")})
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {brief.suggestions.length > 0 ? (
        <section className="break-inside-avoid space-y-1.5">
          <h2 className="font-serif text-base font-semibold border-b border-neutral-200 pb-1">
            Optional Follow-up Suggestions (Not Confirmed Scope)
          </h2>
          <ul className="list-disc pl-5 space-y-1 text-xs text-neutral-700">
            {brief.suggestions.map((suggestion, idx) => (
              <li key={idx}>{suggestion}</li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
