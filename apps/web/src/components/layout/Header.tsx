import { FileCheck2, RotateCcw } from "lucide-react";

interface HeaderProps {
  mode: "live" | "mock" | null;
  hasProject: boolean;
  onStartNew: () => void;
}

export function Header({ mode, hasProject, onStartNew }: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
            <FileCheck2 className="h-4.5 w-4.5" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-slate-900">BriefReady</h1>
            <p className="text-xs text-slate-500">Evidence-backed project briefs</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {mode && (
            <span
              className={`hidden rounded-full border px-2.5 py-0.5 text-xs font-medium sm:inline-flex ${
                mode === "live"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-slate-100 text-slate-600"
              }`}
              title={
                mode === "live"
                  ? "Connected to configured Gemini model"
                  : "Running deterministic mock analyser (no API key required)"
              }
            >
              {mode === "live" ? "Live AI" : "Mock Mode"}
            </span>
          )}

          {hasProject && (
            <button
              type="button"
              onClick={onStartNew}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Start new analysis
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
