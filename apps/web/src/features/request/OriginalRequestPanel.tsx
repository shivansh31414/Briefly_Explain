import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, FileText } from "lucide-react";

interface OriginalRequestPanelProps {
  originalRequest: string;
  highlightedQuote: string | null;
}

export function OriginalRequestPanel({
  originalRequest,
  highlightedQuote,
}: OriginalRequestPanelProps) {
  const [collapsed, setCollapsed] = useState(false);

  const renderedContent = useMemo(() => {
    if (!highlightedQuote) return originalRequest;
    const lowerSource = originalRequest.toLowerCase();
    const lowerQuote = highlightedQuote.toLowerCase().trim();
    const idx = lowerSource.indexOf(lowerQuote);
    if (idx === -1 || !lowerQuote) return originalRequest;

    const before = originalRequest.slice(0, idx);
    const match = originalRequest.slice(idx, idx + lowerQuote.length);
    const after = originalRequest.slice(idx + lowerQuote.length);

    return (
      <>
        {before}
        <mark className="rounded bg-amber-200/80 px-0.5 text-slate-900">{match}</mark>
        {after}
      </>
    );
  }, [originalRequest, highlightedQuote]);

  return (
    <aside className="no-print rounded-xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
        aria-expanded={!collapsed}
      >
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-slate-500" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
            Original request (read-only evidence)
          </span>
        </div>
        {collapsed ? (
          <ChevronDown className="h-4 w-4 text-slate-500" />
        ) : (
          <ChevronUp className="h-4 w-4 text-slate-500" />
        )}
      </button>

      {!collapsed && (
        <div className="border-t border-slate-100 px-4 py-3">
          <p className="whitespace-pre-wrap text-sm leading-6 text-slate-800">
            {renderedContent}
          </p>
          {highlightedQuote && (
            <p className="mt-2 text-xs text-amber-800">
              Highlighting selected evidence quote.
            </p>
          )}
        </div>
      )}
    </aside>
  );
}
