import { z } from "zod";

export const ProposedStackItemSchema = z.object({
  layer: z.string().min(1),
  choice: z.string().min(1),
  status: z.enum(["confirmed", "proposed"]),
  rationale: z.string().min(1),
  tradeoff: z.string().min(1),
});
export type ProposedStackItem = z.infer<typeof ProposedStackItemSchema>;

export const ModuleResponsibilitySchema = z.object({
  name: z.string().min(1),
  responsibility: z.string().min(1),
  dependencies: z.array(z.string()).default([]),
  status: z.enum(["confirmed", "proposed"]).default("proposed"),
});

export const DeveloperHandoffSchema = z.object({
  generatedAt: z.string(),
  scopeReadiness: z.enum(["ready", "partial", "blocked_by_ambiguity"]),
  blockers: z.array(z.string()).default([]),
  confirmedRequirements: z.array(z.string()).default([]),
  approvedDecisions: z.array(z.string()).default([]),
  unresolvedDoNotAssume: z.array(z.string()).default([]),
  proposedStack: z.array(ProposedStackItemSchema).default([]),
  architectureSummary: z.string(),
  suggestedFileTree: z.string(),
  modules: z.array(ModuleResponsibilitySchema).default([]),
  implementationSequence: z.array(z.string()).default([]),
  testingChecklist: z.array(z.string()).default([]),
  agentPrompt: z.string(),
  disclaimer: z.string().default(
    "All technical recommendations in this handoff are labelled Proposed unless explicitly specified or approved by the user."
  ),
});

export type DeveloperHandoff = z.infer<typeof DeveloperHandoffSchema>;
