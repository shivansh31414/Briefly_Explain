import type {
  ClarificationQuestion,
  Decision,
  GraphEdge,
  GraphNode,
  KnowledgeGraph,
  Requirement,
} from "@briefready/shared";
import { validateKnowledgeGraph } from "../validation/graph-validator.js";

/**
 * Deterministically builds a validated JSON KnowledgeGraph from requirements,
 * decisions, and clarification questions. Every node references a sourceId
 * where applicable and every edge points to existing node IDs.
 */
export function buildKnowledgeGraph(
  requirements: Requirement[],
  decisions: Decision[],
  questions: ClarificationQuestion[]
): KnowledgeGraph {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  let edgeSeq = 1;
  const nextEdgeId = () => `edge-${edgeSeq++}`;

  const projectNodeId = "node-project";
  nodes.push({
    id: projectNodeId,
    type: "project",
    label: "Project Request",
    status: "confirmed",
    metadata: {
      summary: "Immutable source client request",
    },
  });

  const reqNodeMap = new Map<string, string>();

  for (const req of requirements) {
    const nodeId = `node-${req.id}`;
    reqNodeMap.set(req.id, nodeId);

    const nodeType =
      req.category === "deliverable"
        ? "deliverable"
        : req.category === "feature" || req.category === "page"
        ? "feature"
        : req.category === "constraint" || req.category === "deadline" || req.category === "budget"
        ? "constraint"
        : req.category === "responsibility"
        ? "responsibility"
        : req.category === "acceptance_criterion"
        ? "acceptance_criterion"
        : "requirement";

    nodes.push({
      id: nodeId,
      type: nodeType,
      label: req.title,
      status: req.status,
      sourceId: req.id,
      metadata: {
        category: req.category,
        description: req.description,
        evidenceQuote: req.evidenceQuote,
        whyItMatters: req.whyItMatters,
        source: req.source,
        userEdited: req.userEdited,
        evidenceVerified: req.evidenceVerified,
      },
    });

    const edgeType =
      nodeType === "deliverable"
        ? "HAS_DELIVERABLE"
        : nodeType === "feature"
        ? "HAS_FEATURE"
        : nodeType === "constraint"
        ? "CONSTRAINED_BY"
        : nodeType === "responsibility"
        ? "ASSIGNED_TO"
        : nodeType === "acceptance_criterion"
        ? "VERIFIED_BY"
        : "AFFECTS";

    edges.push({
      id: nextEdgeId(),
      source: projectNodeId,
      target: nodeId,
      type: edgeType,
    });
  }

  const decNodeMap = new Map<string, string>();

  for (const dec of decisions) {
    const nodeId = `node-${dec.id}`;
    decNodeMap.set(dec.id, nodeId);

    nodes.push({
      id: nodeId,
      type: "decision",
      label: dec.title,
      status: dec.status === "approved" ? "approved" : "missing",
      sourceId: dec.id,
      metadata: {
        description: dec.description,
        reason: dec.reason,
        priority: dec.priority,
        impactAreas: dec.impactAreas,
        selectedOptionId: dec.selectedOptionId,
        customAnswer: dec.customAnswer,
        approvedAt: dec.approvedAt,
      },
    });

    if (dec.affectedRequirementIds.length > 0) {
      for (const reqId of dec.affectedRequirementIds) {
        const targetReqNode = reqNodeMap.get(reqId);
        if (targetReqNode) {
          edges.push({
            id: nextEdgeId(),
            source: targetReqNode,
            target: nodeId,
            type: "REQUIRES_DECISION",
            label: dec.status === "approved" ? "Approved" : "Needs decision",
          });
        }
      }
    } else {
      edges.push({
        id: nextEdgeId(),
        source: projectNodeId,
        target: nodeId,
        type: "REQUIRES_DECISION",
      });
    }

    // Add suggested option nodes for unresolved decisions or highlight the approved option
    for (const opt of dec.options) {
      const optNodeId = `node-${dec.id}-${opt.id}`;
      const isApprovedChoice = dec.status === "approved" && dec.selectedOptionId === opt.id;
      nodes.push({
        id: optNodeId,
        type: "option",
        label: opt.label,
        status: isApprovedChoice ? "approved" : "suggested",
        sourceId: opt.id,
        metadata: {
          explanation: opt.explanation,
          impactSummary: opt.impactSummary,
          benefits: opt.benefits,
          tradeoffs: opt.tradeoffs,
          isSuggested: true,
          approvedChoice: isApprovedChoice,
        },
      });
      edges.push({
        id: nextEdgeId(),
        source: nodeId,
        target: optNodeId,
        type: isApprovedChoice ? "RESOLVED_BY" : "SUGGESTS_OPTION",
        label: isApprovedChoice ? "Approved" : "Suggested",
      });
    }
  }

  for (const q of questions) {
    const qNodeId = `node-${q.id}`;
    nodes.push({
      id: qNodeId,
      type: "question",
      label: q.question.length > 64 ? `${q.question.slice(0, 61)}...` : q.question,
      status: q.status,
      sourceId: q.id,
      metadata: {
        question: q.question,
        reason: q.reason,
        priority: q.priority,
        answer: q.answer,
        decisionId: q.decisionId,
      },
    });

    const decNodeId = decNodeMap.get(q.decisionId);
    if (decNodeId) {
      edges.push({
        id: nextEdgeId(),
        source: decNodeId,
        target: qNodeId,
        type: "RESOLVED_BY",
        label: q.status === "answered" ? "Answered" : "Open",
      });
    }
  }

  const validation = validateKnowledgeGraph({ nodes, edges });
  return validation.sanitizedGraph;
}
