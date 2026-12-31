import { useMemo, useState } from "react";
import {
  Check,
  Edit3,
  Plus,
  Quote,
  Trash2,
  X,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import {
  RequirementCategorySchema,
  RequirementStatusSchema,
  type Requirement,
  type RequirementCategory,
  type RequirementStatus,
} from "@briefready/shared";
import { Badge } from "../../components/ui/Badge";

interface RequirementListProps {
  requirements: Requirement[];
  originalRequest: string;
  onHighlightQuote: (quote: string | null) => void;
  onUpdate: (updated: Requirement) => void;
  onAdd: (added: Requirement) => void;
  onDelete: (id: string) => void;
}

const CATEGORIES = RequirementCategorySchema.options;
const STATUSES = RequirementStatusSchema.options;

export function RequirementList({
  requirements,
  originalRequest,
  onHighlightQuote,
  onUpdate,
  onAdd,
  onDelete,
}: RequirementListProps) {
  const [statusFilter, setStatusFilter] = useState<RequirementStatus | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<RequirementCategory | "all">("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Edit draft state
  const [draft, setDraft] = useState<Partial<Requirement>>({});
  const [draftError, setDraftError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return requirements.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (categoryFilter !== "all" && r.category !== categoryFilter) return false;
      return true;
    });
  }, [requirements, statusFilter, categoryFilter]);

  const counts = useMemo(
    () => ({
      all: requirements.length,
      confirmed: requirements.filter((r) => r.status === "confirmed").length,
      unclear: requirements.filter((r) => r.status === "unclear").length,
      missing: requirements.filter((r) => r.status === "missing").length,
    }),
    [requirements]
  );

  function startEdit(req: Requirement) {
    setShowAddForm(false);
    setEditingId(req.id);
    setDraft({ ...req });
    setDraftError(null);
  }

  function startAdd() {
    setEditingId(null);
    setShowAddForm(true);
    setDraft({
      id: `req-user-${Date.now()}`,
      category: "feature",
      title: "",
      description: "",
      status: "confirmed",
      evidenceQuote: null,
      userVerified: true,
      whyItMatters: "",
      source: "user_added",
      userEdited: true,
    });
    setDraftError(null);
  }

  function saveDraft(isNew: boolean) {
    const title = draft.title?.trim() ?? "";
    const description = draft.description?.trim() ?? "";
    const status = draft.status ?? "unclear";
    const category = draft.category ?? "other";

    if (!title || !description) {
      setDraftError("Title and description are required.");
      return;
    }

    if (status === "missing") {
      const whyItMatters = draft.whyItMatters?.trim() ?? "";
      if (!whyItMatters) {
        setDraftError("Missing items must explain why the information matters.");
        return;
      }
      const finalReq: Requirement = {
        id: draft.id ?? `req-user-${Date.now()}`,
        category,
        title,
        description,
        status: "missing",
        evidenceQuote: null,
        whyItMatters,
        source: isNew ? "user_added" : (draft.source ?? "ai_extracted"),
        userEdited: true,
      };
      if (isNew) onAdd(finalReq);
      else onUpdate(finalReq);
    } else {
      const quote = draft.evidenceQuote?.trim() || null;
      const inSource =
        quote !== null &&
        originalRequest
          .toLowerCase()
          .replace(/\s+/g, " ")
          .includes(quote.toLowerCase().replace(/\s+/g, " "));

      if (status === "confirmed" && !quote && !draft.userVerified) {
        setDraftError(
          "To mark as Confirmed, either provide an exact source quote or check 'Personally verified by me'."
        );
        return;
      }

      if (quote && !inSource && !draft.userVerified) {
        setDraftError(
          "That quote was not found verbatim in the original request. Edit the quote to match or check 'Personally verified by me'."
        );
        return;
      }

      const finalReq: Requirement = {
        id: draft.id ?? `req-user-${Date.now()}`,
        category,
        title,
        description,
        status,
        evidenceQuote: quote,
        evidenceVerified: quote ? inSource : false,
        userVerified: Boolean(draft.userVerified),
        whyItMatters: draft.whyItMatters?.trim() || undefined,
        source: isNew ? "user_added" : (draft.source ?? "ai_extracted"),
        userEdited: true,
      };
      if (isNew) onAdd(finalReq);
      else onUpdate(finalReq);
    }

    setEditingId(null);
    setShowAddForm(false);
    setDraftError(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
          {(["all", "confirmed", "unclear", "missing"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition ${
                statusFilter === status
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {status} ({counts[status]})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as RequirementCategory | "all")}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700"
          >
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c.replace("_", " ")}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={startAdd}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add item
          </button>
        </div>
      </div>

      {showAddForm && (
        <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-xs">
          <h3 className="mb-3 text-sm font-semibold text-slate-900">Add requirement</h3>
          {renderEditorForm(draft, setDraft, draftError, () => saveDraft(true), () => {
            setShowAddForm(false);
            setDraftError(null);
          })}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No requirements match the current filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((req) => {
            const isEditing = editingId === req.id;
            return (
              <article
                key={req.id}
                onMouseEnter={() => onHighlightQuote(req.evidenceQuote)}
                onMouseLeave={() => onHighlightQuote(null)}
                className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-slate-300"
              >
                {isEditing ? (
                  renderEditorForm(draft, setDraft, draftError, () => saveDraft(false), () => {
                    setEditingId(null);
                    setDraftError(null);
                  })
                ) : (
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={req.status}>{req.status}</Badge>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                          {req.category.replace("_", " ")}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {req.source === "user_added"
                            ? "User-added"
                            : req.userEdited
                            ? "AI-extracted · Edited"
                            : "AI-extracted"}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(req)}
                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                          aria-label={`Edit ${req.title}`}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Remove "${req.title}" from requirements?`)) {
                              onDelete(req.id);
                            }
                          }}
                          className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                          aria-label={`Delete ${req.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <h3 className="mt-2 text-sm font-semibold text-slate-900">{req.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{req.description}</p>

                    {req.evidenceQuote && (
                      <div className="mt-3 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                        <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs italic text-slate-700">“{req.evidenceQuote}”</p>
                          <div className="mt-1 flex items-center gap-1 text-[11px]">
                            {req.evidenceVerified === false ? (
                              <span className="inline-flex items-center gap-1 text-amber-700">
                                <AlertTriangle className="h-3 w-3" />
                                Quote could not be verified verbatim
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-emerald-700">
                                <CheckCircle2 className="h-3 w-3" />
                                Verified in original request
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {req.userVerified && !req.evidenceQuote && (
                      <p className="mt-2 text-xs text-blue-700">
                        Personally verified by user (no verbatim quote attached).
                      </p>
                    )}

                    {req.whyItMatters && (
                      <p className="mt-2.5 text-xs text-slate-600">
                        <span className="font-medium text-slate-800">Why it matters:</span>{" "}
                        {req.whyItMatters}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function renderEditorForm(
  draft: Partial<Requirement>,
  setDraft: React.Dispatch<React.SetStateAction<Partial<Requirement>>>,
  error: string | null,
  onSave: () => void,
  onCancel: () => void
) {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
          <select
            value={draft.status ?? "unclear"}
            onChange={(e) =>
              setDraft((d) => ({
                ...d,
                status: e.target.value as RequirementStatus,
                ...(e.target.value === "missing" ? { evidenceQuote: null } : {}),
              }))
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Category</label>
          <select
            value={draft.category ?? "other"}
            onChange={(e) =>
              setDraft((d) => ({ ...d, category: e.target.value as RequirementCategory }))
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c.replace("_", " ")}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-slate-700">Title</label>
        <input
          type="text"
          value={draft.title ?? ""}
          onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
        <textarea
          rows={2}
          value={draft.description ?? ""}
          onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        />
      </div>

      {draft.status !== "missing" ? (
        <div className="space-y-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Evidence quote (from original request)
            </label>
            <input
              type="text"
              value={draft.evidenceQuote ?? ""}
              onChange={(e) =>
                setDraft((d) => ({ ...d, evidenceQuote: e.target.value || null }))
              }
              placeholder="Paste exact phrase from original request..."
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={Boolean(draft.userVerified)}
              onChange={(e) => setDraft((d) => ({ ...d, userVerified: e.target.checked }))}
            />
            Personally verified by me (use when confirming manually without a verbatim quote)
          </label>
        </div>
      ) : (
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Why this matters
          </label>
          <textarea
            rows={2}
            value={draft.whyItMatters ?? ""}
            onChange={(e) => setDraft((d) => ({ ...d, whyItMatters: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>
      )}

      {error && <p className="text-xs text-rose-700">{error}</p>}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <X className="h-3.5 w-3.5" />
          Cancel
        </button>
        <button
          type="button"
          onClick={onSave}
          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
        >
          <Check className="h-3.5 w-3.5" />
          Save
        </button>
      </div>
    </div>
  );
}
