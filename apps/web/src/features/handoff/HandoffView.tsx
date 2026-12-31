import { useState } from "react";
import { AlertTriangle, Check, Code2, Copy, Loader2 } from "lucide-react";
import type { DeveloperHandoff } from "@briefready/shared";
import { Badge } from "../../components/ui/Badge";
import { copyToClipboard } from "../../lib/clipboard";

interface HandoffViewProps {
  handoff: DeveloperHandoff | undefined;
  isGenerating: boolean;
  onGenerate: () => void;
}

export function HandoffView({ handoff, isGenerating, onGenerate }: HandoffViewProps) {
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  async function handleCopyPrompt(text: string) {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    }
  }

  if (!handoff) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <Code2 className="mx-auto h-8 w-8 text-slate-400" />
        <h3 className="mt-3 text-base font-semibold text-slate-900">
          Optional Developer Handoff
        </h3>
        <p className="mx-auto mt-1.5 max-w-lg text-sm text-slate-600">
          Generate a technical handoff package that keeps confirmed requirements, approved
          decisions, unresolved blockers (&ldquo;Do not assume&rdquo;), and Proposed technical
          recommendations clearly separated.
        </p>
        <button
          type="button"
          disabled={isGenerating}
          onClick={onGenerate}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating handoff...
            </>
          ) : (
            <>
              <Code2 className="h-4 w-4" />
              Generate developer handoff
            </>
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={
              handoff.scopeReadiness === "ready"
                ? "confirmed"
                : handoff.scopeReadiness === "partial"
                ? "unclear"
                : "missing"
            }
          >
            Readiness: {handoff.scopeReadiness.replace(/_/g, " ")}
          </Badge>
          <span className="text-xs text-slate-500">{handoff.disclaimer}</span>
        </div>
        <button
          type="button"
          disabled={isGenerating}
          onClick={onGenerate}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          {isGenerating ? "Refreshing..." : "Regenerate handoff"}
        </button>
      </div>

      {handoff.blockers.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <AlertTriangle className="h-4 w-4" />
            High-priority scope blockers — clarify before locking architecture
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-800">
            {handoff.blockers.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Confirmed requirements
          </h3>
          {handoff.confirmedRequirements.length === 0 ? (
            <p className="text-xs text-slate-500">None confirmed yet.</p>
          ) : (
            <ul className="space-y-1.5 text-xs text-slate-700">
              {handoff.confirmedRequirements.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-rose-200 bg-rose-50/40 p-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-rose-700">
            Unresolved — Do not assume
          </h3>
          {handoff.unresolvedDoNotAssume.length === 0 ? (
            <p className="text-xs text-slate-500">No unresolved gaps.</p>
          ) : (
            <ul className="space-y-1.5 text-xs text-rose-900">
              {handoff.unresolvedDoNotAssume.map((u, i) => (
                <li key={i}>{u}</li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">
          Proposed technology stack
        </h3>
        <div className="space-y-2.5">
          {handoff.proposedStack.map((item, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-slate-200 bg-slate-50/60 p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  {item.layer}: {item.choice}
                </span>
                <Badge variant={item.status === "confirmed" ? "confirmed" : "suggested"}>
                  {item.status}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-slate-600">{item.rationale}</p>
              <p className="mt-0.5 text-xs text-slate-500">Trade-off: {item.tradeoff}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="mb-2 text-sm font-semibold text-slate-900">
            Suggested file tree (Proposed)
          </h3>
          <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs leading-5 text-slate-100">
            {handoff.suggestedFileTree}
          </pre>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="mb-2 text-sm font-semibold text-slate-900">
            Implementation sequence &amp; testing
          </h3>
          <ul className="space-y-1.5 text-xs text-slate-700">
            {handoff.implementationSequence.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
          <h4 className="mt-4 mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Testing checklist
          </h4>
          <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">
            {handoff.testingChecklist.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Copyable coding-agent prompt
          </h3>
          <button
            type="button"
            onClick={() => handleCopyPrompt(handoff.agentPrompt)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {copiedPrompt ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied prompt
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy prompt
              </>
            )}
          </button>
        </div>
        <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-5 text-slate-800">
          {handoff.agentPrompt}
        </pre>
      </section>
    </div>
  );
}
