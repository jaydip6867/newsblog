import { useParams } from "react-router-dom";
import { AtSign, ExternalLink, Globe } from "lucide-react";
import { AdSlot } from "@/components/ui/AdSlot";
import { BlogCard } from "@/components/blog/BlogCard";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { useCatalog } from "@/context/CatalogContext";
import { useLanguage } from "@/context/LanguageContext";
import { getAuthorByUsernameFromCatalog, getPublishedPostsFromCatalog } from "@/lib/catalog-helpers";
import { Link } from "@/lib/next-compat";
import { usePageSeo } from "@/lib/seo";
import { NotFoundPage } from "@/pages/public/StaticPages";

export function AuthorPage() {
  const { username = "" } = useParams();
  const { catalog } = useCatalog();
  const { t, tx } = useLanguage();
  const author = catalog ? getAuthorByUsernameFromCatalog(catalog, username) : undefined;
  usePageSeo({
    title: author ? author.name : "Author",
    description: author?.bio ?? undefined,
    image: author?.avatar ?? null,
  });

  if (!catalog) return null;
  if (!author) return <NotFoundPage />;

  const posts = getPublishedPostsFromCatalog(catalog).filter(
    (post) => post.author.username === username,
  );
  const totalReads = posts.reduce((sum, post) => sum + post.views, 0);

  return (
    <div>
      <section className="border-b border-line bg-white">
        <div className="shell py-8">
          <Breadcrumbs items={[{ label: t.authors }, { label: author.name }]} />
          <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start">
            <img
              src={author.avatar ?? "/images/author-elena.webp"}
              alt={`Portrait of ${author.name}`}
              width={600}
              height={900}
              className="h-24 w-24 shrink-0 rounded-2xl border border-line object-cover sm:h-28 sm:w-28"
            />
            <div className="min-w-0">
              <p className="eyebrow">
                {author.title
                  ? author.title === "Editor-in-chief"
                    ? t.editorInChief
                    : t.contributingWriter
                  : author.role === "admin"
                    ? t.editorInChief
                    : t.contributingWriter}
              </p>
              <h1 className="mt-1 font-serif text-3xl leading-tight text-ink sm:text-4xl">{author.name}</h1>
              <p className="mt-1 text-xs text-slate-500">@{author.username}</p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{tx(author.bio ?? "")}</p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {author.website ? (
                  <a
                    href={author.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
                  >
                    <Globe className="h-3.5 w-3.5" aria-hidden="true" /> {t.website}
                  </a>
                ) : null}
                {author.twitter ? (
                  <a
                    href={author.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
                  >
                    <AtSign className="h-3.5 w-3.5" aria-hidden="true" /> Twitter
                  </a>
                ) : null}
                {author.linkedin ? (
                  <a
                    href={author.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> LinkedIn
                  </a>
                ) : null}
                {author.instagram ? (
                  <a
                    href={author.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Instagram
                  </a>
                ) : null}
                {author.facebook ? (
                  <a
                    href={author.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Facebook
                  </a>
                ) : null}
              </div>
            </div>
            <dl className="mt-2 flex gap-8 border-line sm:ml-auto sm:border-l sm:pl-8">
              <div>
                <dt className="text-[11px] uppercase tracking-[0.14em] text-slate-500">{t.articles}</dt>
                <dd className="font-serif text-2xl font-semibold text-ink">{posts.length}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.14em] text-slate-500">{t.readsLabel}</dt>
                <dd className="font-serif text-2xl font-semibold text-ink">{totalReads.toLocaleString()}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section aria-labelledby="author-posts-title" className="shell py-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">{t.publishedWork}</p>
            <h2 id="author-posts-title" className="mt-1 font-serif text-2xl text-ink">
              {t.articlesBy} {author.name.split(" ")[0]}
            </h2>
          </div>
          <Link href="/search" className="text-xs font-semibold text-brand hover:underline">
            {t.browseAllStories}
          </Link>
        </div>

        {posts.length ? (
          <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <BlogCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <div className="mt-7 rounded-xl border border-dashed border-line bg-white p-10 text-center">
            <p className="font-serif text-lg text-ink">{t.noPublishedYet}</p>
            <p className="mt-1 text-sm text-muted">{t.checkBackSoon}</p>
          </div>
        )}

        <div className="mt-10">
          <AdSlot variant="in-content" />
        </div>
      </section>
    </div>
  );
}
