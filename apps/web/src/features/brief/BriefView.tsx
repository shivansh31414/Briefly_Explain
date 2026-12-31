import { useState } from "react";
import { Check, Copy, Download, Printer, RefreshCw } from "lucide-react";
import type { ProjectAnalysis, ProjectBrief } from "@briefready/shared";
import { Badge } from "../../components/ui/Badge";
import { copyToClipboard } from "../../lib/clipboard";
import { downloadJson, downloadMarkdown } from "../../lib/downloads";
import { briefToMarkdown } from "../../lib/markdown";

interface BriefViewProps {
  project: ProjectAnalysis;
  brief: ProjectBrief;
  isRegenerating: boolean;
  onChangeBrief: (updated: ProjectBrief) => void;
  onRegenerate: () => void;
}

export function BriefView({
  project,
  brief,
  isRegenerating,
  onChangeBrief,
  onRegenerate,
}: BriefViewProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const md = briefToMarkdown(brief, project);
    const ok = await copyToClipboard(md);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  function updateField<K extends keyof ProjectBrief>(key: K, value: ProjectBrief[K]) {
    onChangeBrief({
      ...brief,
      [key]: value,
      userEdited: true,
    });
  }

  function toggleChecklist(id: string) {
    updateField(
      "deliverablesChecklist",
      brief.deliverablesChecklist.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    );
  }

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isRegenerating}
            onClick={onRegenerate}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRegenerating ? "animate-spin" : ""}`} />
            {isRegenerating ? "Regenerating..." : "Sync brief from current state"}
          </button>
          {brief.userEdited && <Badge variant="approved">User-edited</Badge>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied Markdown
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => downloadMarkdown(briefToMarkdown(brief, project), brief.title)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Markdown
          </button>
          <button
            type="button"
            onClick={() => downloadJson(project, `${brief.title}-project`)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            JSON
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      <div className="print-full-width space-y-6 rounded-xl border border-slate-200 bg-white p-6">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          {brief.notice}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Brief title
          </label>
          <input
            type="text"
            value={brief.title}
            onChange={(e) => updateField("title", e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-lg font-semibold text-slate-900 focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
            1. Project overview
          </label>
          <textarea
            rows={3}
            value={brief.overview}
            onChange={(e) => updateField("overview", e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm leading-6 text-slate-800 focus:border-slate-500 focus:outline-none"
          />
        </div>

        <EditableListSection
          title="2. Confirmed deliverables"
          badge={<Badge variant="confirmed">Confirmed</Badge>}
          items={brief.confirmedDeliverables}
          emptyText="To be confirmed"
          onChange={(items) => updateField("confirmedDeliverables", items)}
        />

        <EditableListSection
          title="3. Confirmed features & requirements"
          badge={<Badge variant="confirmed">Confirmed</Badge>}
          items={brief.confirmedRequirements}
          emptyText="To be confirmed"
          onChange={(items) => updateField("confirmedRequirements", items)}
        />

        <EditableListSection
          title="4. User-approved decisions"
          badge={<Badge variant="approved">Approved</Badge>}
          items={brief.approvedDecisions}
          emptyText="No decisions approved yet."
          onChange={(items) => updateField("approvedDecisions", items)}
        />

        <EditableListSection
          title="5. Constraints & responsibilities"
          items={brief.constraintsAndResponsibilities}
          emptyText="To be confirmed"
          onChange={(items) => updateField("constraintsAndResponsibilities", items)}
        />

        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            6. Deliverables checklist
          </h3>
          {brief.deliverablesChecklist.length === 0 ? (
            <p className="text-sm text-slate-500">To be confirmed</p>
          ) : (
            <ul className="space-y-2">
              {brief.deliverablesChecklist.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2"
                >
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-800">
                    <input
                      type="checkbox"
                      checked={item.completed}
                      onChange={() => toggleChecklist(item.id)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    <span className={item.completed ? "line-through text-slate-400" : ""}>
                      {item.text}
                    </span>
                  </label>
                  <Badge variant={item.origin === "approved" ? "approved" : item.origin === "confirmed" ? "confirmed" : "neutral"}>
                    {item.origin === "tbc" ? "To be confirmed" : item.origin}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>

        <EditableListSection
          title="7. Acceptance criteria"
          items={brief.acceptanceCriteria}
          emptyText="To be confirmed"
          onChange={(items) => updateField("acceptanceCriteria", items)}
        />

        <EditableListSection
          title="8. Open decisions / To be confirmed"
          badge={<Badge variant="missing">To be confirmed</Badge>}
          items={brief.openDecisions}
          emptyText="No open decisions remain."
          onChange={(items) => updateField("openDecisions", items)}
        />

        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            9. Prioritised client questions
          </h3>
          {brief.clientQuestions.length === 0 ? (
            <p className="text-sm text-slate-500">None remaining.</p>
          ) : (
            <ol className="space-y-2 text-sm text-slate-700">
              {brief.clientQuestions.map((q, idx) => (
                <li key={q.id} className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-slate-500">{idx + 1}.</span>
                  <span>{q.question}</span>
                  <Badge variant={q.priority}>{q.priority}</Badge>
                  <Badge variant={q.status === "answered" ? "approved" : "neutral"}>
                    {q.status}
                  </Badge>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

interface EditableListSectionProps {
  title: string;
  badge?: React.ReactNode;
  items: string[];
  emptyText: string;
  onChange: (items: string[]) => void;
}

function EditableListSection({
  title,
  badge,
  items,
  emptyText,
  onChange,
}: EditableListSectionProps) {
  return (
    <section>
      <div className="mb-1.5 flex items-center gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </h3>
        {badge}
      </div>
      <textarea
        rows={Math.max(2, items.length)}
        value={items.join("\n")}
        placeholder={emptyText}
        onChange={(e) => {
          const lines = e.target.value
            .split("\n")
            .map((l) => l.trimEnd())
            .filter((l, i, arr) => l.length > 0 || i < arr.length - 1);
          onChange(lines);
        }}
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm leading-6 text-slate-800 focus:border-slate-500 focus:outline-none"
      />
      <p className="no-print mt-1 text-[11px] text-slate-400">One item per line. Edit directly as needed.</p>
    </section>
  );
}
