import { useEffect } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { formatDate } from "@/lib/content";
import type { PageItem } from "@/lib/types";
import { AdSlot } from "./AdSlot";
import { ArticleBody } from "@/components/blog/ArticleBody";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { TableOfContents } from "@/components/blog/TableOfContents";

export function StaticPage({
  page,
  adCodes,
}: {
  page: PageItem;
  adCodes?: Partial<Record<"header" | "sidebar" | "in-content" | "footer", string>>;
}) {
  const { lang, t, tx, txBlocks, ensureTranslated } = useLanguage();

  useEffect(() => {
    if (lang === "en") return;
    const texts: string[] = [page.title, page.description];
    for (const block of page.content) {
      if (block.type === "p" || block.type === "h2" || block.type === "h3" || block.type === "h4") {
        texts.push(block.text);
      } else if (block.type === "ul" || block.type === "ol") {
        texts.push(...block.items);
      } else if (block.type === "quote") {
        texts.push(block.text);
      }
    }
    void ensureTranslated(texts);
  }, [page, lang, ensureTranslated]);

  const translatedBlocks = txBlocks(page.content);
  return (
    <div className="shell py-8">
      <Breadcrumbs items={[{ label: tx(page.title) }]} />
      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <article className="min-w-0">
          <header>
            <p className="eyebrow">Meridian Press</p>
            <h1 className="mt-2 font-serif text-3xl leading-tight text-ink sm:text-4xl">{tx(page.title)}</h1>
            {page.description ? (
              <p className="mt-3 text-base leading-relaxed text-muted">{tx(page.description)}</p>
            ) : null}
            <p className="mt-4 text-xs text-slate-500">
              {t.lastUpdated} <time dateTime={page.updatedAt}>{formatDate(page.updatedAt, { lang })}</time>
            </p>
          </header>
          <div className="mt-8">
            <ArticleBody blocks={translatedBlocks} adCodes={adCodes} />
          </div>
        </article>
        <aside className="min-w-0 space-y-6">
          <TableOfContents blocks={translatedBlocks} title={t.onThisPage} />
          <AdSlot variant="sidebar" code={adCodes?.sidebar} />
        </aside>
      </div>
    </div>
  );
}
