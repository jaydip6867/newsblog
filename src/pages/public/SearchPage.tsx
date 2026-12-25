import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FileText, Search, Sparkles } from "lucide-react";
import { BlogCard } from "@/components/blog/BlogCard";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { useCatalog } from "@/context/CatalogContext";
import { useLanguage } from "@/context/LanguageContext";
import { getPublishedPostsFromCatalog } from "@/lib/catalog-helpers";
import { Link } from "@/lib/next-compat";
import { getSearchSuggestions, searchPostsWithSimilar } from "@/lib/search";
import { usePageSeo } from "@/lib/seo";

export function SearchPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { catalog } = useCatalog();
  const { t, tx } = useLanguage();

  const q = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "";
  const author = searchParams.get("author") ?? "";
  const date = searchParams.get("date") ?? "";

  const [queryInput, setQueryInput] = useState(q);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const suggestRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQueryInput(q);
  }, [q]);

  useEffect(() => {
    if (!suggestOpen) return;
    function onDocClick(event: MouseEvent) {
      if (suggestRef.current && !suggestRef.current.contains(event.target as Node)) {
        setSuggestOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setSuggestOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [suggestOpen]);

  usePageSeo({
    title: q ? `Search: ${q}` : "Search articles",
    description: "Search Meridian Press articles by keyword, category, author, or publication date.",
  });

  const published = useMemo(
    () => (catalog ? getPublishedPostsFromCatalog(catalog) : []),
    [catalog],
  );
  const suggestions = useMemo(
    () => getSearchSuggestions(catalog, published, queryInput),
    [catalog, published, queryInput],
  );

  if (!catalog) return null;

  const { exact: exactRaw, similar: similarRaw } = searchPostsWithSimilar(published, q);

  const applyMetaFilters = (list: typeof published) => {
    let out = list;
    if (category) {
      out = out.filter(
        (post) => post.category.slug === category || post.parentCategory?.slug === category,
      );
    }
    if (author) out = out.filter((post) => post.author.username === author);
    if (date) {
      const days = Number(date);
      if (Number.isFinite(days) && days > 0) {
        const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
        out = out.filter(
          (post) => post.publishedAt && new Date(post.publishedAt).getTime() >= cutoff,
        );
      }
    }
    return out;
  };

  const results = applyMetaFilters(exactRaw);
  const similarResults = q.trim() ? applyMetaFilters(similarRaw) : [];

  const publishedAuthorIds = new Set(published.map((post) => post.author.id));
  const authors = catalog.users.filter((user) => publishedAuthorIds.has(user.id));
  const parents = catalog.categories.filter((item) => !item.parentId);

  function goSearch(nextQ: string, opts?: { cat?: string; auth?: string; dt?: string }) {
    const params = new URLSearchParams();
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (opts?.cat) params.set("category", opts.cat);
    if (opts?.auth) params.set("author", opts.auth);
    if (opts?.dt) params.set("date", opts.dt);
    setSuggestOpen(false);
    navigate(`/search${params.toString() ? `?${params.toString()}` : ""}`);
  }

  function handleFilterSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const nextQ = String(form.get("q") ?? queryInput).trim();
    const cat = String(form.get("category") ?? "");
    const auth = String(form.get("author") ?? "");
    const dt = String(form.get("date") ?? "");
    goSearch(nextQ, { cat, auth, dt });
  }

  return (
    <div className="shell py-8">
      <Breadcrumbs items={[{ label: t.search }]} />
      <header className="mt-6 max-w-3xl">
        <p className="eyebrow">{t.searchArchive}</p>
        <h1 className="mt-2 font-serif text-3xl leading-tight text-ink sm:text-4xl">
          {t.findStory}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {t.searchDesc}
        </p>
      </header>

      <form onSubmit={handleFilterSubmit} className="card mt-6 space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div ref={suggestRef} className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="search-query-input" className="sr-only">
              {t.search}
            </label>
            <input
              id="search-query-input"
              name="q"
              type="search"
              autoComplete="off"
              value={queryInput}
              onFocus={() => setSuggestOpen(true)}
              onChange={(event) => {
                setQueryInput(event.target.value);
                setSuggestOpen(true);
              }}
              placeholder={t.searchPlaceholder || "Search articles…"}
              className="field h-11 pl-10 text-sm"
            />
            {suggestOpen && (suggestions.keywords.length > 0 || suggestions.articles.length > 0) ? (
              <div
                role="listbox"
                aria-label="Search suggestions"
                className="absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-line bg-white shadow-[0_14px_32px_rgba(15,23,42,0.12)]"
              >
                {suggestions.keywords.length > 0 ? (
                  <div className="p-3">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                      {queryInput.trim() ? "Suggested keywords" : "Popular keywords"}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {suggestions.keywords.map((word) => (
                        <button
                          key={word}
                          type="button"
                          onClick={() => {
                            setQueryInput(word);
                            goSearch(word, { cat: category, auth: author, dt: date });
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
                        >
                          <Search className="h-3 w-3 opacity-60" aria-hidden="true" />
                          {word}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
                {suggestions.articles.length > 0 ? (
                  <div className="border-t border-line p-2">
                    <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                      Matching &amp; similar articles
                    </p>
                    {suggestions.articles.map((article) => (
                      <Link
                        key={article.id}
                        href={`/blog/${article.slug}`}
                        onClick={() => setSuggestOpen(false)}
                        className="flex items-start gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-brand-soft"
                      >
                        <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-ink">{tx(article.title)}</p>
                          <p className="text-[11px] text-muted">{tx(article.category)}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
          <button type="submit" className="btn btn-primary h-11 shrink-0 cursor-pointer px-5">
            <Search className="h-4 w-4" aria-hidden="true" />
            {t.search}
          </button>
        </div>

        <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filter-category" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              {t.category}
            </label>
            <select id="filter-category" name="category" key={`cat-${category}`} defaultValue={category} className="field">
              <option value="">{t.allCategories}</option>
              {parents.map((parent) => (
                <optgroup key={parent.id} label={tx(parent.name)}>
                  <option value={parent.slug}>{tx(parent.name)}</option>
                  {catalog.categories
                    .filter((item) => item.parentId === parent.id)
                    .map((child) => (
                      <option key={child.id} value={child.slug}>
                        {tx(child.name)}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-author" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              {t.author}
            </label>
            <select id="filter-author" name="author" key={`auth-${author}`} defaultValue={author} className="field">
              <option value="">{t.allAuthors}</option>
              {authors.map((writer) => (
                <option key={writer.id} value={writer.username}>
                  {writer.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-date" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              {t.date}
            </label>
            <select id="filter-date" name="date" key={`date-${date}`} defaultValue={date} className="field">
              <option value="">{t.anyTime}</option>
              <option value="7">{t.last7Days}</option>
              <option value="30">{t.last30Days}</option>
              <option value="90">{t.last90Days}</option>
            </select>
          </div>
          <div className="flex items-end">
            <button type="submit" className="btn btn-secondary w-full cursor-pointer">
              {t.applyFilters}
            </button>
          </div>
        </div>
      </form>

      <div className="mt-8 space-y-10">
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-ink">
              {results.length} {results.length === 1 ? t.article : t.articlesPlural}
              {q ? ` ${t.matching} “${q}”` : ""}
            </h2>
            {(q || category || author || date) ? (
              <Link href="/search" className="text-xs font-semibold text-brand hover:underline">
                {t.clearFilters}
              </Link>
            ) : null}
          </div>
          {results.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((post) => (
                <BlogCard key={post.id} post={post} />
              ))}
            </div>
          ) : similarResults.length > 0 ? (
            <p className="rounded-lg border border-blue-200 bg-brand-soft px-4 py-3 text-sm text-brand">
              No exact matches for <strong>“{q}”</strong> — showing similar articles below.
            </p>
          ) : (
            <div className="card p-10 text-center">
              <p className="font-serif text-lg text-ink">{t.noSearchMatches}</p>
              <Link href="/search" className="btn btn-secondary mt-4">
                {t.viewAllArticles}
              </Link>
            </div>
          )}
        </div>

        {similarResults.length > 0 ? (
          <section aria-labelledby="similar-articles-title">
            <div className="mb-4 flex items-center gap-2 border-t border-line pt-6">
              <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
              <h2 id="similar-articles-title" className="font-display text-lg font-bold text-ink">
                Similar articles
              </h2>
              <span className="text-xs text-muted">
                Related by keywords, category, or spelling
              </span>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {similarResults.map((post) => (
                <BlogCard key={post.id} post={post} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
