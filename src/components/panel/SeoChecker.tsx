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

const CHIP_STYLES: Record<SeoCheck["status"], string> = {
  pass: "border-emerald-200 bg-emerald-50/70",
  warn: "border-amber-200 bg-amber-50/60",
  fail: "border-red-200 bg-red-50/60",
};

export function SeoChecker({
  checks,
  variant = "list",
}: {
  checks: SeoCheck[];
  variant?: "list" | "banner";
}) {
  const passed = checks.filter((check) => check.status === "pass").length;
  const failed = checks.filter((check) => check.status === "fail").length;
  const pct = checks.length ? Math.round((passed / checks.length) * 100) : 0;

  if (variant === "banner") {
    return (
      <section
        aria-label="Live publishing steps"
        className="w-full overflow-hidden rounded-xl border border-line bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-slate-50 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-600">
              Live SEO &amp; Publishing Steps
            </h2>
            <div className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-slate-200 sm:block">
              <div
                className={cn(
                  "h-full transition-all duration-300",
                  failed > 0 ? "bg-amber-500" : passed === checks.length ? "bg-emerald-500" : "bg-brand",
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[11px] font-bold",
              failed > 0
                ? "bg-red-50 text-red-700"
                : passed === checks.length
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700",
            )}
          >
            {passed}/{checks.length} passing ({pct}%)
          </span>
        </div>
        <ul className="grid grid-cols-2 gap-1.5 p-2 sm:grid-cols-3 lg:grid-cols-5">
          {checks.map((check) => (
            <li
              key={check.id}
              title={check.detail}
              className={cn(
                "flex items-center gap-1.5 rounded-lg border px-2 py-1.5 transition-colors",
                CHIP_STYLES[check.status],
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold",
                  ICON_STYLES[check.status],
                )}
              >
                {ICONS[check.status]}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold leading-tight text-ink">{check.label}</p>
                <p className="hidden truncate text-[10px] leading-tight text-slate-600 sm:block">{check.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    );
  }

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
