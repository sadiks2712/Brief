"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  HelpCircle,
  Layers,
  Menu,
  MousePointerClick,
  PlayCircle,
  Plus,
  ShieldCheck,
  Sparkles,
  Target,
  X,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type HeroHighlightKey = "confirmed" | "unclear" | "missing" | null;

interface HeroSectionProps {
  hasHowItWorksSection?: boolean;
}

const CLIENT_MESSAGE_PARTS = [
  { text: "Build a ", key: null as HeroHighlightKey },
  { text: "modern", key: "unclear" as HeroHighlightKey },
  {
    text: " website for my bakery. Include a menu and ",
    key: null as HeroHighlightKey,
  },
  { text: "contact form", key: "confirmed" as HeroHighlightKey },
  { text: ". Finish before the festival.", key: null as HeroHighlightKey },
];

const RESULT_CARDS: Array<{
  key: Exclude<HeroHighlightKey, null>;
  statusWord: string;
  itemTitle: string;
  quoteHint: string;
  cardBgClass: string;
  statusColorClass: string;
  Icon: typeof CheckCircle2;
}> = [
  {
    key: "confirmed",
    statusWord: "Confirmed",
    itemTitle: "Contact form",
    quoteHint: "Quoted in request",
    cardBgClass: "bg-[#EBF5F0] border-[#1B6B48]/25",
    statusColorClass: "text-[#1B6B48]",
    Icon: CheckCircle2,
  },
  {
    key: "unclear",
    statusWord: "Unclear",
    itemTitle: "Modern",
    quoteHint: "Needs examples",
    cardBgClass: "bg-[#FBF4E6] border-[#8A5F14]/25",
    statusColorClass: "text-[#8A5F14]",
    Icon: AlertTriangle,
  },
  {
    key: "missing",
    statusWord: "Missing",
    itemTitle: "Budget",
    quoteHint: "No quote in message",
    cardBgClass: "bg-[#FAECEB] border-[#A84340]/25",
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
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const headerNavRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!mobileMenuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        headerNavRef.current &&
        !headerNavRef.current.contains(event.target as Node)
      ) {
        setMobileMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const activeKey = hoverKey ?? focusKey ?? selectedKey;

  return (
    <header className="relative overflow-hidden bg-[#2A1F36] text-[#F5EFE3]">
      {/* Subtle atmospheric radial depth behind right visual */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-10 h-[420px] w-[420px] rounded-full bg-[#68478A]/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-0 h-[320px] w-[320px] rounded-full bg-[#49345D]/35 blur-3xl"
      />

      <div className="relative mx-auto max-w-6xl px-4 pt-4 pb-12 sm:px-6 sm:pt-6 sm:pb-14 lg:pb-20">
        {/* Top Horizontal Nav */}
        <div ref={headerNavRef} className="relative">
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 rounded-lg px-1 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5EFE3]"
            >
              <Layers className="h-5 w-5 text-[#E8DFEF]" aria-hidden="true" />
              <span className="font-serif text-base sm:text-lg font-semibold tracking-tight text-[#F5EFE3]">
                BriefReady
              </span>
            </Link>

            <nav
              aria-label="Landing sections"
              className="hidden lg:flex items-center gap-1 text-sm"
            >
              <a
                href="#top"
                className="rounded-full bg-[#5A3F73]/75 px-3.5 py-1.5 font-medium text-[#F5EFE3] focus-visible:outline-2 focus-visible:outline-[#F5EFE3]"
              >
                Home
              </a>
              {hasHowItWorksSection ? (
                <a
                  href="#how-it-works"
                  className="rounded-full px-3.5 py-1.5 font-medium text-[#C9BFD3] transition-colors hover:text-[#F5EFE3] focus-visible:outline-2 focus-visible:outline-[#F5EFE3]"
                >
                  How It Works
                </a>
              ) : null}
              <a
                href="#features"
                className="rounded-full px-3.5 py-1.5 font-medium text-[#C9BFD3] transition-colors hover:text-[#F5EFE3] focus-visible:outline-2 focus-visible:outline-[#F5EFE3]"
              >
                Features
              </a>
              <a
                href="#use-cases"
                className="rounded-full px-3.5 py-1.5 font-medium text-[#C9BFD3] transition-colors hover:text-[#F5EFE3] focus-visible:outline-2 focus-visible:outline-[#F5EFE3]"
              >
                Use Cases
              </a>
            </nav>

            <nav
              aria-label="Primary navigation"
              className="flex shrink-0 items-center gap-2 sm:gap-3"
            >
              <Link
                href="/workspace"
                className="hidden sm:inline-block rounded-md px-1.5 py-1 text-sm font-medium text-[#E8DFEF] underline-offset-4 hover:text-[#FFFCF7] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5EFE3]"
              >
                Open Workspace
              </Link>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block h-4 w-px bg-[#F5EFE3]/20"
              />
              <Button
                asChild
                size="sm"
                className="bg-[#FFFCF7] text-[#282331] font-semibold hover:bg-[#F5EFE3] focus-visible:outline-[#F5EFE3]"
              >
                <Link href="/new" aria-label="New Brief">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden min-[380px]:inline">New Brief</span>
                </Link>
              </Button>
              <button
                type="button"
                aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={mobileMenuOpen}
                aria-controls="hero-mobile-menu"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-[#F5EFE3]/25 bg-[#352646]/70 text-[#F5EFE3] transition-colors hover:bg-[#49345D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5EFE3] cursor-pointer"
              >
                {mobileMenuOpen ? (
                  <X className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Menu className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </nav>
          </div>

          {/* Smooth Animated Mobile / Tablet Hamburger Drawer */}
          <div
            id="hero-mobile-menu"
            className={`lg:hidden grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
              mobileMenuOpen
                ? "grid-rows-[1fr] opacity-100 mt-3"
                : "grid-rows-[0fr] opacity-0 pointer-events-none"
            }`}
            aria-hidden={!mobileMenuOpen}
          >
            <div className="overflow-hidden">
              <nav
                aria-label="Mobile sections"
                className="flex flex-col gap-1 rounded-[14px] border border-[#F5EFE3]/20 bg-[#231930]/95 p-3 shadow-lg backdrop-blur"
              >
                <a
                  href="#top"
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#F5EFE3] hover:bg-[#49345D]/70"
                >
                  Home
                </a>
                {hasHowItWorksSection ? (
                  <a
                    href="#how-it-works"
                    tabIndex={mobileMenuOpen ? 0 : -1}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#E8DFEF] hover:bg-[#49345D]/70"
                  >
                    How It Works
                  </a>
                ) : null}
                <a
                  href="#features"
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#E8DFEF] hover:bg-[#49345D]/70"
                >
                  Features
                </a>
                <a
                  href="#use-cases"
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#E8DFEF] hover:bg-[#49345D]/70"
                >
                  Use Cases
                </a>
                <div className="my-1 border-t border-[#F5EFE3]/15" />
                <Link
                  href="/workspace"
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-semibold text-[#FFFCF7] hover:bg-[#49345D]/70"
                >
                  Open Workspace
                </Link>
              </nav>
            </div>
          </div>
        </div>

        {/* Two-Column Hero Content */}
        <div className="hero-entrance mt-6 sm:mt-8 lg:mt-14 grid gap-8 sm:gap-10 lg:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] lg:items-center lg:gap-12">
          {/* Left column (~45%): Headline, supporting copy, CTAs, feature bullets */}
          <div className="min-w-0 space-y-4 sm:space-y-5">
            <div className="flex items-center gap-3">
              <p className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.18em] text-[#C9BFD3]">
                Project brief review
              </p>
              <span
                aria-hidden="true"
                className="h-px w-12 sm:w-16 bg-[#C9BFD3]/40"
              />
            </div>

            <h1 className="font-serif text-[clamp(2rem,1.45rem+2.7vw,3.5rem)] leading-[1.08] font-semibold tracking-tight text-[#F5EFE3] lg:leading-[1.05]">
              Clarity before commitment.
            </h1>

            <p className="max-w-lg font-sans text-[clamp(0.95rem,0.9rem+0.25vw,1.0625rem)] leading-relaxed text-[#C9BFD3]">
              Paste a client&apos;s request. See what&apos;s confirmed,
              what&apos;s unclear and what&apos;s missing before you quote.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
              <Button
                asChild
                size="lg"
                className="w-full min-[400px]:w-auto bg-[#FFFCF7] text-[#282331] font-semibold shadow-sm hover:bg-[#F5EFE3] focus-visible:outline-[#F5EFE3]"
              >
                <Link href="/workspace">
                  <Sparkles
                    className="h-4 w-4 text-[#49345D]"
                    aria-hidden="true"
                  />
                  Analyze a request
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>

              {hasHowItWorksSection ? (
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="w-full min-[400px]:w-auto border-[#F5EFE3]/30 bg-[#352646]/70 text-[#F5EFE3] hover:bg-[#49345D] hover:text-[#FFFCF7] focus-visible:outline-[#F5EFE3]"
                >
                  <a href="#how-it-works">
                    <PlayCircle className="h-4 w-4" aria-hidden="true" />
                    See how it works
                  </a>
                </Button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-xs text-[#C9BFD3]">
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-[#E8DFEF]" aria-hidden="true" />
                Get instant brief audit
              </span>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block h-3.5 w-px bg-[#F5EFE3]/20"
              />
              <span className="inline-flex items-center gap-1.5">
                <Target
                  className="h-3.5 w-3.5 text-[#E8DFEF]"
                  aria-hidden="true"
                />
                Spot missing details
              </span>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block h-3.5 w-px bg-[#F5EFE3]/20"
              />
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  className="h-3.5 w-3.5 text-[#E8DFEF]"
                  aria-hidden="true"
                />
                Reduce rework &amp; revisions
              </span>
            </div>
          </div>

          {/* Right column (~55%): Layered angled frame + Interactive Example Card */}
          <div
            className="relative min-w-0 py-3 sm:px-2"
            aria-label="Example brief review"
            data-testid="hero-example-visual"
          >
            {/* Accent sparkle dashes at top-right */}
            <div
              aria-hidden="true"
              className="pointer-events-none hidden sm:flex absolute -top-2 right-1 gap-1.5 text-[#E8DFEF]/80"
            >
              <span className="h-2.5 w-0.5 rotate-12 rounded-full bg-current" />
              <span className="h-3.5 w-0.5 rotate-[32deg] rounded-full bg-current" />
              <span className="h-2 w-0.5 rotate-[55deg] rounded-full bg-current translate-y-1.5" />
            </div>

            {/* Subtle rotated purple backing layers */}
            <div
              aria-hidden="true"
              className="pointer-events-none hidden sm:block absolute inset-3 rounded-[18px] border border-[#E8DFEF]/15 bg-[#533A6B]/45 -rotate-2"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none hidden sm:block absolute inset-3 rounded-[18px] border border-[#E8DFEF]/15 bg-[#3D2B52]/55 rotate-1"
            />

            {/* Foreground white/cream Example card */}
            <div
              className="relative overflow-hidden rounded-[16px] border border-[#E4DDD0] bg-[#FFFCF7] text-[#282331] shadow-xl"
              onMouseLeave={() => setHoverKey(null)}
            >
              {/* Card top bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4DDD0] bg-[#F5EFE3]/70 px-3.5 py-2.5 sm:px-5 sm:py-3">
                <div className="flex items-center gap-2">
                  <FileText
                    className="h-4 w-4 shrink-0 text-[#49345D]"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold uppercase tracking-widest text-[#49345D]">
                    Example
                  </span>
                </div>
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#E8DFEF] px-2.5 py-1 text-[11px] font-medium text-[#49345D]">
                  <MousePointerClick className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Hover, focus, or tap a result</span>
                </span>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                {/* Client message */}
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
                          <React.Fragment key={idx}>
                            {part.text}
                          </React.Fragment>
                        );
                      }
                      const isHighlighted =
                        activeKey === null ? true : activeKey === part.key;

                      return (
                        <mark
                          key={idx}
                          data-highlight-key={part.key}
                          data-active={isHighlighted ? "true" : "false"}
                          className={`rounded-md px-1.5 py-0.5 transition-colors ${
                            isHighlighted
                              ? "bg-[#E8DFEF] text-[#282331] font-medium ring-1 ring-[#49345D]/35"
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
                        className={`w-full rounded-[12px] border p-3 text-left text-[#282331] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#49345D] ${
                          card.cardBgClass
                        } ${
                          isSelected
                            ? "ring-2 ring-[#49345D] shadow-sm"
                            : "hover:shadow-xs"
                        }`}
                      >
                        <div
                          className={`flex items-center gap-1.5 text-xs font-semibold ${card.statusColorClass}`}
                        >
                          <Icon
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{card.statusWord}</span>
                        </div>
                        <p className="mt-1.5 font-sans text-sm font-semibold text-[#282331]">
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
      </div>

      {/* Soft curved transition into page background */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative h-6 sm:h-9 w-full overflow-hidden"
      >
        <svg
          viewBox="0 0 1440 48"
          preserveAspectRatio="none"
          className="h-full w-full fill-background"
        >
          <path d="M0,48 L0,16 Q720,48 1440,16 L1440,48 Z" />
        </svg>
      </div>
    </header>
  );
}
