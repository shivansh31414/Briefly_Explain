import { z } from "zod";
import { DecisionStatusSchema, ImpactAreaSchema, PrioritySchema } from "../enums.js";

export const DecisionOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(200),
  explanation: z.string().min(1).max(1000),
  benefits: z.array(z.string().min(1).max(400)).default([]),
  tradeoffs: z.array(z.string().min(1).max(400)).default([]),
  impactSummary: z.string().min(1).max(500),
  isSuggested: z.literal(true),
});

export type DecisionOption = z.infer<typeof DecisionOptionSchema>;

export const DecisionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(240),
  description: z.string().min(1).max(2000),
  reason: z.string().min(1).max(1000),
  impactAreas: z.array(ImpactAreaSchema).min(1),
  priority: PrioritySchema,
  status: DecisionStatusSchema.default("unresolved"),
  affectedRequirementIds: z.array(z.string()).default([]),
  options: z.array(DecisionOptionSchema).default([]),
  selectedOptionId: z.string().optional(),
  customAnswer: z.string().max(2000).optional(),
  approvedAt: z.string().optional(),
});

export type Decision = z.infer<typeof DecisionSchema>;
