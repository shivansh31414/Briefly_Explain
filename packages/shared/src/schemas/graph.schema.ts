import { z } from "zod";
import { RequirementStatusSchema } from "../enums.js";

export const GraphNodeStatusSchema = z.union([
  RequirementStatusSchema,
  z.enum(["approved", "suggested", "unresolved", "open", "answered"]),
]);
export type GraphNodeStatus = z.infer<typeof GraphNodeStatusSchema>;

export const GraphNodeSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  label: z.string().min(1).max(200),
  status: GraphNodeStatusSchema.optional(),
  sourceId: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type GraphNode = z.infer<typeof GraphNodeSchema>;

export const GraphEdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  type: z.string().min(1),
  label: z.string().max(120).optional(),
});

export type GraphEdge = z.infer<typeof GraphEdgeSchema>;

export const KnowledgeGraphSchema = z.object({
  nodes: z.array(GraphNodeSchema),
  edges: z.array(GraphEdgeSchema),
});

export type KnowledgeGraph = z.infer<typeof KnowledgeGraphSchema>;
