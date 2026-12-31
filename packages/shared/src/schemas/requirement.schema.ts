import { z } from "zod";
import {
  RequirementCategorySchema,
  RequirementSourceSchema,
  RequirementStatusSchema,
} from "../enums.js";

export const RequirementSchema = z
  .object({
    id: z.string().min(1),
    category: RequirementCategorySchema,
    title: z.string().min(1).max(200),
    description: z.string().min(1).max(2000),
    status: RequirementStatusSchema,
    evidenceQuote: z.string().min(1).max(1000).nullable(),
    evidenceVerified: z.boolean().optional(),
    userVerified: z.boolean().optional(),
    whyItMatters: z.string().max(1000).optional(),
    source: RequirementSourceSchema.default("ai_extracted"),
    userEdited: z.boolean().default(false),
  })
  .superRefine((req, ctx) => {
    if (req.status === "missing") {
      if (req.evidenceQuote !== null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Missing requirements must have evidenceQuote set to null.",
          path: ["evidenceQuote"],
        });
      }
      if (!req.whyItMatters || req.whyItMatters.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Missing requirements must explain whyItMatters.",
          path: ["whyItMatters"],
        });
      }
    }
    if (
      (req.status === "confirmed" || req.status === "unclear") &&
      !req.evidenceQuote &&
      !req.userVerified
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Confirmed and unclear requirements require an evidenceQuote or explicit user verification.",
        path: ["evidenceQuote"],
      });
    }
  });

export type Requirement = z.infer<typeof RequirementSchema>;
