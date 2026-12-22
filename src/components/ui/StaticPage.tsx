import { useLanguage } from "@/context/LanguageContext";
import { formatDate } from "@/lib/content";
import type { PageItem } from "@/lib/types";
import { AdSlot } from "./AdSlot";
import { ArticleBody } from "./ArticleBody";
import { Breadcrumbs } from "./Breadcrumbs";
import { TableOfContents } from "./TableOfContents";

export function StaticPage({
  page,
  adCodes,
}: {
  page: PageItem;
  adCodes?: Partial<Record<"header" | "sidebar" | "in-content" | "footer", string>>;
}) {
  const { t, tx, txBlocks } = useLanguage();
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
              {t.lastUpdated} <time dateTime={page.updatedAt}>{formatDate(page.updatedAt)}</time>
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
