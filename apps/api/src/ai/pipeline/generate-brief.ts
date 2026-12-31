import type {
  ChecklistItem,
  ProjectAnalysis,
  ProjectBrief,
} from "@briefready/shared";

/**
 * Generates an editable ProjectBrief strictly from:
 * - Confirmed requirements (never unclear/missing items)
 * - User-approved decisions (never unapproved suggested options)
 * Unresolved items are explicitly listed as "To be confirmed".
 */
export function generateBriefDeterministic(project: ProjectAnalysis): ProjectBrief {
  const confirmed = project.requirements.filter((r) => r.status === "confirmed");
  const unclear = project.requirements.filter((r) => r.status === "unclear");
  const missing = project.requirements.filter((r) => r.status === "missing");

  const approvedDecisions = project.decisions.filter((d) => d.status === "approved");
  const unresolvedDecisions = project.decisions.filter((d) => d.status === "unresolved");

  const deliverables = confirmed.filter((r) => r.category === "deliverable");
  const featuresAndPages = confirmed.filter(
    (r) => r.category === "feature" || r.category === "page" || r.category === "content" || r.category === "design"
  );
  const constraintsAndResp = confirmed.filter(
    (r) =>
      r.category === "constraint" ||
      r.category === "deadline" ||
      r.category === "budget" ||
      r.category === "responsibility" ||
      r.category === "dependency"
  );
  const acceptance = confirmed.filter((r) => r.category === "acceptance_criterion");

  const approvedLines = approvedDecisions.map((d) => {
    const chosenOption = d.selectedOptionId
      ? d.options.find((o) => o.id === d.selectedOptionId)
      : undefined;
    const resolution = d.customAnswer?.trim()
      ? d.customAnswer.trim()
      : chosenOption
      ? chosenOption.label
      : "Approved by user";
    return `[Approved] ${d.title}: ${resolution}`;
  });

  const openDecisionLines = [
    ...unresolvedDecisions.map(
      (d) => `[To be confirmed] ${d.title} (${d.priority} priority) — ${d.reason}`
    ),
    ...unclear.map(
      (r) => `[To be confirmed] Clarify "${r.title}"${r.evidenceQuote ? ` ("${r.evidenceQuote}")` : ""}`
    ),
    ...missing
      .filter((m) => !unresolvedDecisions.some((d) => d.affectedRequirementIds.includes(m.id)))
      .map((m) => `[To be confirmed] ${m.title} — ${m.whyItMatters ?? m.description}`),
  ];

  const checklist: ChecklistItem[] = [
    ...deliverables.map((r) => ({
      id: `chk-${r.id}`,
      text: r.title,
      completed: false,
      origin: "confirmed" as const,
      sourceId: r.id,
    })),
    ...featuresAndPages.map((r) => ({
      id: `chk-${r.id}`,
      text: r.title,
      completed: false,
      origin: "confirmed" as const,
      sourceId: r.id,
    })),
    ...approvedDecisions.map((d) => ({
      id: `chk-${d.id}`,
      text: `${d.title}: ${
        d.customAnswer?.trim() ||
        d.options.find((o) => o.id === d.selectedOptionId)?.label ||
        "Approved"
      }`,
      completed: false,
      origin: "approved" as const,
      sourceId: d.id,
    })),
  ];

  const primaryDeliverableTitle = deliverables[0]?.title ?? "Project Brief";
  const overviewParts = [
    deliverables.length > 0
      ? `Confirmed deliverable scope includes: ${deliverables.map((d) => d.title).join(", ")}.`
      : "Core deliverable scope is To be confirmed based on the original request.",
    `Current analysis contains ${confirmed.length} confirmed requirement(s), ${approvedDecisions.length} approved decision(s), and ${unresolvedDecisions.length + unclear.length} item(s) still awaiting clarification.`,
  ];

  const objectives =
    deliverables.length > 0
      ? deliverables.map((d) => d.description)
      : ["To be confirmed — define primary business goals with the client."];

  const clientQuestions = project.questions
    .slice()
    .sort((a, b) => {
      const rank = { high: 0, medium: 1, low: 2 };
      return rank[a.priority] - rank[b.priority];
    })
    .map((q) => ({
      id: q.id,
      question: q.question,
      priority: q.priority,
      status: q.status,
    }));

  return {
    generatedAt: new Date().toISOString(),
    userEdited: false,
    title: primaryDeliverableTitle === "Core digital deliverable" ? "Website Project Brief" : primaryDeliverableTitle,
    overview: overviewParts.join(" "),
    objectives,
    confirmedDeliverables: deliverables.map((r) => `${r.title} — ${r.description}`),
    confirmedRequirements: featuresAndPages.map((r) => `${r.title} — ${r.description}`),
    approvedDecisions: approvedLines,
    constraintsAndResponsibilities: constraintsAndResp.map((r) => `${r.title} — ${r.description}`),
    deliverablesChecklist: checklist,
    acceptanceCriteria:
      acceptance.length > 0
        ? acceptance.map((r) => `${r.title} — ${r.description}`)
        : ["To be confirmed — no explicit acceptance criteria were specified or approved."],
    openDecisions:
      openDecisionLines.length > 0
        ? openDecisionLines
        : ["No open decisions remain."],
    clientQuestions,
    notice:
      "Only explicitly confirmed requirements and user-approved decisions are treated as committed scope. Unresolved items are marked To be confirmed.",
  };
}
