import { z } from "zod";
import { MAX_REQUEST_LENGTH, MIN_REQUEST_LENGTH } from "../enums.js";
import { RequirementSchema } from "./requirement.schema.js";
import { DecisionSchema } from "./decision.schema.js";
import { ClarificationQuestionSchema } from "./question.schema.js";
import { KnowledgeGraphSchema } from "./graph.schema.js";
import { ProjectBriefSchema } from "./brief.schema.js";
import { DeveloperHandoffSchema } from "./handoff.schema.js";

export const ProjectAnalysisSchema = z.object({
  id: z.string().min(1),
  originalRequest: z.string().min(MIN_REQUEST_LENGTH).max(MAX_REQUEST_LENGTH),
  createdAt: z.string(),
  updatedAt: z.string(),
  mode: z.enum(["live", "mock"]).default("mock"),
  warnings: z.array(z.string()).default([]),
  requirements: z.array(RequirementSchema),
  decisions: z.array(DecisionSchema),
  questions: z.array(ClarificationQuestionSchema),
  graph: KnowledgeGraphSchema,
  brief: ProjectBriefSchema.optional(),
  handoff: DeveloperHandoffSchema.optional(),
});

export type ProjectAnalysis = z.infer<typeof ProjectAnalysisSchema>;

export const AnalyzeRequestBodySchema = z.object({
  originalRequest: z
    .string()
    .trim()
    .min(MIN_REQUEST_LENGTH, `Please paste at least ${MIN_REQUEST_LENGTH} characters describing the project request.`)
    .max(MAX_REQUEST_LENGTH, `Request exceeds the maximum length of ${MAX_REQUEST_LENGTH.toLocaleString()} characters.`),
});
export type AnalyzeRequestBody = z.infer<typeof AnalyzeRequestBodySchema>;

export const FollowUpProjectBodySchema = z.object({
  project: ProjectAnalysisSchema,
  decisionIds: z.array(z.string()).optional(),
});
export type FollowUpProjectBody = z.infer<typeof FollowUpProjectBodySchema>;

export const ApiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  requestId: z.string().optional(),
  details: z.unknown().optional(),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: {
    requestId?: string;
    mode?: "live" | "mock";
  };
}

export interface ApiErrorResponse {
  success: false;
  error: ApiError;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
