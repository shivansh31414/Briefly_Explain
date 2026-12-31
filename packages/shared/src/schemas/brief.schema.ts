import { z } from "zod";
import { PrioritySchema } from "../enums.js";

export const ChecklistItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1).max(400),
  completed: z.boolean().default(false),
  origin: z.enum(["confirmed", "approved", "tbc"]),
  sourceId: z.string().optional(),
});
export type ChecklistItem = z.infer<typeof ChecklistItemSchema>;

export const BriefQuestionItemSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  priority: PrioritySchema,
  status: z.enum(["open", "answered"]),
});

export const ProjectBriefSchema = z.object({
  generatedAt: z.string(),
  userEdited: z.boolean().default(false),
  title: z.string().min(1).max(200),
  overview: z.string().max(4000),
  objectives: z.array(z.string()).default([]),
  confirmedDeliverables: z.array(z.string()).default([]),
  confirmedRequirements: z.array(z.string()).default([]),
  approvedDecisions: z.array(z.string()).default([]),
  constraintsAndResponsibilities: z.array(z.string()).default([]),
  deliverablesChecklist: z.array(ChecklistItemSchema).default([]),
  acceptanceCriteria: z.array(z.string()).default([]),
  openDecisions: z.array(z.string()).default([]),
  clientQuestions: z.array(BriefQuestionItemSchema).default([]),
  notice: z.string().default(
    "This brief only treats explicitly stated requirements and user-approved decisions as confirmed scope. Unresolved items are marked To be confirmed."
  ),
});

export type ProjectBrief = z.infer<typeof ProjectBriefSchema>;
