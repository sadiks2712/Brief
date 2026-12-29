import type { ClientQuestion } from "@/lib/validation/schemas";

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  if (typeof document === "undefined") {
    return false;
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

export function formatQuestionForCopy(question: ClientQuestion): string {
  const priorityLabel = question.priority.toUpperCase();
  const linkSuffix = question.linkedItemTitle
    ? ` (Regarding: ${question.linkedItemTitle})`
    : "";
  return `[${priorityLabel}] ${question.question}${linkSuffix}\nReason: ${question.reason}`;
}

export function formatAllQuestionsForCopy(
  questions: ClientQuestion[],
  projectTitle?: string
): string {
  const header = projectTitle
    ? `Clarifying Questions — ${projectTitle}\n`
    : "Clarifying Questions\n";

  const lines = questions.map(
    (q, idx) =>
      `${idx + 1}. [${q.priority.toUpperCase()}] ${q.question}${
        q.linkedItemTitle ? ` (${q.linkedItemTitle})` : ""
      }`
  );

  return [header, ...lines].join("\n");
}
