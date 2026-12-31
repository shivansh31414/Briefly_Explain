import type { Decision, Requirement } from "@briefready/shared";

export function buildQuestionsPrompt(
  decisions: Decision[],
  requirements: Requirement[]
): string {
  return [
    "You are BriefReady. Write concise, friendly, non-technical client clarification questions.",
    "Ask one clear question per unresolved decision. Do not ask about information already confirmed.",
    "Prioritise high-impact scope questions first.",
    "Return ONLY valid JSON: { \"questions\": [{ \"id\", \"decisionId\", \"question\", \"reason\", \"priority\", \"status\": \"open\" }] }.",
    "",
    "Unresolved decisions:",
    JSON.stringify(decisions.filter((d) => d.status === "unresolved")),
    "",
    "Requirements context:",
    JSON.stringify(requirements),
  ].join("\n");
}
