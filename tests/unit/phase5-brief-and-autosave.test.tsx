import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { WorkspaceClient } from "@/components/workspace/WorkspaceClient";
import { getDemoAnalysis, SAMPLE_REQUESTS } from "@/lib/ai/demo";
import { PROJECTS_STORE_STORAGE_KEY } from "@/lib/storage/projectStorage";

describe("Phase 5 brief editing, autosave, and corrupt storage recovery", () => {
  beforeEach(() => {
    window.localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("recovers gracefully when localStorage contains corrupt JSON without deleting it automatically", async () => {
    window.localStorage.setItem(PROJECTS_STORE_STORAGE_KEY, "{broken-json");

    render(<WorkspaceClient />);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /could not be parsed as JSON/i
      );
    });
    expect(
      screen.getByRole("button", { name: /Download raw backup/i })
    ).toBeInTheDocument();
    // Corrupt value remains untouched until explicit user clear
    expect(window.localStorage.getItem(PROJECTS_STORE_STORAGE_KEY)).toBe(
      "{broken-json"
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Clear & start fresh/i })
    );
    expect(
      window.localStorage.getItem(PROJECTS_STORE_STORAGE_KEY)
    ).toBeNull();
  });

  it("allows editing the brief with User-added tag and autosaves to localStorage", async () => {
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

    await waitFor(() => {
      expect(screen.getByTestId("results-dashboard")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("tab", { name: /Project Brief/i }));
    const addBudget = screen.getByLabelText("Add user-added item to Budget");
    fireEvent.change(addBudget, { target: { value: "Client range TBD ($2k-$3k)" } });
    fireEvent.keyDown(addBudget, { key: "Enter" });

    expect(
      within(screen.getByTestId("brief-builder")).getByText(
        "Client range TBD ($2k-$3k)"
      )
    ).toBeInTheDocument();

    await waitFor(() => {
      const savedRaw = window.localStorage.getItem(PROJECTS_STORE_STORAGE_KEY);
      expect(savedRaw).toBeTruthy();
      expect(savedRaw).toContain("Client range TBD ($2k-$3k)");
    });
  });
});
