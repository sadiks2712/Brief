import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import HomePage from "@/app/page";
import { WorkspaceClient } from "@/components/workspace/WorkspaceClient";
import { getDemoAnalysis, SAMPLE_REQUESTS } from "@/lib/ai/demo";
import { assembleBrief } from "@/lib/analysis/brief";
import { syncChecklistFromAnalysis } from "@/lib/analysis/checklist";
import {
  createJsonBackup,
  mergeProjectHistory,
  parseJsonBackup,
} from "@/lib/export/jsonBackup";
import type { ProjectRecord } from "@/lib/validation/schemas";

describe("Phase 7 P2 features", () => {
  beforeEach(() => {
    window.localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("creates, parses, merges, and revalidates JSON backups safely", () => {
    const sampleText = SAMPLE_REQUESTS[0].text;
    const analysis = getDemoAnalysis(sampleText)!;
    const brief = assembleBrief(analysis);
    const checklist = syncChecklistFromAnalysis(analysis);

    const record: ProjectRecord = {
      version: 2,
      id: "proj-bakery",
      name: "Bakery Website",
      requestText: sampleText,
      analysisStatus: "analysed",
      analysisError: null,
      analysis,
      brief,
      checklist,
      createdAt: "2026-12-29T09:00:00.000Z",
      updatedAt: "2026-12-29T09:10:00.000Z",
    };

    const json = createJsonBackup({
      currentProject: record,
      history: [record],
    });

    const parsed = parseJsonBackup(json);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.kind).toBe("full_backup");
    expect(parsed.currentProject?.name).toBe("Bakery Website");
    expect(parsed.history).toHaveLength(1);

    // Tamper requestText so "contact form" is missing; import should downgrade it to unclear + needsReview
    const tampered = JSON.parse(json);
    tampered.currentProject.requestText =
      "Build a modern website for my bakery. Include a menu.";
    const tamperedParsed = parseJsonBackup(JSON.stringify(tampered));
    expect(tamperedParsed.ok).toBe(true);
    if (tamperedParsed.ok && tamperedParsed.currentProject?.analysis) {
      const contactReq = tamperedParsed.currentProject.analysis.requirements.find(
        (r) => r.title === "Contact form"
      );
      expect(contactReq?.status).toBe("unclear");
      expect(contactReq?.needsReview).toBe(true);
    }

    // Merge keeps newer updatedAt per project ID
    const older: ProjectRecord = {
      ...record,
      name: "Old Bakery",
      updatedAt: "2026-12-29T08:00:00.000Z",
    };
    const merged = mergeProjectHistory([older], [record]);
    expect(merged).toHaveLength(1);
    expect(merged[0].name).toBe("Bakery Website");

    // Rejects invalid JSON and unsupported schemas cleanly
    expect(parseJsonBackup("{broken json").ok).toBe(false);
    expect(parseJsonBackup(JSON.stringify({ version: 99 })).ok).toBe(false);
  });

  it("renders PrintableBrief and triggers window.print() on Export PDF", async () => {
    const sample = SAMPLE_REQUESTS[0];
    const demoAnalysis = getDemoAnalysis(sample.text)!;
    const printSpy = vi.fn();
    Object.defineProperty(window, "print", {
      configurable: true,
      value: printSpy,
    });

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
    fireEvent.click(screen.getByRole("button", { name: /Export PDF/i }));
    expect(screen.getByTestId("printable-brief")).toBeInTheDocument();
    await waitFor(() => {
      expect(printSpy).toHaveBeenCalledTimes(1);
    });
  });

  it("imports valid JSON backups and rejects corrupt files without losing state", async () => {
    const sample = SAMPLE_REQUESTS[0];
    const demoAnalysis = getDemoAnalysis(sample.text)!;
    const record: ProjectRecord = {
      version: 2,
      id: "proj-imported",
      name: "Imported Bakery Brief",
      requestText: sample.text,
      analysisStatus: "analysed",
      analysisError: null,
      analysis: demoAnalysis,
      brief: assembleBrief(demoAnalysis),
      checklist: syncChecklistFromAnalysis(demoAnalysis),
      createdAt: "2026-12-29T09:00:00.000Z",
      updatedAt: "2026-12-29T09:05:00.000Z",
    };

    const backupJson = createJsonBackup({
      currentProject: record,
      history: [record],
    });

    render(<WorkspaceClient />);

    const fileInput = screen.getByLabelText("Import JSON backup file") as HTMLInputElement;

    // 1. Invalid file shows alert and does not break workspace
    const badFile = new File(["not-valid-json"], "bad.json", {
      type: "application/json",
    });
    if (!badFile.text) {
      Object.defineProperty(badFile, "text", {
        value: async () => "not-valid-json",
      });
    }
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/not valid JSON/i);
    });

    // 2. Valid backup file restores project and history
    const goodFile = new File([backupJson], "backup.json", {
      type: "application/json",
    });
    if (!goodFile.text) {
      Object.defineProperty(goodFile, "text", {
        value: async () => backupJson,
      });
    }
    fireEvent.change(fileInput, { target: { files: [goodFile] } });

    await waitFor(() => {
      expect(screen.getByTestId("results-dashboard")).toBeInTheDocument();
      expect(
        screen.getAllByText(
          /Imported backup: restored "Imported Bakery Brief"/i
        ).length
      ).toBeGreaterThan(0);
    });
  });

  it("renders extra landing page sections and deep links to sample scenarios", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", { name: /Built for evidence, not guesswork/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Try a sample client request/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Who BriefReady serves/i)).toBeInTheDocument();
    expect(screen.getByText(/Local-first & transparent/i)).toBeInTheDocument();

    const sampleLinks = screen.getAllByRole("link", {
      name: /Open sample in workspace/i,
    });
    expect(sampleLinks).toHaveLength(3);
    expect(sampleLinks[0]).toHaveAttribute("href", "/workspace?sample=bakery");
  });
});
