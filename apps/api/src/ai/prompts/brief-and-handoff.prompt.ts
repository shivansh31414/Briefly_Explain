import type { ProjectAnalysis } from "@briefready/shared";

export function buildBriefPrompt(project: ProjectAnalysis): string {
  return [
    "You are BriefReady. Generate an accurate, editable project brief strictly from:",
    "- Confirmed requirements",
    "- User-approved decisions",
    "Never include unapproved suggestions as confirmed scope. Label unresolved items clearly as 'To be confirmed'.",
    "Return ONLY valid JSON matching the ProjectBrief schema.",
    "",
    "Project state:",
    JSON.stringify({
      requirements: project.requirements,
      decisions: project.decisions,
      questions: project.questions,
    }),
  ].join("\n");
}

export function buildHandoffPrompt(project: ProjectAnalysis): string {
  return [
    "You are BriefReady. Generate an optional developer handoff package.",
    "Separate confirmed requirements, approved decisions, unresolved 'Do not assume' decisions, and Proposed technical recommendations.",
    "Every technical recommendation must be labelled 'proposed' unless explicitly specified or approved.",
    "Return ONLY valid JSON matching the DeveloperHandoff schema.",
    "",
    "Project state:",
    JSON.stringify({
      requirements: project.requirements,
      decisions: project.decisions,
      questions: project.questions,
    }),
  ].join("\n");
}
