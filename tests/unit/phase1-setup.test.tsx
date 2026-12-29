import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import HomePage from "@/app/page";
import { HeroSection } from "@/components/landing/HeroSection";
import { cn } from "@/lib/utils";

describe("Landing page and core UI foundation", () => {
  it("merges tailwind classes cleanly with cn()", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });

  it("renders BriefReady hero, example breakdown, and workspace CTA", () => {
    render(<HomePage />);
    expect(screen.getAllByText(/BriefReady/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Project brief review/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /Clarity before commitment\./i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Analyze a request/i })
    ).toHaveAttribute("href", "/workspace");
    expect(
      screen.getByRole("link", { name: /See how it works/i })
    ).toHaveAttribute("href", "#how-it-works");

    expect(screen.getByText(/Confirmed: 3/i)).toBeInTheDocument();
    expect(screen.getByText(/Unclear: 2/i)).toBeInTheDocument();
    expect(screen.getByText(/Missing:/i)).toBeInTheDocument();
  });

  it("highlights matching quotes on hover, focus, or tap and hides secondary link when section is absent", () => {
    render(<HeroSection hasHowItWorksSection={false} />);

    expect(
      screen.queryByRole("link", { name: /See how it works/i })
    ).not.toBeInTheDocument();

    const visual = screen.getByTestId("hero-example-visual");
    expect(within(visual).getByText("Example")).toBeInTheDocument();

    const message = screen.getByTestId("hero-example-message");
    const unclearCard = within(visual).getByRole("button", {
      name: /Unclear\s*Modern/i,
    });
    const confirmedCard = within(visual).getByRole("button", {
      name: /Confirmed\s*Contact form/i,
    });
    const missingCard = within(visual).getByRole("button", {
      name: /Missing\s*Budget/i,
    });

    fireEvent.mouseEnter(unclearCard);
    expect(
      message.querySelector('[data-highlight-key="unclear"]')
    ).toHaveAttribute("data-active", "true");
    expect(
      message.querySelector('[data-highlight-key="confirmed"]')
    ).toHaveAttribute("data-active", "false");

    fireEvent.focus(confirmedCard);
    expect(
      message.querySelector('[data-highlight-key="confirmed"]')
    ).toHaveAttribute("data-active", "true");
    expect(
      message.querySelector('[data-highlight-key="unclear"]')
    ).toHaveAttribute("data-active", "false");

    fireEvent.click(missingCard);
    expect(
      message.querySelector('[data-highlight-key="confirmed"]')
    ).toHaveAttribute("data-active", "false");
    expect(
      message.querySelector('[data-highlight-key="unclear"]')
    ).toHaveAttribute("data-active", "false");
    expect(
      within(visual).getByText(/Missing: no quote in the message for Budget\./i)
    ).toBeInTheDocument();
  });
});
