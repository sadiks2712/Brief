import { finalizeAnalysis } from "@/lib/analysis/finalize";
import type { AnalysisResult, RawAnalysisOutput } from "@/lib/validation/schemas";

export interface SampleRequestEntry {
  id: string;
  label: string;
  text: string;
}

export const SAMPLE_REQUESTS: SampleRequestEntry[] = [
  {
    id: "bakery",
    label: "Bakery Website",
    text: "Build a modern website for my bakery. Include a menu and contact form. Finish before the festival.",
  },
  {
    id: "student-app",
    label: "Student Mobile App",
    text: "I need a simple mobile application for students. Users should register, view courses and track their progress. Launch it quickly.",
  },
  {
    id: "clothing-store",
    label: "Clothing Store",
    text: "Create an online clothing store with product pages, shopping cart and payment functionality. I will provide the product images.",
  },
];

const DEMO_RAW_BY_NORMALIZED_TEXT: Record<string, RawAnalysisOutput> = {
  [SAMPLE_REQUESTS[0].text]: {
    projectTitle: "Bakery Website",
    projectType: "marketing_website",
    overview:
      "A website for a bakery featuring a menu and contact form, targeted for completion before an unspecified festival.",
    requirements: [
      {
        id: "req-bakery-obj",
        title: "Bakery website",
        category: "objective",
        status: "confirmed",
        polarity: "included",
        quotes: ["website for my bakery"],
        explanation: "Client explicitly requested a website for their bakery.",
      },
      {
        id: "req-bakery-menu",
        title: "Menu section or page",
        category: "deliverable",
        status: "confirmed",
        polarity: "included",
        quotes: ["menu"],
        explanation: "Client explicitly requested a menu to be included.",
      },
      {
        id: "req-bakery-contact",
        title: "Contact form",
        category: "feature",
        status: "confirmed",
        polarity: "included",
        quotes: ["contact form"],
        explanation: "Client explicitly requested a contact form.",
      },
      {
        id: "req-bakery-modern",
        title: "Modern visual design",
        category: "non_functional",
        status: "unclear",
        polarity: "included",
        quotes: ["modern"],
        explanation:
          "\"Modern\" is subjective and needs visual references or brand guidelines.",
      },
      {
        id: "req-bakery-deadline",
        title: "Launch before the festival",
        category: "deadline",
        status: "unclear",
        polarity: "included",
        quotes: ["Finish before the festival."],
        explanation:
          "Target milestone mentions a festival, but no calendar date or festival name is provided.",
      },
      {
        id: "req-bakery-budget",
        title: "Project budget",
        category: "budget",
        status: "missing",
        polarity: "included",
        quotes: [],
        explanation: "No budget or price expectation was mentioned.",
      },
    ],
    ambiguities: [
      {
        id: "amb-bakery-festival",
        phrase: "Finish before the festival.",
        type: "vague_timeline",
        reason: "Does not specify which festival or the exact calendar deadline.",
        question: "Which festival are you targeting, and what is the exact launch date?",
        priority: "high",
        linkedRequirementId: "req-bakery-deadline",
      },
      {
        id: "amb-bakery-modern",
        phrase: "modern",
        type: "vague_quality",
        reason: "\"Modern\" can mean minimal typography, photography-led, or animated layouts.",
        question: "Could you share 2–3 bakery websites whose style feels \"modern\" to you?",
        priority: "medium",
        linkedRequirementId: "req-bakery-modern",
      },
    ],
    missingItems: [
      {
        id: "miss-bakery-budget",
        topic: "budget",
        label: "Budget Range",
        relevance: "not_mentioned",
        reason: "No budget was mentioned in the request.",
        question: "What budget range are you planning for this bakery website?",
        priority: "high",
      },
      {
        id: "miss-bakery-pages",
        topic: "pages_or_screens",
        label: "Full Page List",
        relevance: "not_mentioned",
        reason: "Only a menu and contact form were named; Home, About, or Hours are unconfirmed.",
        question: "Beyond the menu and contact form, do you need pages for Home, About, or Opening Hours?",
        priority: "high",
      },
      {
        id: "miss-bakery-content",
        topic: "content",
        label: "Menu Text & Bakery Copy",
        relevance: "not_mentioned",
        reason: "Unclear whether the client will supply menu items, prices, and page copy.",
        question: "Will you provide the menu items, prices, and text content for the site?",
        priority: "medium",
      },
      {
        id: "miss-bakery-images",
        topic: "images",
        label: "Photography & Branding",
        relevance: "not_mentioned",
        reason: "No mention of existing bakery photos or logo assets.",
        question: "Do you already have a logo and photos of your baked goods?",
        priority: "medium",
      },
      {
        id: "miss-bakery-hosting",
        topic: "hosting_and_domain",
        label: "Hosting & Domain",
        relevance: "not_mentioned",
        reason: "Domain ownership and hosting setup were not mentioned.",
        question: "Do you already own a domain name and hosting, or should setup be included?",
        priority: "medium",
      },
      {
        id: "miss-bakery-tech",
        topic: "technical_needs",
        label: "Contact Form & Technical Needs",
        relevance: "not_mentioned",
        reason: "Unclear where contact form submissions should go or if online ordering is expected.",
        question: "Where should contact form enquiries be emailed, and is online ordering needed or excluded?",
        priority: "medium",
      },
    ],
    contradictions: [],
    questions: [
      {
        id: "q-bakery-1",
        question: "Which festival are you targeting, and what exact calendar date do you need to launch by?",
        priority: "high",
        reason: "Determines schedule feasibility and rush planning.",
        linkedItemId: "req-bakery-deadline",
        linkedItemTitle: "Launch before the festival",
      },
      {
        id: "q-bakery-2",
        question: "What budget range are you working within for this website?",
        priority: "high",
        reason: "Defines scope boundaries and design/build approach.",
        linkedItemId: "req-bakery-budget",
        linkedItemTitle: "Project budget",
      },
    ],
    suggestions: [
      "Suggested follow-up (not client-confirmed): Ask whether the menu changes seasonally and needs a simple CMS.",
    ],
  },
  [SAMPLE_REQUESTS[1].text]: {
    projectTitle: "Student Learning Mobile App",
    projectType: "mobile_app",
    overview:
      "A mobile application for students supporting registration, course viewing, and progress tracking, with an urgent launch expectation.",
    requirements: [
      {
        id: "req-app-obj",
        title: "Mobile application for students",
        category: "objective",
        status: "confirmed",
        polarity: "included",
        quotes: ["mobile application for students"],
        explanation: "Client explicitly requested a student-facing mobile application.",
      },
      {
        id: "req-app-register",
        title: "User registration",
        category: "feature",
        status: "confirmed",
        polarity: "included",
        quotes: ["register"],
        explanation: "Users must be able to register.",
      },
      {
        id: "req-app-courses",
        title: "View courses",
        category: "feature",
        status: "confirmed",
        polarity: "included",
        quotes: ["view courses"],
        explanation: "Users must be able to view courses.",
      },
      {
        id: "req-app-progress",
        title: "Track learning progress",
        category: "feature",
        status: "confirmed",
        polarity: "included",
        quotes: ["track their progress"],
        explanation: "Users must be able to track their progress.",
      },
      {
        id: "req-app-simple",
        title: "Simple app complexity",
        category: "non_functional",
        status: "unclear",
        polarity: "included",
        quotes: ["simple"],
        explanation:
          "\"Simple\" does not clarify whether offline access, quizzes, video streaming, or admin dashboards are needed.",
      },
      {
        id: "req-app-deadline",
        title: "Quick launch timeline",
        category: "deadline",
        status: "unclear",
        polarity: "included",
        quotes: ["Launch it quickly."],
        explanation:
          "\"Quickly\" is unquantified and needs a concrete target launch window.",
      },
    ],
    ambiguities: [
      {
        id: "amb-app-quickly",
        phrase: "Launch it quickly.",
        type: "vague_timeline",
        reason: "No target launch date or MVP cutoff is given.",
        question: "What target date or number of weeks do you mean by \"quickly\"?",
        priority: "high",
        linkedRequirementId: "req-app-deadline",
      },
      {
        id: "amb-app-simple",
        phrase: "simple",
        type: "vague_scope",
        reason: "Course apps vary widely depending on video hosting, quizzes, and teacher/admin tools.",
        question: "What should be included in the initial MVP, and how are courses created or uploaded?",
        priority: "high",
        linkedRequirementId: "req-app-simple",
      },
    ],
    missingItems: [
      {
        id: "miss-app-platform",
        topic: "platform",
        label: "Mobile Platforms (iOS / Android)",
        relevance: "not_mentioned",
        reason: "Request does not state iOS, Android, or cross-platform support.",
        question: "Does the app need to support iOS, Android, or both?",
        priority: "high",
      },
      {
        id: "miss-app-budget",
        topic: "budget",
        label: "Budget Range",
        relevance: "not_mentioned",
        reason: "No budget range was mentioned.",
        question: "What budget range is allocated for the MVP?",
        priority: "high",
      },
      {
        id: "miss-app-tech",
        topic: "technical_needs",
        label: "Course Backend & Authentication",
        relevance: "not_mentioned",
        reason: "No existing LMS, API, or authentication provider was mentioned.",
        question: "Do you already have a course backend/LMS, or does one need to be built?",
        priority: "high",
      },
      {
        id: "miss-app-content",
        topic: "content",
        label: "Course Content Format",
        relevance: "not_mentioned",
        reason: "Unclear if courses are text, PDFs, or videos, and who provides them.",
        question: "What format are the courses in (text, PDF, video), and who will upload them?",
        priority: "medium",
      },
      {
        id: "miss-app-hosting",
        topic: "hosting_and_domain",
        label: "Website Domain Hosting",
        relevance: "not_applicable",
        reason:
          "Traditional website domain hosting is not applicable unless a separate web portal is also required.",
      },
    ],
    contradictions: [],
    questions: [
      {
        id: "q-app-1",
        question: "Should the mobile app target iOS, Android, or both platforms?",
        priority: "high",
        reason: "Directly impacts architecture, testing, and app store timelines.",
        linkedItemId: "miss-app-platform",
        linkedItemTitle: "Mobile Platforms (iOS / Android)",
      },
    ],
    suggestions: [
      "Suggested follow-up (not client-confirmed): Confirm App Store / Google Play developer account ownership early to avoid review delays.",
    ],
  },
  [SAMPLE_REQUESTS[2].text]: {
    projectTitle: "Online Clothing Store",
    projectType: "ecommerce",
    overview:
      "An e-commerce clothing store with product pages, shopping cart, and payment functionality where the client supplies product images.",
    requirements: [
      {
        id: "req-store-obj",
        title: "Online clothing store",
        category: "objective",
        status: "confirmed",
        polarity: "included",
        quotes: ["online clothing store"],
        explanation: "Client explicitly requested an online clothing store.",
      },
      {
        id: "req-store-pages",
        title: "Product pages",
        category: "page",
        status: "confirmed",
        polarity: "included",
        quotes: ["product pages"],
        explanation: "Product pages are explicitly included.",
      },
      {
        id: "req-store-cart",
        title: "Shopping cart",
        category: "feature",
        status: "confirmed",
        polarity: "included",
        quotes: ["shopping cart"],
        explanation: "Shopping cart functionality is explicitly requested.",
      },
      {
        id: "req-store-payment",
        title: "Payment functionality",
        category: "feature",
        status: "confirmed",
        polarity: "included",
        quotes: ["payment functionality"],
        explanation: "Online payment support is explicitly requested.",
      },
      {
        id: "req-store-images",
        title: "Client provides product images",
        category: "responsibility",
        status: "confirmed",
        polarity: "included",
        quotes: ["I will provide the product images."],
        explanation: "Client confirmed responsibility for supplying product photography.",
      },
    ],
    ambiguities: [
      {
        id: "amb-store-payment",
        phrase: "payment functionality",
        type: "unbounded_feature",
        reason: "Does not specify supported payment methods, currencies, or tax/shipping calculation.",
        question: "Which payment providers (e.g., Stripe, PayPal, local cards) and currencies do you need?",
        priority: "high",
        linkedRequirementId: "req-store-payment",
      },
    ],
    missingItems: [
      {
        id: "miss-store-budget",
        topic: "budget",
        label: "Budget Range",
        relevance: "not_mentioned",
        reason: "No budget was provided.",
        question: "What is your budget range for building and launching the store?",
        priority: "high",
      },
      {
        id: "miss-store-deadline",
        topic: "deadline",
        label: "Target Launch Date",
        relevance: "not_mentioned",
        reason: "No launch date or timeline was mentioned.",
        question: "When do you hope to launch the store?",
        priority: "high",
      },
      {
        id: "miss-store-tech",
        topic: "technical_needs",
        label: "E-commerce Platform, Shipping & Variants",
        relevance: "not_mentioned",
        reason: "Clothing stores typically need size/color variants, inventory tracking, and shipping rules.",
        question: "Do products have size/color variants, inventory limits, and specific shipping/tax regions?",
        priority: "high",
      },
      {
        id: "miss-store-content",
        topic: "content",
        label: "Product Descriptions & Store Policies",
        relevance: "not_mentioned",
        reason: "Client confirmed images, but product copy, size guides, and return policies are unmentioned.",
        question: "Will you also provide product descriptions, size charts, and shipping/return policies?",
        priority: "medium",
      },
      {
        id: "miss-store-hosting",
        topic: "hosting_and_domain",
        label: "Domain & Store Hosting",
        relevance: "not_mentioned",
        reason: "Domain ownership and preferred platform (e.g. Shopify vs custom) are unmentioned.",
        question: "Do you already have a domain name or preferred e-commerce platform?",
        priority: "medium",
      },
    ],
    contradictions: [],
    questions: [
      {
        id: "q-store-1",
        question: "Approximately how many clothing products and variants (sizes/colors) will be in the initial catalog?",
        priority: "medium",
        reason: "Shapes data entry, filtering, and category navigation.",
        linkedItemId: "req-store-pages",
        linkedItemTitle: "Product pages",
      },
    ],
    suggestions: [
      "Suggested follow-up (not client-confirmed): Confirm whether customer accounts or guest checkout should be the default.",
    ],
  },
};

export function isSampleRequest(requestText: string): boolean {
  return Boolean(DEMO_RAW_BY_NORMALIZED_TEXT[requestText.trim()]);
}

/**
 * Returns prepared, quote-validated Demo Mode output ONLY for the three exact sample requests.
 * Returns null for any custom/non-sample text so demo results are never passed off for arbitrary input.
 */
export function getDemoAnalysis(requestText: string): AnalysisResult | null {
  const matchedSample = SAMPLE_REQUESTS.find(
    (sample) => sample.text === requestText.trim()
  );
  if (!matchedSample) {
    return null;
  }

  const raw = DEMO_RAW_BY_NORMALIZED_TEXT[matchedSample.text];
  if (!raw) {
    return null;
  }

  // Use the exact requestText passed in (or matchedSample.text when trimmed equals)
  return finalizeAnalysis(requestText, raw, {
    analysisMode: "demo",
    providerName: "demo",
    analyzedAt: "2026-12-29T00:00:00.000Z",
  });
}
