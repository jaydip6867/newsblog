import type { ComponentType } from "react";
import { cn } from "@/lib/cn";

const TONES: Record<string, string> = {
  default: "bg-slate-100 text-slate-600",
  blue: "bg-blue-50 text-brand",
  amber: "bg-amber-50 text-amber-600",
  green: "bg-emerald-50 text-emerald-600",
  red: "bg-red-50 text-red-600",
};

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: number | string;
  hint?: string;
  icon: ComponentType<{ className?: string }>;
  tone?: keyof typeof TONES;
}) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <span className={cn("inline-flex h-7 w-7 items-center justify-center rounded-lg", TONES[tone])}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 font-serif text-3xl font-semibold leading-none text-ink">{value}</p>
      {hint ? <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{hint}</p> : null}
    </div>
  );
}
