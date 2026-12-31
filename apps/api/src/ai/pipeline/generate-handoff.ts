import type { DeveloperHandoff, ProjectAnalysis, ProposedStackItem } from "@briefready/shared";

/**
 * Generates an optional technical handoff package.
 * Strictly separates confirmed facts, approved decisions, unresolved blockers
 * ("Do not assume"), and Proposed technical recommendations.
 */
export function generateHandoffDeterministic(project: ProjectAnalysis): DeveloperHandoff {
  const confirmed = project.requirements.filter((r) => r.status === "confirmed");
  const approvedDecisions = project.decisions.filter((d) => d.status === "approved");
  const unresolvedHigh = project.decisions.filter(
    (d) => d.status === "unresolved" && d.priority === "high"
  );
  const unresolvedAll = project.decisions.filter((d) => d.status === "unresolved");

  const scopeReadiness: DeveloperHandoff["scopeReadiness"] =
    unresolvedHigh.length >= 2
      ? "blocked_by_ambiguity"
      : unresolvedAll.length > 0
      ? "partial"
      : "ready";

  const blockers = unresolvedHigh.map(
    (d) => `${d.title} — ${d.reason}`
  );

  const confirmedLines = confirmed.map((r) => `[Confirmed] ${r.title}: ${r.description}`);
  const approvedLines = approvedDecisions.map((d) => {
    const opt = d.selectedOptionId
      ? d.options.find((o) => o.id === d.selectedOptionId)?.label
      : undefined;
    return `[Approved] ${d.title}: ${d.customAnswer?.trim() || opt || "Approved"}`;
  });

  const unresolvedDoNotAssume = [
    ...unresolvedAll.map((d) => `[Do not assume] ${d.title} — ${d.description}`),
    ...project.requirements
      .filter((r) => r.status === "missing" && !unresolvedAll.some((d) => d.affectedRequirementIds.includes(r.id)))
      .map((r) => `[Do not assume] ${r.title} — ${r.whyItMatters ?? r.description}`),
  ];

  // Respect explicitly specified tech constraints rather than proposing replacements
  const explicitTechReq = confirmed.find(
    (r) =>
      r.category === "constraint" &&
      /\b(react|next\.?js|vue|angular|svelte|wordpress|webflow|shopify|node|python|django|tailwind|typescript)\b/i.test(
        `${r.title} ${r.description} ${r.evidenceQuote ?? ""}`
      )
  );

  const proposedStack: ProposedStackItem[] = [
    explicitTechReq
      ? {
          layer: "Frontend / Platform",
          choice: explicitTechReq.evidenceQuote ?? explicitTechReq.title,
          status: "confirmed",
          rationale: "Explicitly specified in the client request.",
          tradeoff: "Follow client requirement; confirm exact version and hosting constraints.",
        }
      : {
          layer: "Frontend Framework",
          choice: "React + TypeScript + Vite (Proposed)",
          status: "proposed",
          rationale: "Widely supported, fast local build, strong typing for maintainable UI.",
          tradeoff: "Requires a separate backend or form service if dynamic server actions are needed.",
        },
    {
      layer: "Styling",
      choice: "Tailwind CSS (Proposed)",
      status: "proposed",
      rationale: "Predictable design tokens and rapid responsive layout development.",
      tradeoff: "Requires discipline around reusable component abstractions.",
    },
    {
      layer: "Form Handling / Backend",
      choice: "To be confirmed (depends on approved submission destination)",
      status: "proposed",
      rationale: "Avoid committing to infrastructure before the delivery destination is approved.",
      tradeoff: "Third-party form endpoint reduces maintenance; custom API increases control.",
    },
  ];

  const architectureSummary =
    scopeReadiness === "blocked_by_ambiguity"
      ? "Proposed architecture is intentionally deferred until high-priority unresolved decisions listed under Blockers are confirmed by the client."
      : "Proposed modular web architecture separating presentational components, validated data schemas, and integration adapters so unresolved details (e.g. form destination) can be plugged in once approved.";

  const suggestedFileTree = [
    "src/",
    "  app/            # Application entry & routes (Proposed)",
    "  components/     # Shared accessible UI primitives (Proposed)",
    "  sections/       # Confirmed page sections only (Proposed)",
    "  services/       # Contact form / external adapters (Proposed — configure after approval)",
    "  styles/         # Design tokens and print/responsive styles (Proposed)",
    "  tests/          # Unit and integration tests (Proposed)",
  ].join("\n");

  const modules = [
    {
      name: "Pages & Layout Shell",
      responsibility: "Render confirmed pages with responsive navigation and accessible semantics.",
      dependencies: ["UI Components"],
      status: "proposed" as const,
    },
    {
      name: "Form & Integration Adapter",
      responsibility: "Isolate form validation and submission delivery behind a replaceable interface.",
      dependencies: ["Approved destination decision"],
      status: "proposed" as const,
    },
  ];

  const implementationSequence = [
    "1. Review and resolve any high-priority blockers listed above before locking architecture.",
    "2. Scaffold project structure, TypeScript configuration, and lint/test tooling.",
    "3. Implement only confirmed pages, features, and client-specified constraints.",
    "4. Wire external integrations (e.g. contact form delivery) only after destination is approved.",
    "5. Verify accessibility, responsive layouts, and agreed acceptance criteria.",
  ];

  const testingChecklist = [
    "All confirmed pages and features render cleanly on desktop and mobile.",
    "No unapproved assumptions or placeholder commercial claims appear in the build.",
    "Form validation handles invalid and empty submissions gracefully.",
    "Keyboard navigation and contrast pass basic accessibility checks.",
  ];

  const agentPrompt = [
    "You are implementing a project from a BriefReady verified handoff.",
    "STRICT RULE: Do NOT invent features, pages, budgets, deadlines, or integrations that are marked 'Do not assume'.",
    "",
    "Confirmed requirements:",
    ...(confirmedLines.length > 0 ? confirmedLines.map((l) => `- ${l}`) : ["- None confirmed yet."]),
    "",
    "Approved decisions:",
    ...(approvedLines.length > 0 ? approvedLines.map((l) => `- ${l}`) : ["- None approved yet."]),
    "",
    "Unresolved — DO NOT ASSUME (stop and ask before implementing):",
    ...(unresolvedDoNotAssume.length > 0
      ? unresolvedDoNotAssume.map((l) => `- ${l}`)
      : ["- None."]),
    "",
    "Proposed architecture (confirm before locking in):",
    architectureSummary,
  ].join("\n");

  return {
    generatedAt: new Date().toISOString(),
    scopeReadiness,
    blockers,
    confirmedRequirements: confirmedLines,
    approvedDecisions: approvedLines,
    unresolvedDoNotAssume,
    proposedStack,
    architectureSummary,
    suggestedFileTree,
    modules,
    implementationSequence,
    testingChecklist,
    agentPrompt,
    disclaimer:
      "All technical recommendations in this handoff are labelled Proposed unless explicitly specified or approved by the user.",
  };
}
