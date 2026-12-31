import { describe, expect, it } from "vitest";
import { isQuoteInSource, validateEvidence } from "../ai/validation/evidence-validator.js";
import { validateKnowledgeGraph } from "../ai/validation/graph-validator.js";
import type { Requirement } from "@briefready/shared";

describe("evidence-validator", () => {
  it("matches exact substrings with case and whitespace normalization", () => {
    const source = "Build a  modern\nwebsite   for my business quickly.";
    expect(isQuoteInSource("modern website", source)).toBe(true);
    expect(isQuoteInSource("MODERN   WEBSITE", source)).toBe(true);
    expect(isQuoteInSource("completely invented phrase", source)).toBe(false);
  });

  it("downgrades confirmed requirements with fabricated quotes to unclear", () => {
    const source = "Build a website with a contact form.";
    const reqs: Requirement[] = [
      {
        id: "r1",
        category: "budget",
        title: "Budget",
        description: "Budget is $10,000",
        status: "confirmed",
        evidenceQuote: "budget is $10,000",
        source: "ai_extracted",
        userEdited: false,
      },
    ];

    const result = validateEvidence(reqs, source);
    expect(result.requirements[0]?.status).toBe("unclear");
    expect(result.requirements[0]?.evidenceVerified).toBe(false);
    expect(result.failedEvidenceIds).toContain("r1");
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("enforces null evidenceQuote for missing requirements", () => {
    const source = "Build a website.";
    const reqs: Requirement[] = [
      {
        id: "r2",
        category: "deadline",
        title: "Launch date",
        description: "Missing deadline",
        status: "missing",
        evidenceQuote: null,
        whyItMatters: "Needed to plan milestones.",
        source: "ai_extracted",
        userEdited: false,
      },
    ];

    const result = validateEvidence(reqs, source);
    expect(result.requirements[0]?.evidenceQuote).toBeNull();
    expect(result.requirements[0]?.whyItMatters).toBe("Needed to plan milestones.");
  });
});

describe("graph-validator", () => {
  it("rejects duplicate node IDs and dangling edges", () => {
    const res = validateKnowledgeGraph({
      nodes: [
        { id: "n1", type: "project", label: "Project" },
        { id: "n1", type: "feature", label: "Duplicate" },
        { id: "n2", type: "feature", label: "Valid" },
      ],
      edges: [
        { id: "e1", source: "n1", target: "n2", type: "HAS_FEATURE" },
        { id: "e2", source: "n1", target: "missing-node", type: "HAS_FEATURE" },
      ],
    });

    expect(res.valid).toBe(false);
    expect(res.sanitizedGraph.nodes).toHaveLength(2);
    expect(res.sanitizedGraph.edges).toHaveLength(1);
    expect(res.errors.length).toBe(2);
  });
});
