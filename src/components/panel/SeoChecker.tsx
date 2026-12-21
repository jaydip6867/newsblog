import { cn } from "@/lib/cn";
import type { SeoCheck } from "@/lib/content";

const ICONS: Record<SeoCheck["status"], string> = {
  pass: "✓",
  warn: "!",
  fail: "✕",
};

const ICON_STYLES: Record<SeoCheck["status"], string> = {
  pass: "bg-emerald-100 text-emerald-700",
  warn: "bg-amber-100 text-amber-700",
  fail: "bg-red-100 text-red-700",
};

export function SeoChecker({ checks }: { checks: SeoCheck[] }) {
  const passed = checks.filter((check) => check.status === "pass").length;
  const failed = checks.filter((check) => check.status === "fail").length;

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-white">
      <div className="flex items-center justify-between gap-2 border-b border-line bg-slate-50 px-4 py-3">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
          Live SEO structure
        </h3>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[10px] font-bold",
            failed > 0 ? "bg-red-50 text-red-700" : passed === checks.length ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700",
          )}
        >
          {passed}/{checks.length} passing
        </span>
      </div>
      <ul className="divide-y divide-line">
        {checks.map((check) => (
          <li key={check.id} className="flex gap-2.5 px-4 py-2.5">
            <span
              aria-hidden="true"
              className={cn(
                "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold",
                ICON_STYLES[check.status],
              )}
            >
              {ICONS[check.status]}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink">{check.label}</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{check.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
