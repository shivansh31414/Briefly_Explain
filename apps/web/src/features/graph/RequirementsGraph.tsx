import { useMemo, useState } from "react";
import {
  Background,
  Controls,
  ReactFlow,
  type Edge,
  type Node,
} from "@xyflow/react";
import { List, Network, Quote } from "lucide-react";
import type { GraphNode, KnowledgeGraph } from "@briefready/shared";
import { Badge, type BadgeVariant } from "../../components/ui/Badge";

interface RequirementsGraphProps {
  graph: KnowledgeGraph;
}

const NODE_STYLE_BY_STATUS: Record<
  string,
  { bg: string; border: string; text: string; dashed?: boolean }
> = {
  confirmed: { bg: "#ecfdf5", border: "#10b981", text: "#065f46" },
  unclear: { bg: "#fffbeb", border: "#f59e0b", text: "#92400e" },
  missing: { bg: "#fff1f2", border: "#f43f5e", text: "#9f1239" },
  approved: { bg: "#eff6ff", border: "#3b82f6", text: "#1e40af" },
  suggested: { bg: "#f5f3ff", border: "#8b5cf6", text: "#5b21b6", dashed: true },
  open: { bg: "#f8fafc", border: "#64748b", text: "#334155" },
  answered: { bg: "#eff6ff", border: "#3b82f6", text: "#1e40af" },
};

function layoutGraphNodes(nodes: GraphNode[]): Node[] {
  const columns: Record<"project" | "req" | "decision" | "leaf", GraphNode[]> = {
    project: [],
    req: [],
    decision: [],
    leaf: [],
  };

  for (const n of nodes) {
    if (n.type === "project") columns.project.push(n);
    else if (n.type === "decision") columns.decision.push(n);
    else if (n.type === "option" || n.type === "question") columns.leaf.push(n);
    else columns.req.push(n);
  }

  const colX: Record<"project" | "req" | "decision" | "leaf", number> = {
    project: 0,
    req: 260,
    decision: 560,
    leaf: 860,
  };
  const rowGap = 94;

  const positioned: Node[] = [];
  (Object.keys(columns) as Array<"project" | "req" | "decision" | "leaf">).forEach((colKey) => {
    const list = columns[colKey];
    list.forEach((n, idx) => {
      const styleCfg = NODE_STYLE_BY_STATUS[n.status ?? "open"] ?? NODE_STYLE_BY_STATUS.open;
      positioned.push({
        id: n.id,
        position: {
          x: colX[colKey],
          y: idx * rowGap + 24,
        },
        data: {
          label: (
            <div className="text-left">
              <div className="text-[10px] font-semibold uppercase tracking-wider opacity-70">
                {n.type.replace("_", " ")}
              </div>
              <div className="mt-0.5 text-xs font-medium leading-snug">{n.label}</div>
            </div>
          ),
        },
        style: {
          background: styleCfg.bg,
          border: `1.5px ${styleCfg.dashed ? "dashed" : "solid"} ${styleCfg.border}`,
          color: styleCfg.text,
          borderRadius: 10,
          padding: "8px 12px",
          width: 215,
          boxShadow: "0 1px 2px rgba(15, 23, 42, 0.06)",
        },
      });
    });
  });

  return positioned;
}

export function RequirementsGraph({ graph }: RequirementsGraphProps) {
  const [viewMode, setViewMode] = useState<"graph" | "list">("graph");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    graph.nodes[0]?.id ?? null
  );

  const flowNodes = useMemo(() => layoutGraphNodes(graph.nodes), [graph.nodes]);

  const flowEdges = useMemo<Edge[]>(
    () =>
      graph.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        animated: e.type === "REQUIRES_DECISION" && e.label !== "Approved",
        style: {
          stroke: e.type === "SUGGESTS_OPTION" ? "#8b5cf6" : "#94a3b8",
          strokeDasharray: e.type === "SUGGESTS_OPTION" ? "4 4" : undefined,
          strokeWidth: 1.5,
        },
        labelStyle: { fontSize: 10, fill: "#475569" },
      })),
    [graph.edges]
  );

  const selectedNode = useMemo(
    () => graph.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [graph.nodes, selectedNodeId]
  );

  const connectedEdges = useMemo(
    () =>
      selectedNodeId
        ? graph.edges.filter(
            (e) => e.source === selectedNodeId || e.target === selectedNodeId
          )
        : [],
    [graph.edges, selectedNodeId]
  );

  const nodeLabelById = useMemo(
    () => new Map(graph.nodes.map((n) => [n.id, n.label])),
    [graph.nodes]
  );

  const statusToBadge = (status?: string): BadgeVariant => {
    if (
      status === "confirmed" ||
      status === "unclear" ||
      status === "missing" ||
      status === "approved" ||
      status === "suggested"
    ) {
      return status;
    }
    return "neutral";
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="confirmed">Confirmed</Badge>
          <Badge variant="unclear">Unclear</Badge>
          <Badge variant="missing">Missing / Unresolved</Badge>
          <Badge variant="approved">Approved</Badge>
          <Badge variant="suggested">Suggested</Badge>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("graph")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium ${
              viewMode === "graph"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Network className="h-3.5 w-3.5" />
            Graph view
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium ${
              viewMode === "list"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <List className="h-3.5 w-3.5" />
            List view
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {viewMode === "graph" ? (
            <div className="h-[520px] w-full overflow-hidden rounded-xl border border-slate-200 bg-white">
              <ReactFlow
                nodes={flowNodes}
                edges={flowEdges}
                fitView
                onNodeClick={(_evt, node) => setSelectedNodeId(node.id)}
                proOptions={{ hideAttribution: true }}
              >
                <Background gap={16} color="#e2e8f0" />
                <Controls />
              </ReactFlow>
            </div>
          ) : (
            <div className="max-h-[520px] space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4">
              {graph.nodes.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNodeId(node.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm transition ${
                    selectedNodeId === node.id
                      ? "border-slate-900 bg-slate-50"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div>
                    <span className="mr-2 text-[11px] font-semibold uppercase text-slate-400">
                      {node.type.replace("_", " ")}
                    </span>
                    <span className="font-medium text-slate-800">{node.label}</span>
                  </div>
                  {node.status && (
                    <Badge variant={statusToBadge(node.status)}>{node.status}</Badge>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <aside className="rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Node inspector
          </h3>
          {!selectedNode ? (
            <p className="mt-3 text-sm text-slate-500">
              Select a node in the graph or list to inspect details and relationships.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium uppercase text-slate-600">
                  {selectedNode.type.replace("_", " ")}
                </span>
                {selectedNode.status && (
                  <Badge variant={statusToBadge(selectedNode.status)}>
                    {selectedNode.status}
                  </Badge>
                )}
              </div>

              <h4 className="text-sm font-semibold text-slate-900">{selectedNode.label}</h4>

              {typeof selectedNode.metadata?.description === "string" && (
                <p className="text-xs leading-relaxed text-slate-600">
                  {selectedNode.metadata.description}
                </p>
              )}

              {typeof selectedNode.metadata?.explanation === "string" && (
                <p className="text-xs leading-relaxed text-slate-600">
                  {selectedNode.metadata.explanation}
                </p>
              )}

              {typeof selectedNode.metadata?.evidenceQuote === "string" && (
                <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs italic text-slate-700">
                  <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>“{selectedNode.metadata.evidenceQuote}”</span>
                </div>
              )}

              {typeof selectedNode.metadata?.whyItMatters === "string" && (
                <p className="text-xs text-slate-600">
                  <span className="font-medium text-slate-800">Why it matters:</span>{" "}
                  {selectedNode.metadata.whyItMatters}
                </p>
              )}

              {typeof selectedNode.metadata?.impactSummary === "string" && (
                <p className="text-xs text-slate-600">
                  <span className="font-medium text-slate-800">Impact:</span>{" "}
                  {selectedNode.metadata.impactSummary}
                </p>
              )}

              <div className="border-t border-slate-100 pt-3">
                <h5 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Relationships ({connectedEdges.length})
                </h5>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  {connectedEdges.map((e) => {
                    const isOutgoing = e.source === selectedNode.id;
                    const otherId = isOutgoing ? e.target : e.source;
                    return (
                      <li key={e.id} className="rounded bg-slate-50 px-2 py-1.5">
                        <span className="font-medium text-slate-800">
                          {isOutgoing ? e.type : `← ${e.type}`}
                        </span>{" "}
                        {nodeLabelById.get(otherId) ?? otherId}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
