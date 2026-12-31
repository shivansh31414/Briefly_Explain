import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  FileText,
  HelpCircle,
  LayoutDashboard,
  ListChecks,
  Network,
} from "lucide-react";
import type { ProjectAnalysis, ProjectBrief, Requirement } from "@briefready/shared";
import { Header } from "../components/layout/Header";
import { Badge } from "../components/ui/Badge";
import { RequestInput } from "../features/request/RequestInput";
import { OriginalRequestPanel } from "../features/request/OriginalRequestPanel";
import { RequirementList } from "../features/requirements/RequirementList";
import { RequirementsGraph } from "../features/graph/RequirementsGraph";
import { ClarifyPanel } from "../features/decisions/ClarifyPanel";
import { BriefView } from "../features/brief/BriefView";
import { HandoffView } from "../features/handoff/HandoffView";
import { apiClient, ApiClientError } from "../lib/api-client";
import { rebuildGraphLocal } from "../lib/graph-sync";
import { loadStoredProject, saveStoredProject } from "../lib/storage";

type WorkspaceTab =
  | "overview"
  | "requirements"
  | "graph"
  | "clarify"
  | "brief"
  | "handoff";

const TABS: Array<{ id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "requirements", label: "Requirements", icon: ListChecks },
  { id: "graph", label: "Graph", icon: Network },
  { id: "clarify", label: "Questions & Trade-offs", icon: HelpCircle },
  { id: "brief", label: "Brief", icon: FileText },
  { id: "handoff", label: "Developer Handoff", icon: Code2 },
];

export function App() {
  const [project, setProject] = useState<ProjectAnalysis | null>(() => loadStoredProject());
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("overview");
  const [highlightedQuote, setHighlightedQuote] = useState<string | null>(null);
  const [apiMode, setApiMode] = useState<"live" | "mock" | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loadingStage, setLoadingStage] = useState("");
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const [isLoadingTradeoffs, setIsLoadingTradeoffs] = useState(false);
  const [isRegeneratingBrief, setIsRegeneratingBrief] = useState(false);
  const [isGeneratingHandoff, setIsGeneratingHandoff] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .health()
      .then((res) => setApiMode(res.mode))
      .catch(() => setApiMode(null));
  }, []);

  useEffect(() => {
    saveStoredProject(project);
  }, [project]);

  function updateProjectWithGraph(next: ProjectAnalysis) {
    const graph = rebuildGraphLocal(next.requirements, next.decisions, next.questions);
    setProject({
      ...next,
      graph,
      updatedAt: new Date().toISOString(),
    });
  }

  async function handleAnalyze(originalRequest: string) {
    setIsAnalyzing(true);
    setAnalyzeError(null);
    setLoadingStage("Extracting requirements and verifying source evidence...");

    try {
      const result = await apiClient.analyzeRequest(originalRequest);
      setProject(result);
      setActiveTab("overview");
    } catch (err) {
      setAnalyzeError(
        err instanceof ApiClientError
          ? err.message
          : "Something went wrong while analysing the request."
      );
    } finally {
      setIsAnalyzing(false);
      setLoadingStage("");
    }
  }

  function handleStartNew() {
    if (
      window.confirm(
        "Start a new analysis? This will clear the current project saved in your browser."
      )
    ) {
      setProject(null);
      setHighlightedQuote(null);
      setActionError(null);
      setAnalyzeError(null);
      setActiveTab("overview");
    }
  }

  function handleUpdateRequirement(updated: Requirement) {
    if (!project) return;
    updateProjectWithGraph({
      ...project,
      requirements: project.requirements.map((r) => (r.id === updated.id ? updated : r)),
    });
  }

  function handleAddRequirement(added: Requirement) {
    if (!project) return;
    updateProjectWithGraph({
      ...project,
      requirements: [...project.requirements, added],
    });
  }

  function handleDeleteRequirement(id: string) {
    if (!project) return;
    updateProjectWithGraph({
      ...project,
      requirements: project.requirements.filter((r) => r.id !== id),
    });
  }

  function handleSelectOption(decisionId: string, optionId: string | undefined) {
    if (!project) return;
    updateProjectWithGraph({
      ...project,
      decisions: project.decisions.map((d) =>
        d.id === decisionId ? { ...d, selectedOptionId: optionId } : d
      ),
    });
  }

  function handleUpdateCustomAnswer(decisionId: string, customAnswer: string) {
    if (!project) return;
    updateProjectWithGraph({
      ...project,
      decisions: project.decisions.map((d) =>
        d.id === decisionId ? { ...d, customAnswer } : d
      ),
    });
  }

  function handleApproveDecision(decisionId: string) {
    if (!project) return;
    const target = project.decisions.find((d) => d.id === decisionId);
    if (!target) return;
    const chosenOpt = target.options.find((o) => o.id === target.selectedOptionId);
    const answerText = target.customAnswer?.trim() || chosenOpt?.label || "Approved";

    const nextDecisions = project.decisions.map((d) =>
      d.id === decisionId
        ? { ...d, status: "approved" as const, approvedAt: new Date().toISOString() }
        : d
    );
    const nextQuestions = project.questions.map((q) =>
      q.decisionId === decisionId
        ? { ...q, status: "answered" as const, answer: answerText }
        : q
    );

    updateProjectWithGraph({
      ...project,
      decisions: nextDecisions,
      questions: nextQuestions,
    });
  }

  function handleReopenDecision(decisionId: string) {
    if (!project) return;
    const nextDecisions = project.decisions.map((d) =>
      d.id === decisionId ? { ...d, status: "unresolved" as const, approvedAt: undefined } : d
    );
    const nextQuestions = project.questions.map((q) =>
      q.decisionId === decisionId ? { ...q, status: "open" as const } : q
    );
    updateProjectWithGraph({
      ...project,
      decisions: nextDecisions,
      questions: nextQuestions,
    });
  }

  async function handleGenerateTradeoffs() {
    if (!project) return;
    setIsLoadingTradeoffs(true);
    setActionError(null);
    try {
      const res = await apiClient.generateTradeoffs(project);
      setProject({
        ...project,
        decisions: res.decisions,
        graph: res.graph,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not generate trade-offs.");
    } finally {
      setIsLoadingTradeoffs(false);
    }
  }

  async function handleRegenerateBrief() {
    if (!project) return;
    setIsRegeneratingBrief(true);
    setActionError(null);
    try {
      const res = await apiClient.generateBrief(project);
      setProject({
        ...project,
        brief: res.brief,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not regenerate brief.");
    } finally {
      setIsRegeneratingBrief(false);
    }
  }

  async function handleGenerateHandoff() {
    if (!project) return;
    setIsGeneratingHandoff(true);
    setActionError(null);
    try {
      const res = await apiClient.generateHandoff(project);
      setProject({
        ...project,
        handoff: res.handoff,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not generate handoff.");
    } finally {
      setIsGeneratingHandoff(false);
    }
  }

  function handleChangeBrief(updated: ProjectBrief) {
    if (!project) return;
    setProject({
      ...project,
      brief: updated,
      updatedAt: new Date().toISOString(),
    });
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header
        mode={project?.mode ?? apiMode}
        hasProject={Boolean(project)}
        onStartNew={handleStartNew}
      />

      {!project ? (
        <RequestInput
          isLoading={isAnalyzing}
          loadingStage={loadingStage}
          error={analyzeError}
          apiMode={apiMode}
          onAnalyze={handleAnalyze}
        />
      ) : (
        <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
          <OriginalRequestPanel
            originalRequest={project.originalRequest}
            highlightedQuote={highlightedQuote}
          />

          {project.warnings.length > 0 && (
            <div className="no-print space-y-1.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              {project.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {actionError && (
            <div
              role="alert"
              className="no-print rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {actionError}
            </div>
          )}

          <nav
            aria-label="Workspace sections"
            className="no-print flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                    active
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {activeTab === "overview" && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <SummaryCard
                  label="Confirmed"
                  value={project.requirements.filter((r) => r.status === "confirmed").length}
                  hint="Explicitly backed by source quotes"
                  badgeVariant="confirmed"
                  onClick={() => setActiveTab("requirements")}
                />
                <SummaryCard
                  label="Unclear"
                  value={project.requirements.filter((r) => r.status === "unclear").length}
                  hint="Vague or conflicting phrasing"
                  badgeVariant="unclear"
                  onClick={() => setActiveTab("requirements")}
                />
                <SummaryCard
                  label="Missing"
                  value={project.requirements.filter((r) => r.status === "missing").length}
                  hint="Material gaps needing decisions"
                  badgeVariant="missing"
                  onClick={() => setActiveTab("requirements")}
                />
                <SummaryCard
                  label="Decisions approved"
                  value={`${project.decisions.filter((d) => d.status === "approved").length} / ${project.decisions.length}`}
                  hint="User-approved resolutions"
                  badgeVariant="approved"
                  onClick={() => setActiveTab("clarify")}
                />
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <h3 className="text-sm font-semibold text-slate-900">Recommended next steps</h3>
                  <ul className="mt-3 space-y-2.5 text-sm text-slate-700">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        Review <strong>Requirements</strong> to verify extracted quotes and edit any
                        items.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <span>
                        Explore the <strong>Graph</strong> (or its accessible list view) to see how
                        decisions affect scope.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                      <span>
                        Answer <strong>Questions &amp; Trade-offs</strong> and click{" "}
                        <em>Approve decision</em> to resolve uncertainty.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />
                      <span>
                        Sync, edit, and export your <strong>Brief</strong> (Markdown, JSON, or PDF).
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <h3 className="text-sm font-semibold text-slate-900">Status legend</h3>
                  <div className="mt-3 space-y-2 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Badge variant="confirmed">Confirmed</Badge>
                      <span>Explicitly stated in the original request with verified evidence.</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="unclear">Unclear</Badge>
                      <span>Mentioned with vague, subjective, or contradictory wording.</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="missing">Missing</Badge>
                      <span>Relevant detail omitted; no evidence quote fabricated.</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="approved">Approved</Badge>
                      <span>Explicitly approved by the user after clarification.</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="suggested">Suggested</Badge>
                      <span>Advisory option only — never treated as committed scope.</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "requirements" && (
            <RequirementList
              requirements={project.requirements}
              originalRequest={project.originalRequest}
              onHighlightQuote={setHighlightedQuote}
              onUpdate={handleUpdateRequirement}
              onAdd={handleAddRequirement}
              onDelete={handleDeleteRequirement}
            />
          )}

          {activeTab === "graph" && <RequirementsGraph graph={project.graph} />}

          {activeTab === "clarify" && (
            <ClarifyPanel
              decisions={project.decisions}
              questions={project.questions}
              onSelectOption={handleSelectOption}
              onUpdateCustomAnswer={handleUpdateCustomAnswer}
              onApproveDecision={handleApproveDecision}
              onReopenDecision={handleReopenDecision}
              onGenerateTradeoffs={handleGenerateTradeoffs}
              isLoadingTradeoffs={isLoadingTradeoffs}
            />
          )}

          {activeTab === "brief" && project.brief && (
            <BriefView
              project={project}
              brief={project.brief}
              isRegenerating={isRegeneratingBrief}
              onChangeBrief={handleChangeBrief}
              onRegenerate={handleRegenerateBrief}
            />
          )}

          {activeTab === "handoff" && (
            <HandoffView
              handoff={project.handoff}
              isGenerating={isGeneratingHandoff}
              onGenerate={handleGenerateHandoff}
            />
          )}
        </main>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  hint,
  badgeVariant,
  onClick,
}: {
  label: string;
  value: number | string;
  hint: string;
  badgeVariant: "confirmed" | "unclear" | "missing" | "approved";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-slate-400"
    >
      <div className="flex items-center justify-between gap-2">
        <Badge variant={badgeVariant}>{label}</Badge>
      </div>
      <div className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">{value}</div>
      <div className="mt-1 text-xs text-slate-500">{hint}</div>
    </button>
  );
}
