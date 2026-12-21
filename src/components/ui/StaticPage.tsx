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
  return (
    <div className="shell py-8">
      <Breadcrumbs items={[{ label: page.title }]} />
      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <article>
          <header>
            <p className="eyebrow">Meridian Press</p>
            <h1 className="mt-2 font-serif text-3xl leading-tight text-ink sm:text-4xl">{page.title}</h1>
            {page.description ? (
              <p className="mt-3 text-base leading-relaxed text-muted">{page.description}</p>
            ) : null}
            <p className="mt-4 text-xs text-slate-500">
              Last updated <time dateTime={page.updatedAt}>{formatDate(page.updatedAt)}</time>
            </p>
          </header>
          <div className="mt-8">
            <ArticleBody blocks={page.content} adCodes={adCodes} />
          </div>
        </article>
        <aside className="space-y-6">
          <TableOfContents blocks={page.content} title="On this page" />
          <AdSlot variant="sidebar" code={adCodes?.sidebar} />
        </aside>
      </div>
    </div>
  );
}
