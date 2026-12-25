import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { BlogCard } from "@/components/blog/BlogCard";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Sidebar } from "@/components/layout/Sidebar";
import { useCatalog } from "@/context/CatalogContext";
import { useLanguage } from "@/context/LanguageContext";
import { parseSiteCuration, resolveCategoryPosts } from "@/lib/curation";
import {
  getCategoryBySlugFromCatalog,
  getPublishedPostsFromCatalog,
  getTrendingPostsFromCatalog,
} from "@/lib/catalog-helpers";
import { Link } from "@/lib/next-compat";
import { usePageSeo } from "@/lib/seo";
import { NotFoundPage } from "@/pages/public/StaticPages";

export function CategoryPage() {
  const { slug = "" } = useParams();
  const [searchParams] = useSearchParams();
  const { catalog, refresh } = useCatalog();
  const { t, tx } = useLanguage();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const sync = () => {
      setNowMs(Date.now());
      if (document.visibilityState === "visible") {
        void refresh({ passive: true });
      }
    };
    const id = window.setInterval(sync, 30_000);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [refresh]);

  const category = catalog ? getCategoryBySlugFromCatalog(catalog, slug) : undefined;
  usePageSeo({
    title: category ? category.name : "Category",
    description: category?.description,
  });

  if (!catalog) return null;
  if (!category) return <NotFoundPage />;

  const parent = category.parentId
    ? catalog.categories.find((item) => item.id === category.parentId) ?? null
    : null;
  const children = catalog.categories.filter((item) => item.parentId === category.id);
  const childIds = children.map((c) => c.id);
  const allowedIds = new Set([category.id, ...childIds]);

  const publishedPosts = getPublishedPostsFromCatalog(catalog);
  const curation = parseSiteCuration(catalog.settings.site_curation);
  const sub = searchParams.get("sub") ?? "";
  const pageParam = Number(searchParams.get("page") ?? "1");
  const subCategory = sub ? children.find((c) => c.slug === sub) ?? null : null;
  const filtered = subCategory
    ? resolveCategoryPosts(subCategory.id, new Set([subCategory.id]), publishedPosts, curation, nowMs)
    : resolveCategoryPosts(category.id, allowedIds, publishedPosts, curation, nowMs);
  const perPage = 6;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const currentPage = Math.min(Math.max(1, Number.isFinite(pageParam) ? pageParam : 1), totalPages);
  const visible = filtered.slice((currentPage - 1) * perPage, currentPage * perPage);

  const trending = getTrendingPostsFromCatalog(catalog, 4);
  const settings = catalog.settings;
  const adCode = settings.ad_sidebar_enabled === "true" ? settings.ad_sidebar_code : "";

  const pageHref = (page: number) => {
    const params = new URLSearchParams();
    if (sub) params.set("sub", sub);
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    return `/category/${slug}${qs ? `?${qs}` : ""}`;
  };

  const navParent = parent ?? category;
  const navChildren = catalog.categories.filter((item) => item.parentId === navParent.id);

  return (
    <div className="shell py-8">
      <Breadcrumbs
        items={[
          ...(parent ? [{ label: tx(parent.name), href: `/category/${parent.slug}` }] : []),
          { label: tx(category.name) },
        ]}
      />

      <header className="mt-6 border-b border-line pb-8">
        <p className="eyebrow">{parent ? tx(parent.name) : t.category}</p>
        <h1 className="mt-2 font-serif text-3xl leading-tight text-ink sm:text-4xl">{tx(category.name)}</h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">{tx(category.description)}</p>
        <p className="mt-3 text-xs text-slate-500">
          {filtered.length} {filtered.length === 1 ? t.article : t.articlesPlural}
          {sub ? ` ${t.inThisSubCategory}` : ""}
        </p>
      </header>

      {navChildren.length ? (
        <nav aria-label="Sub-categories" className="mt-5 flex flex-wrap items-center gap-2">
          <Link
            href={`/category/${navParent.slug}`}
            className={
              !parent && sub === ""
                ? "rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-white"
                : "rounded-full border border-line bg-canvas px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
            }
          >
            {t.all} {tx(navParent.name)}
          </Link>
          {navChildren.map((child) => (
            <Link
              key={child.id}
              href={`/category/${child.slug}`}
              className={
                category.id === child.id || sub === child.slug
                  ? "rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-white"
                  : "rounded-full border border-line bg-canvas px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
              }
            >
              {tx(child.name)}
            </Link>
          ))}
        </nav>
      ) : null}

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          {visible.length ? (
            <div className="grid gap-6 sm:grid-cols-2">
              {visible.map((post) => (
                <BlogCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-line bg-white p-10 text-center">
              <h2 className="font-serif text-xl text-ink">{t.nothingHereYet}</h2>
              <p className="mt-2 text-sm text-muted">
                {t.nothingHereDesc}
              </p>
              <Link href="/" className="btn btn-secondary mt-5">
                {t.backToHome}
              </Link>
            </div>
          )}

          {totalPages > 1 ? (
            <nav aria-label="Pagination" className="mt-10 flex items-center justify-between border-t border-line pt-6 text-sm">
              <Link
                href={pageHref(Math.max(1, currentPage - 1))}
                aria-disabled={currentPage === 1}
                className={`btn btn-secondary ${currentPage === 1 ? "pointer-events-none opacity-40" : ""}`}
              >
                {t.previous}
              </Link>
              <span className="text-xs text-slate-500">
                {t.page} {currentPage} {t.of} {totalPages}
              </span>
              <Link
                href={pageHref(Math.min(totalPages, currentPage + 1))}
                aria-disabled={currentPage === totalPages}
                className={`btn btn-secondary ${currentPage === totalPages ? "pointer-events-none opacity-40" : ""}`}
              >
                {t.next}
              </Link>
            </nav>
          ) : null}
        </div>
        <Sidebar posts={trending} adCode={adCode} />
      </div>
    </div>
  );
}
