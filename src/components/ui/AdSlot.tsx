import { cn } from "@/lib/cn";

export type AdVariant = "header" | "sidebar" | "in-content" | "footer";

const SPECS: Record<AdVariant, { size: string; className: string; style: React.CSSProperties; note: string }> = {
  header: {
    size: "728 × 90",
    className: "mx-auto w-full max-w-[728px]",
    style: { height: 90 },
    note: "Leaderboard",
  },
  sidebar: {
    size: "300 × 250",
    className: "w-full",
    style: { height: 250 },
    note: "Sidebar rectangle",
  },
  "in-content": {
    size: "Responsive",
    className: "w-full",
    style: { minHeight: 250 },
    note: "In-article",
  },
  footer: {
    size: "728 × 90",
    className: "mx-auto w-full max-w-[728px]",
    style: { height: 90 },
    note: "Footer leaderboard",
  },
};

export function AdSlot({
  variant = "sidebar",
  code,
  className,
}: {
  variant?: AdVariant;
  code?: string;
  className?: string;
}) {
  const spec = SPECS[variant];
  return (
    <div className={cn("w-full", spec.className, className)} aria-label="Advertisement">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
        <span>Advertisement</span>
        {variant === "header" || variant === "footer" ? (
          <span className="normal-case tracking-normal text-slate-400">
            <span className="sm:hidden">320 × 50</span>
            <span className="hidden sm:inline">{spec.size}</span>
          </span>
        ) : (
          <span className="normal-case tracking-normal text-slate-400">{spec.size}</span>
        )}
      </div>
      <div
        className={cn(
          "relative flex items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 text-center",
          variant === "in-content" && "min-h-[250px]",
        )}
        style={spec.style}
      >
        {code ? (
          <div className="h-full w-full" dangerouslySetInnerHTML={{ __html: code }} />
        ) : (
          <div className="flex flex-col items-center gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Ad space
            </span>
            {variant === "header" || variant === "footer" ? (
              <span className="text-[11px] text-slate-400">
                <span className="sm:hidden">Mobile banner · 320 × 50</span>
                <span className="hidden sm:inline">{spec.note} · {spec.size}</span>
              </span>
            ) : (
              <span className="text-[11px] text-slate-400">
                {spec.note} · {spec.size}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
