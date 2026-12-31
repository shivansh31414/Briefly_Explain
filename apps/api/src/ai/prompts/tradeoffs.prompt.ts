import type { Decision, Requirement } from "@briefready/shared";

export function buildTradeoffsPrompt(
  decisions: Decision[],
  requirements: Requirement[]
): string {
  return [
    "You are BriefReady. For each provided decision, suggest 2 to 3 balanced plain-language options.",
    "Every option MUST have isSuggested: true. Never present a suggestion as confirmed.",
    "Do not invent exact financial costs or durations; use qualitative impact wording.",
    "Return ONLY valid JSON: { \"decisions\": [ { \"id\", \"options\": [ ... ] } ] }.",
    "",
    "Target decisions:",
    JSON.stringify(decisions),
    "",
    "Requirements context:",
    JSON.stringify(requirements),
  ].join("\n");
}
