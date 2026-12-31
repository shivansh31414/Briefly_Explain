import type { ReactNode } from "react";

export type BadgeVariant =
  | "confirmed"
  | "unclear"
  | "missing"
  | "approved"
  | "suggested"
  | "neutral"
  | "high"
  | "medium"
  | "low";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  confirmed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  unclear: "bg-amber-50 text-amber-800 border-amber-200",
  missing: "bg-rose-50 text-rose-800 border-rose-200",
  approved: "bg-blue-50 text-blue-800 border-blue-200",
  suggested: "bg-violet-50 text-violet-800 border-violet-200 border-dashed",
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  high: "bg-rose-50 text-rose-800 border-rose-200",
  medium: "bg-amber-50 text-amber-800 border-amber-200",
  low: "bg-slate-100 text-slate-700 border-slate-200",
};

interface BadgeProps {
  variant: BadgeVariant;
  children: ReactNode;
  className?: string;
}

export function Badge({ variant, children, className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
