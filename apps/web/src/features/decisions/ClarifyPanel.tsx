import { useState } from "react";
import { CheckCircle2, Copy, Check, RotateCcw, Sparkles } from "lucide-react";
import type { ClarificationQuestion, Decision } from "@briefready/shared";
import { Badge } from "../../components/ui/Badge";
import { copyToClipboard } from "../../lib/clipboard";

interface ClarifyPanelProps {
  decisions: Decision[];
  questions: ClarificationQuestion[];
  onSelectOption: (decisionId: string, optionId: string | undefined) => void;
  onUpdateCustomAnswer: (decisionId: string, answer: string) => void;
  onApproveDecision: (decisionId: string) => void;
  onReopenDecision: (decisionId: string) => void;
  onGenerateTradeoffs: () => void;
  isLoadingTradeoffs: boolean;
}

export function ClarifyPanel({
  decisions,
  questions,
  onSelectOption,
  onUpdateCustomAnswer,
  onApproveDecision,
  onReopenDecision,
  onGenerateTradeoffs,
  isLoadingTradeoffs,
}: ClarifyPanelProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const sortedQuestions = [...questions].sort((a, b) => {
    const rank = { high: 0, medium: 1, low: 2 };
    return rank[a.priority] - rank[b.priority];
  });

  async function handleCopy(id: string, text: string) {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    }
  }

  async function handleCopyAll() {
    const text = sortedQuestions
      .map(
        (q, i) =>
          `${i + 1}. [${q.priority.toUpperCase()}] ${q.question}`
      )
      .join("\n");
    await handleCopy("all", text);
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Prioritised client questions ({sortedQuestions.length})
            </h3>
            <p className="text-xs text-slate-500">
              Plain-language questions you can copy and send straight to the client.
            </p>
          </div>
          {sortedQuestions.length > 0 && (
            <button
              type="button"
              onClick={handleCopyAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {copiedId === "all" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied all
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy all questions
                </>
              )}
            </button>
          )}
        </div>

        {sortedQuestions.length === 0 ? (
          <p className="text-sm text-slate-500">
            No open clarification questions remain.
          </p>
        ) : (
          <ol className="space-y-2.5">
            {sortedQuestions.map((q) => (
              <li
                key={q.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={q.priority}>{q.priority} priority</Badge>
                    <Badge variant={q.status === "answered" ? "approved" : "neutral"}>
                      {q.status}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium text-slate-900">{q.question}</p>
                  <p className="text-xs text-slate-500">{q.reason}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(q.id, q.question)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {copiedId === q.id ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy
                    </>
                  )}
                </button>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Unresolved decisions &amp; suggested trade-offs ({decisions.length})
            </h3>
            <p className="text-xs text-slate-500">
              Suggested options are never treated as confirmed until you explicitly click Approve decision.
            </p>
          </div>
          <button
            type="button"
            disabled={isLoadingTradeoffs || decisions.every((d) => d.status === "approved")}
            onClick={onGenerateTradeoffs}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isLoadingTradeoffs ? "Generating..." : "Refresh trade-offs"}
          </button>
        </div>

        {decisions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No unresolved decisions detected for this request.
          </div>
        ) : (
          decisions.map((dec) => {
            const isApproved = dec.status === "approved";
            const canApprove = Boolean(dec.selectedOptionId || dec.customAnswer?.trim());

            return (
              <article
                key={dec.id}
                className={`rounded-xl border p-5 transition ${
                  isApproved
                    ? "border-blue-200 bg-blue-50/30"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={isApproved ? "approved" : "missing"}>
                      {isApproved ? "Approved decision" : "Unresolved"}
                    </Badge>
                    <Badge variant={dec.priority}>{dec.priority}</Badge>
                    {dec.impactAreas.map((area) => (
                      <span
                        key={area}
                        className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                  {isApproved && (
                    <button
                      type="button"
                      onClick={() => onReopenDecision(dec.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reopen
                    </button>
                  )}
                </div>

                <h4 className="mt-2.5 text-sm font-semibold text-slate-900">{dec.title}</h4>
                <p className="mt-1 text-sm text-slate-600">{dec.description}</p>
                <p className="mt-1 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">Why it matters:</span>{" "}
                  {dec.reason}
                </p>

                {dec.options.length > 0 && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {dec.options.map((opt) => {
                      const selected = dec.selectedOptionId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isApproved}
                          onClick={() =>
                            onSelectOption(dec.id, selected ? undefined : opt.id)
                          }
                          className={`rounded-lg border p-3 text-left transition ${
                            selected
                              ? isApproved
                                ? "border-blue-500 bg-blue-50"
                                : "border-violet-500 bg-violet-50/70"
                              : "border-dashed border-slate-300 bg-white hover:border-violet-400"
                          } disabled:cursor-default`}
                        >
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <Badge variant={selected && isApproved ? "approved" : "suggested"}>
                              {selected && isApproved ? "Approved choice" : "Suggested"}
                            </Badge>
                            {selected && (
                              <span className="text-[11px] font-medium text-slate-700">
                                Selected
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-semibold text-slate-900">{opt.label}</div>
                          <p className="mt-1 text-xs text-slate-600">{opt.explanation}</p>
                          <p className="mt-2 text-[11px] font-medium text-slate-700">
                            Impact: {opt.impactSummary}
                          </p>
                          {opt.benefits.length > 0 && (
                            <p className="mt-1 text-[11px] text-emerald-700">
                              + {opt.benefits.join(" · ")}
                            </p>
                          )}
                          {opt.tradeoffs.length > 0 && (
                            <p className="mt-0.5 text-[11px] text-amber-700">
                              − {opt.tradeoffs.join(" · ")}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-4">
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Client answer / custom decision
                  </label>
                  <textarea
                    rows={2}
                    disabled={isApproved}
                    value={dec.customAnswer ?? ""}
                    onChange={(e) => onUpdateCustomAnswer(dec.id, e.target.value)}
                    placeholder="Record the client's answer in your own words..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-50"
                  />
                </div>

                {!isApproved && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">
                      Selecting an option does not approve it automatically.
                    </span>
                    <button
                      type="button"
                      disabled={!canApprove}
                      onClick={() => onApproveDecision(dec.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve decision
                    </button>
                  </div>
                )}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
