import { useState } from "react";
import { AlertCircle, ArrowRight, Loader2, ShieldAlert, Sparkles } from "lucide-react";
import { MAX_REQUEST_LENGTH, MIN_REQUEST_LENGTH } from "@briefready/shared";
import { EXAMPLE_REQUESTS } from "../../lib/examples";

interface RequestInputProps {
  isLoading: boolean;
  loadingStage: string;
  error: string | null;
  apiMode: "live" | "mock" | null;
  onAnalyze: (text: string) => void;
}

export function RequestInput({
  isLoading,
  loadingStage,
  error,
  apiMode,
  onAnalyze,
}: RequestInputProps) {
  const [text, setText] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const trimmedLength = text.trim().length;
  const remaining = MAX_REQUEST_LENGTH - text.length;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (trimmedLength < MIN_REQUEST_LENGTH) {
      setValidationError(
        `Please paste at least ${MIN_REQUEST_LENGTH} characters describing the client request.`
      );
      return;
    }
    if (text.length > MAX_REQUEST_LENGTH) {
      setValidationError(
        `Request exceeds the ${MAX_REQUEST_LENGTH.toLocaleString()}-character limit.`
      );
      return;
    }
    setValidationError(null);
    onAnalyze(text.trim());
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 text-center">
        <p className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">
          <Sparkles className="h-3.5 w-3.5 text-slate-700" />
          Fact vs. Ambiguity vs. Missing Decisions
        </p>
        <h2 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Turn a messy client request into a clear, verified brief
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
          Paste an email or chat message below. BriefReady extracts only what was stated,
          links items to exact source quotes, flags vague terms and missing decisions,
          and helps you approve scope before building.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <label
          htmlFor="client-request-input"
          className="mb-2 block text-sm font-medium text-slate-800"
        >
          Client project request
        </label>
        <textarea
          id="client-request-input"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (validationError) setValidationError(null);
          }}
          disabled={isLoading}
          rows={8}
          placeholder="Paste the client's email, chat message, or project inquiry here..."
          className="w-full resize-y rounded-lg border border-slate-300 bg-slate-50/60 p-3.5 text-sm leading-6 text-slate-900 placeholder:text-slate-400 focus:border-slate-600 focus:bg-white focus:outline-none disabled:opacity-60"
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {text.length.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()} characters
            {remaining < 500 && remaining >= 0 ? ` (${remaining} remaining)` : ""}
          </span>
          <span className="flex items-center gap-1">
            <ShieldAlert className="h-3.5 w-3.5 text-slate-400" />
            {apiMode === "live"
              ? "Text is sent to the configured AI provider for analysis. Always review output."
              : "Running in local mock mode. Always review generated analysis."}
          </span>
        </div>

        {(validationError || error) && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{validationError ?? error}</span>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            No account required · Saved locally in your browser
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {loadingStage || "Analysing request..."}
              </>
            ) : (
              <>
                Analyse request
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </form>

      <div className="mt-6">
        <p className="mb-2.5 text-xs font-medium uppercase tracking-wider text-slate-500">
          Or try an example scenario
        </p>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {EXAMPLE_REQUESTS.map((example) => (
            <button
              key={example.id}
              type="button"
              disabled={isLoading}
              onClick={() => {
                setText(example.text);
                setValidationError(null);
              }}
              className="rounded-lg border border-slate-200 bg-white p-3 text-left transition hover:border-slate-400 hover:bg-slate-50 disabled:opacity-50"
            >
              <div className="text-xs font-semibold text-slate-800">{example.label}</div>
              <div className="mt-0.5 text-xs text-slate-500">{example.description}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
