import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { AdSlot } from "@/components/ui/AdSlot";
import { ArticleBody } from "@/components/blog/ArticleBody";
import { AuthorBox } from "@/components/blog/AuthorBox";
import { BlogCard } from "@/components/blog/BlogCard";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Comments } from "@/components/blog/Comments";
import { NewsletterForm } from "@/components/forms/NewsletterForm";
import { ShareButtons } from "@/components/blog/ShareButtons";
import { TableOfContents } from "@/components/blog/TableOfContents";
import { useCatalog } from "@/context/CatalogContext";
import { useLanguage } from "@/context/LanguageContext";
import { apiFetch } from "@/lib/api";
import { getPublishedPostsFromCatalog, getRelatedPostsFromCatalog } from "@/lib/catalog-helpers";
import { formatDate } from "@/lib/content";
import { imageSize, responsiveImageProps } from "@/lib/image-dimensions";
import { Link } from "@/lib/next-compat";
import { usePageSeo } from "@/lib/seo";
import { NotFoundPage } from "@/pages/public/StaticPages";

export function BlogDetailPage() {
  const { slug } = useParams();
  const { catalog } = useCatalog();
  const { lang, t, tx, txBlocks, ensureTranslated, translating } = useLanguage();

  const post = catalog
    ? getPublishedPostsFromCatalog(catalog).find((item) => item.slug === slug)
    : undefined;
  const [liveViews, setLiveViews] = useState<number | null>(null);

  usePageSeo({
    title: post ? post.metaTitle || post.title : "Article",
    description: post ? post.metaDescription || post.excerpt : undefined,
    image: post?.image ?? null,
    type: "article",
  });

  useEffect(() => {
    setLiveViews(null);
    if (!post?.slug) return;
    const key = `meridian_viewed_${post.slug}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {}
    apiFetch("/api/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: post.slug }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { views?: number } | null) => {
        if (typeof data?.views === "number") setLiveViews(data.views);
      })
      .catch(() => {});
  }, [post?.slug]);

  useEffect(() => {
    if (!post || lang === "en") return;
    const blockTexts: string[] = [];
    for (const block of post.content) {
      if (block.type === "p" || block.type === "h2" || block.type === "h3" || block.type === "h4") {
        blockTexts.push(block.text);
      } else if (block.type === "quote") {
        blockTexts.push(block.text);
        if (block.cite) blockTexts.push(block.cite);
      } else if (block.type === "ul" || block.type === "ol") {
        blockTexts.push(...block.items);
      } else if (block.type === "table") {
        blockTexts.push(...block.head, ...block.rows.flat());
      } else if (block.type === "image") {
        blockTexts.push(block.alt);
        if (block.caption) blockTexts.push(block.caption);
      }
    }
    void ensureTranslated([
      post.title,
      post.excerpt,
      post.category.name,
      ...(post.parentCategory ? [post.parentCategory.name] : []),
      ...(post.imageCaption ? [post.imageCaption] : []),
      ...post.tags.map((tag) => tag.name),
      ...blockTexts,
    ]);
  }, [post, lang, ensureTranslated]);

  if (!catalog) return null;
  if (!post) return <NotFoundPage />;

  const related = getRelatedPostsFromCatalog(catalog, post, 3);
  const settings = catalog.settings;
  const adCodes = {
    sidebar: settings.ad_sidebar_enabled === "true" ? settings.ad_sidebar_code : "",
    "in-content": settings.ad_incontent_enabled === "true" ? settings.ad_incontent_code : "",
  };
  const articleUrl = `${window.location.origin}/blog/${post.slug}`;
  const updatedLabel = post.updatedAt.slice(0, 10) !== (post.publishedAt ?? "").slice(0, 10);
  const translatedBlocks = txBlocks(post.content);

  const crumbs = [
    post.parentCategory
      ? { label: tx(post.parentCategory.name), href: `/category/${post.parentCategory.slug}` }
      : { label: t.articles },
    { label: tx(post.category.name), href: `/category/${post.category.slug}` },
    { label: tx(post.title) },
  ];

  return (
    <div className="shell py-8">
      <Breadcrumbs items={crumbs} />

      <article className="mt-8">
        <header className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em]">
            <Link href={`/category/${post.category.slug}`} className="text-brand hover:underline">
              {tx(post.category.name)}
            </Link>
            {post.parentCategory ? (
              <>
                <span className="text-slate-300" aria-hidden="true">/</span>
                <Link
                  href={`/category/${post.parentCategory.slug}`}
                  className="text-slate-500 hover:text-brand"
                >
                  {tx(post.parentCategory.name)}
                </Link>
              </>
            ) : null}
            {translating && lang !== "en" ? (
              <span className="ml-2 text-[10px] font-medium normal-case tracking-normal text-muted">
                {t.translating}
              </span>
            ) : null}
          </div>
          <h1 className="mt-3 font-serif text-3xl leading-[1.15] tracking-tight text-ink sm:text-4xl lg:text-[44px]">
            {tx(post.title)}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">{tx(post.excerpt)}</p>

          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-line py-3 text-xs text-slate-500">
            <Link
              href={`/author/${post.author.username}`}
              className="flex items-center gap-2 font-semibold text-ink hover:text-brand"
            >
              <img
                src={post.author.avatar ?? "/images/author-elena.webp"}
                alt={`Portrait of ${post.author.name}`}
                width={600}
                height={900}
                className="h-7 w-7 rounded-full object-cover"
              />
              {post.author.name}
            </Link>
            <span>
              {t.published} <time dateTime={post.publishedAt ?? undefined}>{formatDate(post.publishedAt, { lang })}</time>
            </span>
            {updatedLabel ? (
              <span>
                {t.updated} <time dateTime={post.updatedAt}>{formatDate(post.updatedAt, { lang })}</time>
              </span>
            ) : null}
            <span>
              {post.readingTime} {t.minRead}
            </span>
            <span>
              {(liveViews ?? post.views).toLocaleString()} {t.reads}
            </span>
          </div>
        </header>

        {post.image ? (
          <figure className="mt-8">
            <img
              src={post.image}
              {...responsiveImageProps(post.image, "(max-width: 1280px) 100vw, 1200px")}
              alt={post.imageAlt ?? post.title}
              width={imageSize(post.image)?.width ?? 1200}
              height={imageSize(post.image)?.height ?? 800}
              fetchPriority="high"
              decoding="async"
              className="aspect-[16/9] w-full rounded-2xl border border-line object-cover"
            />
            {post.imageCaption ? (
              <figcaption className="mt-3 text-sm text-slate-500">{tx(post.imageCaption)}</figcaption>
            ) : null}
          </figure>
        ) : null}

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,720px)_300px] lg:justify-between">
          <div className="min-w-0">
            <div className="mb-8 lg:hidden">
              <TableOfContents blocks={translatedBlocks} />
            </div>
            <ArticleBody blocks={translatedBlocks} adCodes={adCodes} />

            {post.tags.length ? (
              <div className="mt-8 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  {t.tags}
                </span>
                {post.tags.map((tag) => (
                  <Link
                    key={tag.id}
                    href={`/search?q=${encodeURIComponent(tag.name)}`}
                    className="rounded-full border border-line px-2.5 py-1 text-[11px] font-medium text-muted hover:border-brand hover:text-brand"
                  >
                    #{tx(tag.name)}
                  </Link>
                ))}
              </div>
            ) : null}

            <AuthorBox author={post.author} />
            <ShareButtons title={tx(post.title)} url={articleUrl} />
            <Comments postSlug={post.slug} comments={post.comments} />
          </div>

          <aside className="min-w-0 space-y-6">
            <div className="space-y-6 lg:sticky lg:top-24">
              <TableOfContents blocks={translatedBlocks} />
              <AdSlot variant="sidebar" code={adCodes.sidebar} />
              <NewsletterForm compact />
            </div>
          </aside>
        </div>
      </article>

      {related.length ? (
        <section aria-labelledby="related-title" className="mt-16 border-t border-line pt-10">
          <h2 id="related-title" className="font-serif text-2xl text-ink">
            {t.relatedArticles}
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 md:grid-cols-3">
            {related.map((item) => (
              <BlogCard key={item.id} post={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
