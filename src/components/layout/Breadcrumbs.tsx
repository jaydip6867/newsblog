import { useLanguage } from "@/context/LanguageContext";
import { Link } from "@/lib/next-compat";
import { ChevronRight, House } from "lucide-react";

export type Crumb = { label: string; href?: string };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const { t } = useLanguage();
  return (
    <nav aria-label="Breadcrumb" className="pb-2">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
        <li>
          <Link href="/" className="inline-flex items-center gap-1 hover:text-brand">
            <House className="h-3 w-3" aria-hidden="true" />
            <span aria-hidden="true">{t.home}</span>
            <span className="sr-only">{t.home}</span>
          </Link>
        </li>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-1.5">
              <ChevronRight className="h-3 w-3 text-slate-300" aria-hidden="true" />
              {item.href && !isLast ? (
                <Link href={item.href} className="hover:text-brand">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={isLast ? "page" : undefined} className={isLast ? "text-ink" : ""}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
