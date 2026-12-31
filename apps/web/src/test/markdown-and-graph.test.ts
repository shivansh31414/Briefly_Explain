import { describe, expect, it } from "vitest";
import { briefToMarkdown } from "../lib/markdown";
import { rebuildGraphLocal } from "../lib/graph-sync";

describe("web helpers", () => {
  it("converts a brief into Markdown preserving To be confirmed sections", () => {
    const md = briefToMarkdown({
      generatedAt: "2026-01-01T00:00:00.000Z",
      userEdited: false,
      title: "Studio Website Brief",
      overview: "Overview text.",
      objectives: ["Launch site"],
      confirmedDeliverables: ["Website"],
      confirmedRequirements: ["Contact form"],
      approvedDecisions: [],
      constraintsAndResponsibilities: [],
      deliverablesChecklist: [
        { id: "c1", text: "Website", completed: true, origin: "confirmed" },
      ],
      acceptanceCriteria: ["To be confirmed"],
      openDecisions: ["[To be confirmed] Launch date"],
      clientQuestions: [
        { id: "q1", question: "When should we launch?", priority: "high", status: "open" },
      ],
      notice: "Notice text",
    });

    expect(md).toContain("# Studio Website Brief");
    expect(md).toContain("- [x] Website _(confirmed)_");
    expect(md).toContain("[To be confirmed] Launch date");
    expect(md).toContain("When should we launch?");
  });

  it("rebuilds graph nodes and marks approved decisions distinctly", () => {
    const graph = rebuildGraphLocal(
      [
        {
          id: "req-1",
          category: "feature",
          title: "Contact form",
          description: "Includes form",
          status: "confirmed",
          evidenceQuote: "contact form",
          source: "ai_extracted",
          userEdited: false,
        },
      ],
      [
        {
          id: "dec-1",
          title: "Form destination",
          description: "Where submissions go",
          reason: "Needed for build",
          impactAreas: ["technical"],
          priority: "high",
          status: "approved",
          affectedRequirementIds: ["req-1"],
          selectedOptionId: "opt-1",
          options: [
            {
              id: "opt-1",
              label: "Email",
              explanation: "Send to inbox",
              benefits: ["Simple"],
              tradeoffs: ["No CRM"],
              impactSummary: "Low",
              isSuggested: true,
            },
          ],
        },
      ],
      [
        {
          id: "q-1",
          decisionId: "dec-1",
          question: "Where should submissions go?",
          reason: "Needed",
          priority: "high",
          status: "answered",
          answer: "Email",
        },
      ]
    );

    expect(graph.nodes.find((n) => n.id === "node-dec-1")?.status).toBe("approved");
    expect(graph.nodes.find((n) => n.id === "node-dec-1-opt-1")?.status).toBe("approved");
    expect(graph.nodes.find((n) => n.id === "node-q-1")?.status).toBe("answered");
  });
});
