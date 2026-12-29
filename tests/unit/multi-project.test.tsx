import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { WorkspaceClient } from "@/components/workspace/WorkspaceClient";
import { getDemoAnalysis, SAMPLE_REQUESTS } from "@/lib/ai/demo";
import { PROJECTS_STORE_STORAGE_KEY } from "@/lib/storage/projectStorage";

describe("Multi-project workspace management", () => {
  beforeEach(() => {
    window.localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows empty state and creates isolated new projects via navbar + New Project", () => {
    render(<WorkspaceClient />);

    expect(screen.getByText("Your workspace is ready.")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Create your first project to turn client requests into clear project briefs."
      )
    ).toBeInTheDocument();

    fireEvent.click(
      within(screen.getByTestId("empty-workspace-state")).getByRole(
        "button",
        { name: /Create your first project/i }
      )
    );

    expect(screen.getByLabelText("Project title")).toHaveValue(
      "Untitled project"
    );

    fireEvent.click(screen.getByTestId("project-selector-trigger"));
    expect(screen.getByText("Projects (1)")).toBeInTheDocument();
  });

  it("isolates Project A and Project B, preserves edits on switch/reload, and handles rename & delete", async () => {
    const sampleA = SAMPLE_REQUESTS[0];
    const sampleB = SAMPLE_REQUESTS[1];
    const analysisA = getDemoAnalysis(sampleA.text)!;
    const analysisB = getDemoAnalysis(sampleB.text)!;

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true, analysis: analysisA }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true, analysis: analysisB }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

    const view = render(<WorkspaceClient />);

    // Create Project A
    fireEvent.click(
      within(screen.getByTestId("empty-workspace-state")).getByRole(
        "button",
        { name: /Create your first project/i }
      )
    );
    fireEvent.change(screen.getByLabelText("Project title"), {
      target: { value: "Project A" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Bakery Website" }));
    fireEvent.click(screen.getByRole("button", { name: /Analyze Request/i }));

    await waitFor(
      () => {
        expect(screen.getByTestId("results-dashboard")).toBeInTheDocument();
      },
      { timeout: 3000 }
    );

    // Edit Project A brief
    fireEvent.click(screen.getByRole("tab", { name: /Project Brief/i }));
    const budgetInput = screen.getByLabelText("Add user-added item to Budget");
    fireEvent.change(budgetInput, { target: { value: "Bakery budget $4k" } });
    fireEvent.keyDown(budgetInput, { key: "Enter" });

    // Create Project B via navbar + New Project and analyse different request
    fireEvent.click(
      within(screen.getByTestId("workspace-navbar")).getByRole("button", {
        name: "New Project",
      })
    );
    fireEvent.change(screen.getByLabelText("Project title"), {
      target: { value: "Project B" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Student Mobile App" })
    );
    fireEvent.click(screen.getByRole("button", { name: /Analyze Request/i }));

    await waitFor(
      () => {
        expect(screen.getByTestId("results-dashboard")).toHaveTextContent(
          "Student Learning Mobile App"
        );
      },
      { timeout: 3000 }
    );
    expect(screen.queryByText("Bakery budget $4k")).not.toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    // Switch back to A via navbar selector -> verify A's brief edit and analysis are intact
    fireEvent.click(screen.getByTestId("project-selector-trigger"));
    fireEvent.click(
      within(screen.getByTestId("project-selector-menu")).getByRole(
        "menuitem",
        { name: /^Project A\b/i }
      )
    );
    expect(screen.getByText("Bakery budget $4k")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Analysis Results/i }));
    expect(screen.getByTestId("results-dashboard")).toHaveTextContent(
      "Bakery Website"
    );

    // Unmount and remount (simulating browser refresh) -> both projects remain & A stays active
    view.unmount();
    render(<WorkspaceClient />);
    await waitFor(() => {
      expect(screen.getByTestId("project-selector-trigger")).toHaveTextContent(
        "Project A"
      );
    });
    expect(screen.getByTestId("results-dashboard")).toHaveTextContent(
      "Bakery Website"
    );

    // Reject blank rename, then rename A cleanly
    fireEvent.click(screen.getByTestId("project-selector-trigger"));
    fireEvent.click(
      within(screen.getByTestId("project-selector-menu")).getByRole(
        "button",
        { name: "Rename Project A" }
      )
    );
    fireEvent.change(screen.getByLabelText("Rename project"), {
      target: { value: "   " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      /Project name cannot be empty/i
    );

    fireEvent.change(screen.getByLabelText("Rename project"), {
      target: { value: "Project Alpha" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByTestId("project-selector-trigger")).toHaveTextContent(
      "Project Alpha"
    );

    // Delete B -> A remains intact
    fireEvent.click(
      within(screen.getByTestId("project-selector-menu")).getByRole(
        "button",
        { name: "Delete Project B" }
      )
    );
    expect(
      screen.getByText(/Delete [“"]Project B[”"]\?/i)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));

    // Delete active Project Alpha -> returns to empty state
    fireEvent.click(screen.getByTestId("project-selector-trigger"));
    fireEvent.click(
      within(screen.getByTestId("project-selector-menu")).getByRole(
        "button",
        { name: "Delete Project Alpha" }
      )
    );
    fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
    expect(screen.getByTestId("empty-workspace-state")).toBeInTheDocument();
  });

  it("saves async analysis only to its originating project when switching or deleting mid-flight", async () => {
    const sampleA = SAMPLE_REQUESTS[0];
    const analysisA = getDemoAnalysis(sampleA.text)!;

    let resolveFetch!: (res: Response) => void;
    const pendingPromise = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });

    vi.spyOn(globalThis, "fetch").mockReturnValueOnce(pendingPromise);

    render(<WorkspaceClient />);

    fireEvent.click(
      within(screen.getByTestId("empty-workspace-state")).getByRole(
        "button",
        { name: /Create your first project/i }
      )
    );
    fireEvent.change(screen.getByLabelText("Project title"), {
      target: { value: "Async Project A" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Bakery Website" }));
    fireEvent.click(screen.getByRole("button", { name: /Analyze Request/i }));

    await waitFor(() => {
      expect(screen.getByTestId("analysis-processing-view")).toBeInTheDocument();
      expect(
        screen.getByText(/Reviewing [“"]Async Project A[”"]/i)
      ).toBeInTheDocument();
    });

    // Switch away to a new Project B while A is still analysing
    fireEvent.click(
      within(screen.getByTestId("workspace-navbar")).getByRole("button", {
        name: "New Project",
      })
    );
    fireEvent.change(screen.getByLabelText("Project title"), {
      target: { value: "Draft Project B" },
    });

    expect(
      screen.queryByTestId("analysis-processing-view")
    ).not.toBeInTheDocument();

    // Resolve Project A's analysis while B is active -> B stays clean, A becomes Analysed
    resolveFetch(
      new Response(JSON.stringify({ ok: true, analysis: analysisA }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    await waitFor(() => {
      if (!screen.queryByTestId("project-selector-menu")) {
        fireEvent.click(screen.getByTestId("project-selector-trigger"));
      }
      const itemA = within(screen.getByTestId("project-selector-menu"))
        .getByText("Async Project A")
        .closest("li")!;
      expect(within(itemA).getByText("Analysed")).toBeInTheDocument();
    });

    expect(screen.queryByTestId("results-dashboard")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Project title")).toHaveValue(
      "Draft Project B"
    );

    // Delete Draft Project B mid-flight -> late response is ignored
    let resolveSecond!: (res: Response) => void;
    vi.spyOn(globalThis, "fetch").mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        resolveSecond = resolve;
      })
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Student Mobile App" })
    );
    fireEvent.click(screen.getByRole("button", { name: /Analyze Request/i }));

    if (!screen.queryByTestId("project-selector-menu")) {
      fireEvent.click(screen.getByTestId("project-selector-trigger"));
    }
    fireEvent.click(
      within(screen.getByTestId("project-selector-menu")).getByRole(
        "button",
        { name: "Delete Draft Project B" }
      )
    );
    fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));

    resolveSecond(
      new Response(
        JSON.stringify({
          ok: true,
          analysis: getDemoAnalysis(SAMPLE_REQUESTS[1].text)!,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    await waitFor(() => {
      if (!screen.queryByTestId("project-selector-menu")) {
        fireEvent.click(screen.getByTestId("project-selector-trigger"));
      }
      expect(screen.getByText("Projects (1)")).toBeInTheDocument();
    });
    expect(
      within(screen.getByTestId("project-selector-menu")).queryByText(
        "Draft Project B"
      )
    ).not.toBeInTheDocument();
  });

  it("keeps edits on screen when storage is full, retries save, and warns on two-tab storage changes", async () => {
    render(<WorkspaceClient />);

    fireEvent.click(
      within(screen.getByTestId("empty-workspace-state")).getByRole(
        "button",
        { name: /Create your first project/i }
      )
    );

    const originalSetItem = Storage.prototype.setItem;
    const setItemSpy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        const err = new Error("Quota exceeded");
        err.name = "QuotaExceededError";
        throw err;
      });

    fireEvent.change(screen.getByLabelText("Project title"), {
      target: { value: "Unsaved Important Project" },
    });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /Browser storage is full/i
      );
    });
    expect(screen.getByLabelText("Project title")).toHaveValue(
      "Unsaved Important Project"
    );

    setItemSpy.mockRestore();
    Storage.prototype.setItem = originalSetItem;
    fireEvent.click(screen.getByRole("button", { name: /Retry save/i }));

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: /Retry save/i })
      ).not.toBeInTheDocument();
    });

    const currentRaw = window.localStorage.getItem(PROJECTS_STORE_STORAGE_KEY)!;
    const parsed = JSON.parse(currentRaw);
    parsed.revision += 5;
    parsed.projects[0].name = "Updated From Tab 2";
    const nextRaw = JSON.stringify(parsed);
    window.localStorage.setItem(PROJECTS_STORE_STORAGE_KEY, nextRaw);

    window.dispatchEvent(
      new StorageEvent("storage", {
        key: PROJECTS_STORE_STORAGE_KEY,
        newValue: nextRaw,
      })
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("cross-tab-conflict-banner")
      ).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Load latest from storage/i })
    );

    await waitFor(() => {
      expect(screen.getByTestId("project-selector-trigger")).toHaveTextContent(
        "Updated From Tab 2"
      );
    });
  });

  it("flushes debounced edits immediately on visibilitychange hidden", () => {
    render(<WorkspaceClient />);

    fireEvent.click(
      within(screen.getByTestId("empty-workspace-state")).getByRole(
        "button",
        { name: /Create your first project/i }
      )
    );

    fireEvent.change(screen.getByLabelText("Client project request text"), {
      target: { value: "Rapid edit before hiding tab" },
    });

    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    const rawAfterHide = window.localStorage.getItem(PROJECTS_STORE_STORAGE_KEY);
    expect(rawAfterHide).toContain("Rapid edit before hiding tab");

    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
  });
});
