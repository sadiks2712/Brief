import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { WorkspaceClient } from "@/components/workspace/WorkspaceClient";
import { getDemoAnalysis, SAMPLE_REQUESTS } from "@/lib/ai/demo";

describe("Phase 4 Analyze screen and Results dashboard", () => {
  beforeEach(() => {
    window.localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("populates sample text, runs analysis, displays statuses, highlights quote, and toggles verification", async () => {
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

    // Click Bakery Website sample button (first match in desktop view)
    fireEvent.click(screen.getAllByRole("button", { name: "Bakery Website" })[0]);
    const textarea = screen.getAllByLabelText("Client project request text")[0] as HTMLTextAreaElement;
    expect(textarea.value).toBe(sample.text);

    // Click Analyze Request
    fireEvent.click(screen.getAllByRole("button", { name: /Analyze Request/i })[0]);

    await waitFor(
      () => {
        expect(screen.getAllByTestId("demo-mode-badge").length).toBeGreaterThan(
          0
        );
      },
      { timeout: 3000 }
    );

    expect(screen.getAllByTestId("count-confirmed")[0]).toHaveTextContent("Confirmed: 3");
    expect(screen.getAllByTestId("count-unclear")[0]).toHaveTextContent("Unclear: 2");
    expect(screen.getAllByTestId("count-missing")[0]).toHaveTextContent("Missing: 1");

    // Click quote button to highlight
    const quoteBtn = screen.getAllByRole("button", {
      name: /Highlight quote: contact form/i,
    })[0];
    fireEvent.click(quoteBtn);

    const marks = screen
      .getAllByTestId("highlighted-request-text")[0]
      .querySelectorAll("mark");
    expect(marks.length).toBeGreaterThan(0);
    expect(marks[0].textContent).toBe("contact form");

    // Toggle "Verified by me" on first unclear item
    const checkboxes = screen.getAllByRole("checkbox", { name: /Verified by me/i });
    expect((checkboxes[0] as HTMLInputElement).checked).toBe(false);
    fireEvent.click(checkboxes[0]);
    expect((checkboxes[0] as HTMLInputElement).checked).toBe(true);
  });

  it("validates short input and preserves user text on API errors", async () => {
    render(<WorkspaceClient />);
    fireEvent.click(
      within(screen.getByTestId("empty-workspace-state")).getByRole(
        "button",
        { name: /Create your first project/i }
      )
    );

    const textarea = screen.getAllByLabelText("Client project request text")[0];
    fireEvent.change(textarea, { target: { value: "hi" } });
    fireEvent.click(screen.getAllByRole("button", { name: /Analyze Request/i })[0]);

    expect(screen.getAllByRole("alert")[0]).toHaveTextContent(
      /at least 3 characters/i
    );

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: false,
          error: {
            code: "PROVIDER_ERROR",
            message: "Upstream error. Your text was kept.",
            retryable: true,
          },
        }),
        { status: 502, headers: { "Content-Type": "application/json" } }
      )
    );

    const customText = "Build a booking page. <script>alert('xss')</script>";
    fireEvent.change(textarea, { target: { value: customText } });
    fireEvent.click(screen.getAllByRole("button", { name: /Analyze Request/i })[0]);

    await waitFor(() => {
      expect(screen.getByTestId("analysis-error-view")).toBeInTheDocument();
      expect(
        screen.getByText(/We couldn't complete this analysis right now\./i)
      ).toBeInTheDocument();
    });
    expect((textarea as HTMLTextAreaElement).value).toBe(customText);
    expect(
      screen.getByRole("button", { name: /Retry Analysis/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Back to Editor/i })
    ).toBeInTheDocument();
  });
});
