import { useLanguage } from "@/context/LanguageContext";
import type { Block } from "@/lib/content";
import { tocFromBlocks } from "@/lib/content";

export function TableOfContents({
  blocks,
  title,
}: {
  blocks: Block[];
  title?: string;
}) {
  const { t } = useLanguage();
  const items = tocFromBlocks(blocks);
  if (!items.length) return null;

  return (
    <nav aria-label="Table of contents" className="card p-5">
      <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">{title ?? t.inThisArticle}</h2>
      <ol className="mt-4 space-y-2.5">
        {items.map((item) => (
          <li key={item.id} className={item.level === 3 ? "pl-4" : ""}>
            <a
              href={`#${item.id}`}
              className={
                item.level === 2
                  ? "text-sm font-semibold leading-snug text-ink hover:text-brand"
                  : "text-[13px] leading-snug text-muted hover:text-brand"
              }
            >
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
