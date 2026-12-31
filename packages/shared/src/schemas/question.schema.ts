import { z } from "zod";
import { PrioritySchema, QuestionStatusSchema } from "../enums.js";

export const ClarificationQuestionSchema = z.object({
  id: z.string().min(1),
  decisionId: z.string().min(1),
  question: z.string().min(1).max(800),
  reason: z.string().min(1).max(600),
  priority: PrioritySchema,
  answer: z.string().max(2000).optional(),
  status: QuestionStatusSchema.default("open"),
});

export type ClarificationQuestion = z.infer<typeof ClarificationQuestionSchema>;
