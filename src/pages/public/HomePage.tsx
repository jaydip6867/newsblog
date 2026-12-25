import { useEffect, useState } from "react";
import { ArrowRight, Clock, PenLine, Zap } from "lucide-react";
import { BlogCard } from "@/components/blog/BlogCard";
import { useCatalog } from "@/context/CatalogContext";
import { useLanguage } from "@/context/LanguageContext";
import {
  orderParentCategories,
  parseSiteCuration,
  resolveCategoryPosts,
  resolveHeroPost,
} from "@/lib/curation";
import { imageSize, responsiveImageProps } from "@/lib/image-dimensions";
import { getPublishedPostsFromCatalog } from "@/lib/catalog-helpers";
import { Link } from "@/lib/next-compat";
import { usePageSeo } from "@/lib/seo";
import type { PostDetail } from "@/lib/types";

export function HomePage() {
  const { catalog, refresh } = useCatalog();
  const { lang, t, tx, ensureTranslated } = useLanguage();
  const [nowMs, setNowMs] = useState(() => Date.now());

  usePageSeo({
    title: "Meridian Press — Ideas, carefully considered.",
    description:
      "An independent editorial publication covering technology, personal thoughts, lifestyle, and business.",
    path: "/",
  });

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

  useEffect(() => {
    if (!catalog || lang === "en") return;
    const posts = getPublishedPostsFromCatalog(catalog);
    const texts = [
      ...catalog.categories.map((c) => c.name),
      ...posts.flatMap((p) => [p.title, p.excerpt]),
    ];
    void ensureTranslated(texts);
  }, [catalog, lang, ensureTranslated]);

  if (!catalog) return null;

  const posts = getPublishedPostsFromCatalog(catalog);
  const curation = parseSiteCuration(catalog.settings.site_curation);
  const heroPost = resolveHeroPost(posts, curation, nowMs);
  const spotlightPosts = posts
    .filter((post) => post.featured && post.id !== heroPost?.id)
    .slice(0, 3);

  const usedInHero = new Set(heroPost ? [heroPost.id] : []);
  const quickSnippets = posts.filter((post) => !usedInHero.has(post.id)).slice(0, 4);
  const latestPosts = posts.slice(0, 6);

  const parents = orderParentCategories(
    catalog.categories.filter((category) => !category.parentId),
    curation,
  );

  function postsForParent(parentId: number): PostDetail[] {
    if (!catalog) return [];
    const childIds = catalog.categories
      .filter((category) => category.parentId === parentId)
      .map((category) => category.id);
    const allowed = new Set([parentId, ...childIds]);
    return resolveCategoryPosts(parentId, allowed, posts, curation, nowMs).slice(0, 3);
  }

  return (
    <div className="shell pb-10">
      <section className="mb-9 grid items-stretch gap-6 lg:grid-cols-[1.55fr_1fr]">
        {heroPost ? (
          <article className="card card-hover group flex min-w-0 flex-col overflow-hidden">
            {heroPost.image ? (
              <Link
                href={`/blog/${heroPost.slug}`}
                className="block aspect-[16/9] overflow-hidden"
              >
                <img
                  src={heroPost.image}
                  {...responsiveImageProps(heroPost.image, "(max-width: 1024px) 100vw, 760px")}
                  alt={heroPost.imageAlt ?? heroPost.title}
                  width={imageSize(heroPost.image)?.width ?? 1200}
                  height={imageSize(heroPost.image)?.height ?? 800}
                  fetchPriority="high"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </Link>
            ) : null}
            <div className="flex flex-1 flex-col p-6">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="badge-pill badge-warning">{t.leadStory}</span>
                <Link
                  href={`/category/${heroPost.category.slug}`}
                  className="badge-pill badge-primary transition-colors hover:bg-blue-100"
                >
                  {tx(heroPost.category.name)}
                </Link>
              </div>
              <h1 className="mb-3 font-display text-[clamp(1.5rem,2.5vw,2.05rem)] font-bold leading-[1.22] text-ink">
                <Link
                  href={`/blog/${heroPost.slug}`}
                  className="transition-colors hover:text-brand"
                >
                  {tx(heroPost.title)}
                </Link>
              </h1>
              <p className="mb-5 flex-1 text-[0.98rem] leading-relaxed text-muted">
                {tx(heroPost.excerpt)}
              </p>
              <div className="flex items-center justify-between border-t border-line pt-3.5 text-[0.84rem] text-muted">
                <Link
                  href={`/author/${heroPost.author.username}`}
                  className="font-semibold text-ink transition-colors hover:text-brand"
                >
                  {t.by} {heroPost.author.name}
                </Link>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {heroPost.readingTime} {t.minRead}
                </span>
              </div>
            </div>
          </article>
        ) : null}

        <aside className="flex min-w-0 flex-col gap-5">
          <div className="card flex-1 p-[1.35rem]">
            <div className="section-heading mb-2">
              <h2 className="m-0 flex items-center gap-1.5 font-display text-[1.08rem] font-bold text-ink">
                <Zap className="h-4 w-4 text-accent" aria-hidden="true" />
                {t.quickSnippets}
              </h2>
              <Link
                href="/search"
                className="text-[0.8rem] font-semibold text-brand hover:underline"
              >
                {t.all} →
              </Link>
            </div>
            <div>
              {quickSnippets.map((post) => (
                <article key={post.id} className="snippet-list-item">
                  <div className="mb-1 flex justify-between text-[0.76rem] text-muted">
                    <span className="font-bold text-brand">{tx(post.category.name)}</span>
                    <span>
                      {post.readingTime} {t.minBrief}
                    </span>
                  </div>
                  <h3 className="m-0 font-display text-[0.98rem] font-bold leading-[1.38] text-ink">
                    <Link
                      href={`/blog/${post.slug}`}
                      className="transition-colors hover:text-brand"
                    >
                      {tx(post.title)}
                    </Link>
                  </h3>
                </article>
              ))}
            </div>
          </div>

          <div
            className="rounded-[12px] p-5 text-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]"
            style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)" }}
          >
            <div className="text-[0.76rem] font-bold uppercase tracking-[0.06em] text-blue-300">
              {t.openNewsroom}
            </div>
            <h3 className="mt-1 mb-1.5 font-display text-[1.12rem] font-bold text-white">
              {t.publishWithUs}
            </h3>
            <p className="mb-3.5 text-[0.85rem] leading-relaxed text-slate-300">
              {t.publishDesc}
            </p>
            <Link href="/writer/login" className="btn btn-primary w-full py-2 text-[0.8rem]">
              <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
              {t.openWriterPanel}
            </Link>
          </div>
        </aside>
      </section>

      <section aria-labelledby="categories-title" className="card mb-9 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span id="categories-title" className="eyebrow mr-2">
            {t.browse}
          </span>
          <Link
            href="/search"
            className="rounded-full border border-line bg-canvas px-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
          >
            {t.all}
          </Link>
          {parents.map((parent) => (
            <span key={parent.id} className="flex flex-wrap items-center gap-2">
              <Link
                href={`/category/${parent.slug}`}
                className="rounded-full border border-line bg-canvas px-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
              >
                {tx(parent.name)}
              </Link>
              {catalog.categories
                .filter((category) => category.parentId === parent.id)
                .map((child) => (
                  <Link
                    key={child.id}
                    href={`/category/${child.slug}`}
                    className="rounded-full border border-line bg-canvas px-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
                  >
                    {tx(child.name)}
                  </Link>
                ))}
            </span>
          ))}
        </div>
      </section>

      {spotlightPosts.length > 0 ? (
        <section aria-labelledby="spotlight-title" className="mb-10">
          <div className="section-heading">
            <h2 id="spotlight-title" className="m-0 font-display text-[1.35rem] font-bold text-ink">
              {t.editorsSpotlight}
            </h2>
            <span className="badge-pill badge-primary">{t.featured}</span>
          </div>
          <div
            className={
              spotlightPosts.length === 1
                ? "grid gap-5 max-w-2xl"
                : spotlightPosts.length === 2
                  ? "grid gap-5 sm:grid-cols-2"
                  : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            }
          >
            {spotlightPosts.map((post) => (
              <BlogCard key={post.id} post={post} />
            ))}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="latest-title" className="mb-10">
        <div className="section-heading">
          <h2 id="latest-title" className="m-0 font-display text-[1.35rem] font-bold text-ink">
            {t.latestStories}
          </h2>
          <Link
            href="/search"
            className="inline-flex items-center gap-1 text-[0.88rem] font-semibold text-brand hover:underline"
          >
            {t.browseArchive}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {latestPosts.map((post) => (
            <BlogCard key={post.id} post={post} />
          ))}
        </div>
      </section>

      {parents.map((parent) => {
        const categoryPosts = postsForParent(parent.id);
        if (categoryPosts.length === 0) return null;
        return (
          <section key={parent.id} aria-labelledby={`cat-${parent.slug}`} className="mb-10 last:mb-0">
            <div className="section-heading">
              <h2
                id={`cat-${parent.slug}`}
                className="m-0 font-display text-[1.3rem] font-bold text-ink"
              >
                {tx(parent.name)}
              </h2>
              <Link
                href={`/category/${parent.slug}`}
                className="inline-flex items-center gap-1 text-[0.88rem] font-semibold text-brand hover:underline"
              >
                {t.moreIn} {tx(parent.name)}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div
              className={
                categoryPosts.length === 1
                  ? "grid gap-5 max-w-2xl"
                  : categoryPosts.length === 2
                    ? "grid gap-5 sm:grid-cols-2"
                    : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
              }
            >
              {categoryPosts.map((post) => (
                <BlogCard key={post.id} post={post} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
