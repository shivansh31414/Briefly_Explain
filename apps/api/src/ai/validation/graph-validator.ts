import type { KnowledgeGraph } from "@briefready/shared";

export interface GraphValidationResult {
  valid: boolean;
  errors: string[];
  sanitizedGraph: KnowledgeGraph;
}

/**
 * Validates that:
 * 1. All node IDs are unique.
 * 2. All edge IDs are unique.
 * 3. Every edge's source and target exist in the node set.
 */
export function validateKnowledgeGraph(graph: KnowledgeGraph): GraphValidationResult {
  const errors: string[] = [];
  const nodeIds = new Set<string>();
  const uniqueNodes = [];

  for (const node of graph.nodes) {
    if (nodeIds.has(node.id)) {
      errors.push(`Duplicate node ID detected: "${node.id}".`);
      continue;
    }
    nodeIds.add(node.id);
    uniqueNodes.push(node);
  }

  const edgeIds = new Set<string>();
  const validEdges = [];

  for (const edge of graph.edges) {
    if (edgeIds.has(edge.id)) {
      errors.push(`Duplicate edge ID detected: "${edge.id}".`);
      continue;
    }
    if (!nodeIds.has(edge.source)) {
      errors.push(`Edge "${edge.id}" references missing source node "${edge.source}".`);
      continue;
    }
    if (!nodeIds.has(edge.target)) {
      errors.push(`Edge "${edge.id}" references missing target node "${edge.target}".`);
      continue;
    }
    edgeIds.add(edge.id);
    validEdges.push(edge);
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitizedGraph: {
      nodes: uniqueNodes,
      edges: validEdges,
    },
  };
}
