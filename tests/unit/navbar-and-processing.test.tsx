import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { WorkspaceClient } from "@/components/workspace/WorkspaceClient";
import { getDemoAnalysis, SAMPLE_REQUESTS } from "@/lib/ai/demo";
import { PROJECTS_STORE_STORAGE_KEY } from "@/lib/storage/projectStorage";
import { THEME_STORAGE_KEY } from "@/lib/theme";

describe("Premium Navbar & AI Processing Experience", () => {
  const writeTextMock = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
    Element.prototype.scrollIntoView = vi.fn();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: writeTextMock },
    });
    writeTextMock.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("supports navbar Share, Export, and persisted Light/Dark theme toggle", async () => {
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

    // Theme toggle persists to localStorage and toggles .dark
    fireEvent.click(screen.getByTestId("theme-toggle"));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");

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

    // Share -> Copy summary
    fireEvent.click(screen.getByRole("button", { name: /Share/i }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Copy summary/i }));
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(
        expect.stringContaining("Project Brief Summary: Bakery Website")
      );
    });

    // Share -> Copy client questions
    fireEvent.click(screen.getByRole("button", { name: /Share/i }));
    fireEvent.click(
      screen.getByRole("menuitem", { name: /Copy client questions/i })
    );
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(
        expect.stringContaining("Clarifying Questions — Bakery Website")
      );
    });

    // Export -> Copy plain text
    fireEvent.click(screen.getByRole("button", { name: /^Export/i }));
    fireEvent.click(
      screen.getByRole("menuitem", { name: /Copy plain text/i })
    );
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(
        expect.stringContaining("OBJECTIVES")
      );
    });

    // Export -> Download PDF
    fireEvent.click(screen.getByRole("button", { name: /^Export/i }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Download PDF/i }));
    await waitFor(() => {
      expect(printSpy).toHaveBeenCalledTimes(1);
    });

    // Dropdown closes on Escape
    fireEvent.click(screen.getByRole("button", { name: /^Export/i }));
    expect(screen.getByRole("menu", { name: "Export options" })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(
      screen.queryByRole("menu", { name: "Export options" })
    ).not.toBeInTheDocument();
  });

  it("displays 10 sequential analysis stages during slow response and prevents duplicate clicks", async () => {
    vi.useFakeTimers();
    const sample = SAMPLE_REQUESTS[0];
    const demoAnalysis = getDemoAnalysis(sample.text)!;

    let resolveFetch!: (res: Response) => void;
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        })
    );

    render(<WorkspaceClient />);

    await act(async () => {
      await Promise.resolve();
    });

    fireEvent.click(
      within(screen.getByTestId("empty-workspace-state")).getByRole(
        "button",
        { name: /Create your first project/i }
      )
    );
    fireEvent.click(screen.getByRole("button", { name: "Bakery Website" }));

    const analyzeBtn = screen.getByRole("button", { name: /Analyze Request/i });
    fireEvent.click(analyzeBtn);
    // Repeated click while in progress must not fire a second request
    fireEvent.click(analyzeBtn);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    expect(screen.getByTestId("analysis-processing-view")).toBeInTheDocument();
    expect(
      screen.getByText("Reading original project request.")
    ).toBeInTheDocument();
    expect(screen.getByText("Finalizing analysis.")).toBeInTheDocument();

    // Advance several stages while still waiting on API
    await act(async () => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText(/Finding ambiguous statements/i)).toBeInTheDocument();

    // Never claim Finalizing analysis is done while API is pending
    const finalStage = screen
      .getByText("Finalizing analysis.")
      .closest("li")!;
    expect(finalStage).toHaveAttribute("data-stage-state", "pending");

    // Resolve API -> shows brief success state then transitions to dashboard
    await act(async () => {
      resolveFetch(
        new Response(JSON.stringify({ ok: true, analysis: demoAnalysis }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    await act(async () => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.getByTestId("results-dashboard")).toBeInTheDocument();
  });

  it("handles 503, 429 rate limit, timeout, network disconnection, retry, and refresh recovery", async () => {
    const sample = SAMPLE_REQUESTS[0];
    const demoAnalysis = getDemoAnalysis(sample.text)!;

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ok: false,
            error: {
              code: "PROVIDER_ERROR",
              message: "Upstream 503 error.",
              retryable: true,
            },
          }),
          { status: 502, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ok: false,
            error: {
              code: "RATE_LIMITED",
              message: "Too many analysis requests. Please wait 30s.",
              retryable: true,
            },
          }),
          { status: 429, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ok: false,
            error: {
              code: "TIMEOUT",
              message: "The AI analysis timed out after 30 seconds.",
              retryable: true,
            },
          }),
          { status: 504, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockRejectedValueOnce(new Error("Network disconnected"))
      .mockResolvedValueOnce(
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

    // 1. 503/502 error
    await waitFor(() => {
      const errView = screen.getByTestId("analysis-error-view");
      expect(errView).toBeInTheDocument();
      expect(within(errView).getByText("Upstream 503 error.")).toBeInTheDocument();
    });

    // 2. Retry -> 429 rate limit
    fireEvent.click(screen.getByRole("button", { name: /Retry Analysis/i }));
    await waitFor(() => {
      expect(
        within(screen.getByTestId("analysis-error-view")).getByText(
          /Too many analysis requests/i
        )
      ).toBeInTheDocument();
    });

    // 3. Retry -> 504 timeout
    fireEvent.click(screen.getByRole("button", { name: /Retry Analysis/i }));
    await waitFor(() => {
      expect(
        within(screen.getByTestId("analysis-error-view")).getByText(
          /timed out after 30 seconds/i
        )
      ).toBeInTheDocument();
    });

    // 4. Retry -> Network failure
    fireEvent.click(screen.getByRole("button", { name: /Retry Analysis/i }));
    await waitFor(() => {
      expect(
        within(screen.getByTestId("analysis-error-view")).getByText(
          /Network error/i
        )
      ).toBeInTheDocument();
    });

    // 5. Retry -> Succeeds
    fireEvent.click(screen.getByRole("button", { name: /Retry Analysis/i }));
    await waitFor(() => {
      expect(screen.getByTestId("results-dashboard")).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledTimes(5);

    // 6. Browser refresh during processing marks project failed with Retry Analysis
    const stored = JSON.parse(
      window.localStorage.getItem(PROJECTS_STORE_STORAGE_KEY)!
    );
    stored.projects[0].analysisStatus = "analysing";
    stored.projects[0].analysis = null;
    window.localStorage.setItem(PROJECTS_STORE_STORAGE_KEY, JSON.stringify(stored));

    render(<WorkspaceClient />);
    await waitFor(() => {
      expect(
        screen.getAllByText(/Analysis was interrupted when the page closed or refreshed/i)
          .length
      ).toBeGreaterThan(0);
    });
  });
});
