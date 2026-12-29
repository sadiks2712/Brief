"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type HeroHighlightKey = "confirmed" | "unclear" | "missing" | null;

interface HeroSectionProps {
  hasHowItWorksSection?: boolean;
}

const CLIENT_MESSAGE_PARTS = [
  { text: "Build a ", key: null as HeroHighlightKey },
  { text: "modern", key: "unclear" as HeroHighlightKey },
  { text: " website for my bakery. Include a menu and ", key: null as HeroHighlightKey },
  { text: "contact form", key: "confirmed" as HeroHighlightKey },
  { text: ". Finish before the festival.", key: null as HeroHighlightKey },
];

const RESULT_CARDS: Array<{
  key: Exclude<HeroHighlightKey, null>;
  statusWord: string;
  itemTitle: string;
  quoteHint: string;
  statusColorClass: string;
  Icon: typeof CheckCircle2;
}> = [
  {
    key: "confirmed",
    statusWord: "Confirmed",
    itemTitle: "Contact form",
    quoteHint: "Quoted in request",
    statusColorClass: "text-[#1B6B48]",
    Icon: CheckCircle2,
  },
  {
    key: "unclear",
    statusWord: "Unclear",
    itemTitle: "Modern",
    quoteHint: "Needs examples",
    statusColorClass: "text-[#8A5F14]",
    Icon: AlertTriangle,
  },
  {
    key: "missing",
    statusWord: "Missing",
    itemTitle: "Budget",
    quoteHint: "No quote in message",
    statusColorClass: "text-[#A84340]",
    Icon: HelpCircle,
  },
];

export function HeroSection({
  hasHowItWorksSection = true,
}: HeroSectionProps) {
  const [hoverKey, setHoverKey] = React.useState<HeroHighlightKey>(null);
  const [focusKey, setFocusKey] = React.useState<HeroHighlightKey>(null);
  const [selectedKey, setSelectedKey] = React.useState<HeroHighlightKey>(null);

  const activeKey = hoverKey ?? focusKey ?? selectedKey;

  return (
    <header className="bg-[#2A1F36] text-[#F5EFE3] px-4 py-7 sm:px-6 lg:py-16">
      <div className="mx-auto max-w-6xl space-y-6 lg:space-y-10">
        <div className="flex items-center justify-between gap-4">
          <span className="font-serif text-lg font-semibold tracking-tight text-[#F5EFE3]">
            BriefReady
          </span>
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-3 sm:gap-4"
          >
            <Link
              href="/workspace"
              className="rounded-md px-1.5 py-1 text-sm font-medium text-[#C9BFD3] underline-offset-4 hover:text-[#F5EFE3] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5EFE3]"
            >
              Open Workspace
            </Link>
            <Button
              asChild
              size="sm"
              className="bg-[#F5EFE3] text-[#49345D] font-semibold hover:bg-[#FFFCF7] focus-visible:outline-[#F5EFE3]"
            >
              <Link href="/new" aria-label="New Project">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">New Project</span>
              </Link>
            </Button>
          </nav>
        </div>

        <div className="hero-entrance grid gap-8 lg:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] lg:items-center lg:gap-10">
          {/* Left column (~45%): Core message and CTAs */}
          <div className="min-w-0 space-y-4 sm:space-y-5">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C9BFD3]">
              Project brief review
            </p>
            <h1 className="font-serif text-[36px] leading-[1.1] font-semibold tracking-tight text-[#F5EFE3] lg:text-[56px] lg:leading-[1.06]">
              Clarity before commitment.
            </h1>
            <p className="max-w-xl font-sans text-base leading-relaxed text-[#C9BFD3]">
              Paste a client&apos;s request. See what&apos;s confirmed,
              what&apos;s unclear and what&apos;s missing before you quote.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Button
                asChild
                size="lg"
                className="bg-[#F5EFE3] text-[#49345D] font-semibold hover:bg-[#FFFCF7] focus-visible:outline-[#F5EFE3]"
              >
                <Link href="/workspace">
                  Analyze a request
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>

              {hasHowItWorksSection ? (
                <a
                  href="#how-it-works"
                  className="rounded-md px-1.5 py-1 text-sm font-medium text-[#F5EFE3] underline underline-offset-4 hover:text-[#C9BFD3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5EFE3]"
                >
                  See how it works
                </a>
              ) : null}
            </div>
          </div>

          {/* Right column (~55%): Interactive HTML/CSS product visual */}
          <div
            className="min-w-0 space-y-3"
            aria-label="Example brief review"
            data-testid="hero-example-visual"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-widest text-[#C9BFD3]">
                Example
              </span>
              <span className="text-xs text-[#C9BFD3]">
                Hover, focus, or tap a result
              </span>
            </div>

            <div
              className="rounded-[12px] border border-[#F5EFE3]/15 bg-[#FFFCF7] p-4 sm:p-5 text-[#282331] shadow-sm space-y-4"
              onMouseLeave={() => setHoverKey(null)}
            >
              {/* Client message card */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#635D6B]">
                  Client message
                </p>
                <p
                  className="font-sans text-sm leading-relaxed text-[#282331] sm:text-[15px]"
                  data-testid="hero-example-message"
                >
                  &ldquo;
                  {CLIENT_MESSAGE_PARTS.map((part, idx) => {
                    if (!part.key) {
                      return (
                        <React.Fragment key={idx}>{part.text}</React.Fragment>
                      );
                    }
                    const isHighlighted =
                      activeKey === null
                        ? true
                        : activeKey === part.key;

                    return (
                      <mark
                        key={idx}
                        data-highlight-key={part.key}
                        data-active={isHighlighted ? "true" : "false"}
                        className={`rounded px-1 py-0.5 transition-colors ${
                          isHighlighted
                            ? "bg-[#E8DFEF] text-[#282331] font-medium ring-1 ring-[#49345D]/40"
                            : "bg-transparent text-[#282331]"
                        }`}
                      >
                        {part.text}
                      </mark>
                    );
                  })}
                  &rdquo;
                </p>
                {activeKey === "missing" ? (
                  <p className="text-xs font-medium text-[#A84340]">
                    Missing: no quote in the message for Budget.
                  </p>
                ) : null}
              </div>

              {/* Three result cards */}
              <div className="grid gap-2.5 sm:grid-cols-3">
                {RESULT_CARDS.map((card) => {
                  const isSelected = activeKey === card.key;
                  const Icon = card.Icon;

                  return (
                    <button
                      key={card.key}
                      type="button"
                      aria-pressed={isSelected}
                      onMouseEnter={() => {
                        setHoverKey(card.key);
                        setFocusKey(null);
                      }}
                      onFocus={() => {
                        setFocusKey(card.key);
                        setHoverKey(null);
                      }}
                      onBlur={(e) => {
                        if (
                          !e.currentTarget.parentElement?.contains(
                            e.relatedTarget as Node | null
                          )
                        ) {
                          setFocusKey(null);
                        }
                      }}
                      onClick={() => {
                        setFocusKey(null);
                        setHoverKey(null);
                        setSelectedKey((prev) =>
                          prev === card.key && hoverKey !== card.key
                            ? null
                            : card.key
                        );
                      }}
                      className={`w-full rounded-[12px] border bg-[#FFFCF7] p-3 text-left text-[#282331] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#49345D] ${
                        isSelected
                          ? "border-[#49345D] bg-[#E8DFEF]/35"
                          : "border-[#E4DDD0] hover:border-[#49345D]/50"
                      }`}
                    >
                      <div
                        className={`flex items-center gap-1.5 text-xs font-semibold ${card.statusColorClass}`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{card.statusWord}</span>
                      </div>
                      <p className="mt-1 font-sans text-sm font-semibold text-[#282331]">
                        {card.itemTitle}
                      </p>
                      <p className="mt-0.5 text-xs text-[#635D6B]">
                        {card.quoteHint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
