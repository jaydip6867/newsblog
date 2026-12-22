import { cn } from "@/lib/cn";
import { STATUS_LABEL, type PostStatus } from "@/lib/types";

const STYLES: Record<string, string> = {
  draft: "bg-slate-100 text-slate-600 border-slate-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  published: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  inactive: "bg-amber-50 text-amber-700 border-amber-200",
  blocked: "bg-red-50 text-red-700 border-red-200",
  admin: "bg-indigo-50 text-indigo-700 border-indigo-200",
  writer: "bg-sky-50 text-sky-700 border-sky-200",
  read: "bg-slate-100 text-slate-500 border-slate-200",
  unread: "bg-brand-soft text-brand border-blue-200",
};

const DOTS: Record<string, string> = {
  draft: "bg-slate-400",
  pending: "bg-amber-500",
  published: "bg-emerald-500",
  rejected: "bg-red-500",
  active: "bg-emerald-500",
  inactive: "bg-amber-500",
  blocked: "bg-red-500",
  read: "bg-slate-300",
  unread: "bg-brand",
};

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string;
  label?: string;
  className?: string;
}) {
  const text = label ?? (status in STATUS_LABEL ? STATUS_LABEL[status as PostStatus] : status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
        STYLES[status] ?? "bg-slate-100 text-slate-600 border-slate-200",
        className,
      )}
    >
      {DOTS[status] ? <span className={cn("h-1.5 w-1.5 rounded-full", DOTS[status])} /> : null}
      {text}
    </span>
  );
}
