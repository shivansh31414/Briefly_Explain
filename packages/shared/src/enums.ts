import { z } from "zod";

export const RequirementStatusSchema = z.enum(["confirmed", "unclear", "missing"]);
export type RequirementStatus = z.infer<typeof RequirementStatusSchema>;

export const RequirementCategorySchema = z.enum([
  "deliverable",
  "feature",
  "page",
  "content",
  "design",
  "constraint",
  "deadline",
  "budget",
  "responsibility",
  "acceptance_criterion",
  "dependency",
  "other",
]);
export type RequirementCategory = z.infer<typeof RequirementCategorySchema>;

export const RequirementSourceSchema = z.enum(["ai_extracted", "user_added"]);
export type RequirementSource = z.infer<typeof RequirementSourceSchema>;

export const ImpactAreaSchema = z.enum([
  "scope",
  "timeline",
  "cost",
  "technical",
  "experience",
  "maintenance",
]);
export type ImpactArea = z.infer<typeof ImpactAreaSchema>;

export const PrioritySchema = z.enum(["high", "medium", "low"]);
export type Priority = z.infer<typeof PrioritySchema>;

export const DecisionStatusSchema = z.enum(["unresolved", "approved"]);
export type DecisionStatus = z.infer<typeof DecisionStatusSchema>;

export const QuestionStatusSchema = z.enum(["open", "answered"]);
export type QuestionStatus = z.infer<typeof QuestionStatusSchema>;

export const GraphNodeTypeSchema = z.enum([
  "project",
  "requirement",
  "deliverable",
  "feature",
  "constraint",
  "responsibility",
  "decision",
  "question",
  "acceptance_criterion",
  "risk",
  "option",
]);
export type GraphNodeType = z.infer<typeof GraphNodeTypeSchema>;

export const GraphEdgeTypeSchema = z.enum([
  "HAS_DELIVERABLE",
  "HAS_FEATURE",
  "CONSTRAINED_BY",
  "ASSIGNED_TO",
  "DEPENDS_ON",
  "REQUIRES_DECISION",
  "RESOLVED_BY",
  "VERIFIED_BY",
  "AFFECTS",
  "EVIDENCED_BY",
  "SUGGESTS_OPTION",
]);
export type GraphEdgeType = z.infer<typeof GraphEdgeTypeSchema>;

export const MAX_REQUEST_LENGTH = 12000;
export const MIN_REQUEST_LENGTH = 10;
export const PROJECT_STORAGE_KEY = "briefready:project:v1";
