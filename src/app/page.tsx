import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  HelpCircle,
  Lock,
  Quote,
  Radar,
  SearchCheck,
  ShieldCheck,
  Users,
} from "lucide-react";
import { HeroSection } from "@/components/landing/HeroSection";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getDemoAnalysis, SAMPLE_REQUESTS } from "@/lib/ai/demo";

export default function HomePage() {
  const sampleText = SAMPLE_REQUESTS[0].text;
  const sampleAnalysis = getDemoAnalysis(sampleText)!;
  const confirmed = sampleAnalysis.requirements.filter(
    (r) => r.status === "confirmed"
  );
  const unclear = sampleAnalysis.requirements.filter(
    (r) => r.status === "unclear"
  );
  const missingNotMentioned = sampleAnalysis.missingItems.filter(
    (m) => m.relevance === "not_mentioned"
  );

  return (
    <div id="top" className="min-h-screen flex flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Skip to main content
      </a>
      {/* Hero */}
      <HeroSection hasHowItWorksSection={true} />

      <main
        id="main-content"
        className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-14 space-y-12 sm:space-y-16"
      >
        {/* One example of an unclear request with its analysed result */}
        <section className="space-y-5 sm:space-y-6" aria-labelledby="example-heading">
          <div className="space-y-2">
            <h2
              id="example-heading"
              className="font-serif text-[clamp(1.375rem,1.1rem+1.1vw,1.875rem)] font-semibold text-primary leading-snug"
            >
              See how BriefReady audits an unclear request
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Every confirmed item must trace back to an exact verbatim quote.
              Subjective words and unstated deadlines stay flagged until the
              client answers.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <Card className="bg-secondary/50">
              <CardHeader>
                <CardTitle className="text-base">Raw Client Message</CardTitle>
                <CardDescription>
                  Typical short email before kickoff
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <blockquote className="rounded-[12px] border border-border bg-background p-4 text-sm leading-relaxed text-foreground">
                  &ldquo;{sampleText}&rdquo;
                </blockquote>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="confirmed">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Confirmed: {confirmed.length}
                  </Badge>
                  <Badge variant="unclear">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    Unclear: {unclear.length}
                  </Badge>
                  <Badge variant="missing">
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Missing: {missingNotMentioned.length} gaps
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-background">
              <CardHeader>
                <CardTitle className="text-base">
                  Grounded Breakdown (Demo Sample)
                </CardTitle>
                <CardDescription>
                  Only quoted facts enter agreed scope; everything else stays
                  flagged
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="rounded-lg border border-confirmed/25 bg-confirmed-bg/50 p-3 space-y-1">
                  <div className="flex items-center gap-2 font-medium text-confirmed">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Confirmed from exact quotes
                  </div>
                  <p className="text-xs text-foreground">
                    {confirmed.map((c) => c.title).join(" · ")}
                  </p>
                </div>

                <div className="rounded-lg border border-unclear/25 bg-unclear-bg/50 p-3 space-y-1">
                  <div className="flex items-center gap-2 font-medium text-unclear">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    Flagged as unclear
                  </div>
                  <p className="text-xs text-foreground">
                    &ldquo;modern&rdquo; (needs visual references) and
                    &ldquo;Finish before the festival.&rdquo; (no calendar date).
                  </p>
                </div>

                <div className="rounded-lg border border-missing/25 bg-missing-bg/50 p-3 space-y-1">
                  <div className="flex items-center gap-2 font-medium text-missing">
                    <HelpCircle className="h-4 w-4" aria-hidden="true" />
                    Missing before commitment
                  </div>
                  <p className="text-xs text-foreground">
                    Budget range, full page list, menu copy/photos, hosting &
                    domain ownership.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="space-y-5 sm:space-y-6"
          aria-labelledby="how-heading"
        >
          <h2
            id="how-heading"
            className="font-serif text-[clamp(1.375rem,1.1rem+1.1vw,1.875rem)] font-semibold text-primary leading-snug"
          >
            How BriefReady works
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="bg-secondary/40">
              <CardHeader>
                <Quote className="h-5 w-5 text-primary" aria-hidden="true" />
                <CardTitle className="text-lg">
                  1. Paste the raw request
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Drop in an email, message, or one of three built-in samples.
                BriefReady checks every extracted requirement against verbatim
                substrings in your text.
              </CardContent>
            </Card>

            <Card className="bg-secondary/40">
              <CardHeader>
                <SearchCheck className="h-5 w-5 text-primary" aria-hidden="true" />
                <CardTitle className="text-lg">
                  2. Inspect quotes, gaps & conflicts
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Click any requirement to highlight its exact quote on the left.
                Spot tentative wording, negations, contradictions, and missing
                discovery topics.
              </CardContent>
            </Card>

            <Card className="bg-secondary/40">
              <CardHeader>
                <FileCheck2 className="h-5 w-5 text-primary" aria-hidden="true" />
                <CardTitle className="text-lg">
                  3. Verify, edit & export Markdown
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Mark items as verified by you, add your own scope notes (tagged
                separately as User-added), and export a clean Markdown brief.
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Reliability Safeguards (P2) */}
        <section
          id="features"
          className="space-y-5 sm:space-y-6"
          aria-labelledby="safeguards-heading"
        >
          <div className="space-y-2">
            <h2
              id="safeguards-heading"
              className="font-serif text-[clamp(1.375rem,1.1rem+1.1vw,1.875rem)] font-semibold text-primary leading-snug"
            >
              Built for evidence, not guesswork
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground">
              BriefReady enforces strict rules between what the client wrote
              and what enters your agreed scope.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="bg-background">
              <CardHeader>
                <ShieldCheck className="h-5 w-5 text-confirmed" aria-hidden="true" />
                <CardTitle className="text-lg">
                  Evidence-linked scope
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Confirmed items require exact substring matches in the original
                request. Unmatched or repeated quotes are flagged for review and
                never enter agreed scope automatically.
              </CardContent>
            </Card>

            <Card className="bg-background">
              <CardHeader>
                <Radar className="h-5 w-5 text-unclear" aria-hidden="true" />
                <CardTitle className="text-lg">
                  Ambiguity &amp; contradiction radar
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Exclusions like &ldquo;we don&apos;t need payments&rdquo; stay
                out of features, tentative words like &ldquo;maybe&rdquo; stay
                open, and conflicting quotes surface side-by-side.
              </CardContent>
            </Card>

            <Card className="bg-background">
              <CardHeader>
                <FileCheck2 className="h-5 w-5 text-primary" aria-hidden="true" />
                <CardTitle className="text-lg">
                  Interactive scope &amp; exports
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Edit a 12-section brief with clear User-added tags, track
                deliverables on a checklist, copy client questions, and export
                to Markdown, PDF, or JSON backup.
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Try Sample Scenarios (P2) */}
        <section className="space-y-5 sm:space-y-6" aria-labelledby="samples-heading">
          <div className="space-y-2">
            <h2
              id="samples-heading"
              className="font-serif text-[clamp(1.375rem,1.1rem+1.1vw,1.875rem)] font-semibold text-primary leading-snug"
            >
              Try a sample client request
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Open any of the three prepared sample scenarios directly in the
              workspace. Demo mode runs offline with no API key required.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {SAMPLE_REQUESTS.map((sample) => (
              <Card key={sample.id} className="flex flex-col justify-between bg-secondary/35">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{sample.label}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col justify-between gap-4">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    &ldquo;{sample.text}&rdquo;
                  </p>
                  <div>
                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      className="w-full sm:w-auto whitespace-normal text-center h-auto min-h-8 py-1.5"
                    >
                      <Link href={`/workspace?sample=${sample.id}`}>
                        Open sample in workspace
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Who It Helps & Privacy Promise (P2) */}
        <section
          id="use-cases"
          className="grid gap-6 md:grid-cols-2"
          aria-labelledby="audience-privacy-heading"
        >
          <h2 id="audience-privacy-heading" className="sr-only">
            Who BriefReady helps and privacy model
          </h2>
          <Card className="bg-background">
            <CardHeader>
              <Users className="h-5 w-5 text-primary" aria-hidden="true" />
              <CardTitle className="text-lg">Who BriefReady serves</CardTitle>
              <CardDescription>
                Designed for small teams who quote and deliver real projects
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>
                <strong className="text-foreground">Freelancers &amp; solo developers:</strong>{" "}
                Catch missing content, hosting, and budget details before
                sending a fixed-price proposal.
              </p>
              <p>
                <strong className="text-foreground">Designers &amp; small agencies:</strong>{" "}
                Turn scattered kickoff notes into a shared, auditable scope
                record with client questions ready to send.
              </p>
              <p>
                <strong className="text-foreground">Student teams:</strong>{" "}
                Align teammates and project sponsors around verified
                deliverables and clear acceptance criteria.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-background">
            <CardHeader>
              <Lock className="h-5 w-5 text-primary" aria-hidden="true" />
              <CardTitle className="text-lg">Local-first &amp; transparent</CardTitle>
              <CardDescription>
                No account, no server database, full data portability
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>
                Projects autosave in your browser&apos;s{" "}
                <code className="rounded bg-secondary px-1 py-0.5 text-xs">localStorage</code>{" "}
                with versioned schemas and JSON backup/import so you can move
                your work across devices.
              </p>
              <p>
                Client text is sent to the configured AI provider only when you
                click <strong>Analyze Request</strong> (unless running one of
                the three local Demo samples). Remove sensitive personal data
                before submitting live requests.
              </p>
            </CardContent>
          </Card>
        </section>

        {/* Call to action */}
        <section className="rounded-[12px] border border-border bg-secondary/60 p-5 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <h2 className="font-serif text-[clamp(1.25rem,1.05rem+0.9vw,1.5rem)] font-semibold text-primary leading-snug">
              Ready for clarity before you commit?
            </h2>
            <p className="text-sm text-muted-foreground">
              Try a sample request in Demo mode or analyze your own client brief.
            </p>
          </div>
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link href="/workspace">
              Launch Workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </section>
      </main>

      <footer className="bg-dark-surface text-muted-on-dark px-4 py-7 sm:px-6 sm:py-8">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-2 sm:flex-row sm:items-center sm:gap-4 text-xs">
          <span>
            <strong className="text-on-dark">BriefReady</strong> — Clarity
            Before Commitment
          </span>
          <span>Evidence before assumptions.</span>
        </div>
      </footer>
    </div>
  );
}
