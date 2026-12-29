import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ChecklistPanel } from "@/components/workspace/ChecklistPanel";
import { HistoryPanel } from "@/components/workspace/HistoryPanel";
import { QuestionsPanel } from "@/components/workspace/QuestionsPanel";
import { WorkspaceClient } from "@/components/workspace/WorkspaceClient";
import { getDemoAnalysis, SAMPLE_REQUESTS } from "@/lib/ai/demo";
import type {
  ChecklistItem,
  ClientQuestion,
  ProjectRecord,
} from "@/lib/validation/schemas";
import * as React from "react";

describe("Phase 6 P1 features", () => {
  const writeTextMock = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    window.localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: writeTextMock },
    });
    writeTextMock.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("edits, copies one, and copies all Client Questions", async () => {
    const initial: ClientQuestion[] = [
      {
        id: "q1",
        question: "Which festival are you targeting?",
        priority: "high",
        reason: "Sets launch deadline.",
        linkedItemTitle: "Launch before the festival",
        source: "ai",
        answered: false,
      },
      {
        id: "q2",
        question: "What is your budget?",
        priority: "medium",
        reason: "Defines scope.",
        source: "ai",
        answered: false,
      },
    ];

    function Wrapper() {
      const [questions, setQuestions] = React.useState(initial);
      return (
        <QuestionsPanel
          projectTitle="Bakery Website"
          questions={questions}
          onChangeQuestions={setQuestions}
          onAnnounce={() => {}}
        />
      );
    }

    render(<Wrapper />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Edit question: Which festival are you targeting?",
      })
    );
    fireEvent.change(screen.getByLabelText("Edit client question text"), {
      target: { value: "What exact date does the festival start?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(
      screen.getByText("What exact date does the festival start?")
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Copy question: What exact date does the festival start?",
      })
    );
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(
        expect.stringContaining("What exact date does the festival start?")
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /Copy all/i }));
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(
        expect.stringContaining("Clarifying Questions — Bakery Website")
      );
    });
  });

  it("supports Checklist add, edit, complete, remove, and progress bar", () => {
    const initial: ChecklistItem[] = [
      {
        id: "c1",
        title: "Menu page",
        category: "deliverable",
        completed: false,
        sourceQuote: "menu",
        userAdded: false,
      },
    ];

    function Wrapper() {
      const [items, setItems] = React.useState(initial);
      return (
        <ChecklistPanel
          checklist={items}
          onChangeChecklist={setItems}
          onSyncFromScope={() => {}}
        />
      );
    }

    render(<Wrapper />);

    fireEvent.change(screen.getByLabelText("New deliverable item title"), {
      target: { value: "Opening Hours section" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Add item/i }));
    expect(screen.getByText("Opening Hours section")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: 'Mark "Opening Hours section" complete',
      })
    );
    const bar = screen.getByRole("progressbar", {
      name: /Deliverables completion progress/i,
    });
    expect(bar.getAttribute("aria-valuenow")).toBe("50");

    fireEvent.click(
      screen.getByRole("button", { name: "Edit Opening Hours section" })
    );
    fireEvent.change(screen.getByLabelText("Edit deliverable title"), {
      target: { value: "Store Hours & Map" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByText("Store Hours & Map")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Remove Store Hours & Map" })
    );
    expect(screen.queryByText("Store Hours & Map")).not.toBeInTheDocument();
  });

  it("supports Project History save, rename, reopen, and delete with confirmation", () => {
    const sampleRecord: ProjectRecord = {
      version: 2,
      id: "proj-1",
      name: "Bakery Website",
      requestText: "Build a bakery website.",
      analysisStatus: "draft",
      analysisError: null,
      analysis: null,
      brief: null,
      checklist: [],
      createdAt: "2026-12-29T09:00:00.000Z",
      updatedAt: "2026-12-29T09:00:00.000Z",
    };

    const onReopen = vi.fn();

    function Wrapper() {
      const [history, setHistory] = React.useState<ProjectRecord[]>([
        sampleRecord,
      ]);
      return (
        <HistoryPanel
          history={history}
          activeProjectId="proj-1"
          canSaveCurrent={true}
          onSaveCurrent={() => {}}
          onReopenProject={onReopen}
          onRenameProject={(id, nextName) =>
            setHistory((prev) =>
              prev.map((p) => (p.id === id ? { ...p, name: nextName } : p))
            )
          }
          onDeleteProject={(id) =>
            setHistory((prev) => prev.filter((p) => p.id !== id))
          }
          onExportBackup={() => {}}
          onImportBackup={() => {}}
        />
      );
    }

    render(<Wrapper />);

    fireEvent.click(
      screen.getByRole("button", { name: "Rename Bakery Website" })
    );
    fireEvent.change(screen.getByLabelText("Rename saved project"), {
      target: { value: "Bakery v2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByText("Bakery v2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reopen" }));
    expect(onReopen).toHaveBeenCalledWith(
      expect.objectContaining({ id: "proj-1", name: "Bakery v2" })
    );

    fireEvent.click(screen.getByRole("button", { name: "Delete Bakery v2" }));
    expect(screen.getByText(/Delete saved project\?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
    expect(screen.queryByText("Bakery v2")).not.toBeInTheDocument();
  });

  it("copies full brief from workspace Brief tab", async () => {
    const sample = SAMPLE_REQUESTS[0];
    const demoAnalysis = getDemoAnalysis(sample.text)!;

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true, analysis: demoAnalysis }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<WorkspaceClient />);
    fireEvent.click(
      within(screen.getByTestId("empty-workspace-state")).getByRole(
        "button",
        { name: /Create your first project/i }
      )
    );

    fireEvent.click(screen.getByRole("button", { name: "Bakery Website" }));
    fireEvent.click(screen.getByRole("button", { name: /Analyze Request/i }));

    await waitFor(
      () => {
        expect(screen.getByTestId("results-dashboard")).toBeInTheDocument();
      },
      { timeout: 3000 }
    );

    fireEvent.click(screen.getByRole("tab", { name: /Project Brief/i }));
    fireEvent.click(screen.getByRole("button", { name: /Copy full brief/i }));

    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(
        expect.stringContaining("# Bakery Website")
      );
    });
  });
});
