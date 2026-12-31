import type { ProjectAnalysis, ProjectBrief } from "@briefready/shared";

export function briefToMarkdown(brief: ProjectBrief, project?: ProjectAnalysis): string {
  const lines: string[] = [
    `# ${brief.title}`,
    "",
    `> ${brief.notice}`,
    "",
    "## 1. Project Overview",
    brief.overview,
    "",
    "## 2. Objectives",
    ...brief.objectives.map((o) => `- ${o}`),
    "",
    "## 3. Confirmed Deliverables",
    ...(brief.confirmedDeliverables.length > 0
      ? brief.confirmedDeliverables.map((d) => `- ${d}`)
      : ["- To be confirmed"]),
    "",
    "## 4. Confirmed Features & Requirements",
    ...(brief.confirmedRequirements.length > 0
      ? brief.confirmedRequirements.map((r) => `- ${r}`)
      : ["- To be confirmed"]),
    "",
    "## 5. Approved Decisions",
    ...(brief.approvedDecisions.length > 0
      ? brief.approvedDecisions.map((d) => `- ${d}`)
      : ["- No decisions approved yet."]),
    "",
    "## 6. Constraints & Responsibilities",
    ...(brief.constraintsAndResponsibilities.length > 0
      ? brief.constraintsAndResponsibilities.map((c) => `- ${c}`)
      : ["- To be confirmed"]),
    "",
    "## 7. Deliverables Checklist",
    ...(brief.deliverablesChecklist.length > 0
      ? brief.deliverablesChecklist.map(
          (item) => `- [${item.completed ? "x" : " "}] ${item.text} _(${item.origin})_`
        )
      : ["- To be confirmed"]),
    "",
    "## 8. Acceptance Criteria",
    ...brief.acceptanceCriteria.map((a) => `- ${a}`),
    "",
    "## 9. Open Decisions / To be confirmed",
    ...brief.openDecisions.map((o) => `- ${o}`),
    "",
    "## 10. Prioritised Client Questions",
    ...(brief.clientQuestions.length > 0
      ? brief.clientQuestions.map(
          (q, i) => `${i + 1}. **[${q.priority.toUpperCase()} · ${q.status}]** ${q.question}`
        )
      : ["- None"]),
  ];

  if (project) {
    lines.push(
      "",
      "---",
      "",
      "### Original Client Request (Preserved Source Evidence)",
      "",
      "> " + project.originalRequest.replace(/\n/g, "\n> ")
    );
  }

  return lines.join("\n");
}
