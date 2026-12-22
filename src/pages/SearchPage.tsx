import { useNavigate, useSearchParams } from "react-router-dom";
import { BlogCard } from "@/components/ui/BlogCard";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { SearchBox } from "@/components/ui/SearchBox";
import { useCatalog } from "@/context/CatalogContext";
import { useLanguage } from "@/context/LanguageContext";
import { getPublishedPostsFromCatalog } from "@/lib/catalog-helpers";
import { blocksToPlainText } from "@/lib/content";
import { Link } from "@/lib/next-compat";

export function SearchPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { catalog } = useCatalog();
  const { t, tx } = useLanguage();
  if (!catalog) return null;

  const q = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "";
  const author = searchParams.get("author") ?? "";
  const date = searchParams.get("date") ?? "";

  const published = getPublishedPostsFromCatalog(catalog);
  const needle = q.trim().toLowerCase();

  let results = needle
    ? published.filter((post) => {
        const hay = `${post.title} ${post.excerpt} ${post.author.name} ${post.category.name} ${post.tags
          .map((t) => t.name)
          .join(" ")} ${blocksToPlainText(post.content)}`.toLowerCase();
        return hay.includes(needle);
      })
    : published;

  if (category) {
    results = results.filter(
      (post) => post.category.slug === category || post.parentCategory?.slug === category,
    );
  }
  if (author) results = results.filter((post) => post.author.username === author);
  if (date) {
    const days = Number(date);
    if (Number.isFinite(days) && days > 0) {
      const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
      results = results.filter(
        (post) => post.publishedAt && new Date(post.publishedAt).getTime() >= cutoff,
      );
    }
  }

  const publishedAuthorIds = new Set(published.map((post) => post.author.id));
  const authors = catalog.users.filter((user) => publishedAuthorIds.has(user.id));
  const parents = catalog.categories.filter((item) => !item.parentId);

  function handleFilterSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    const cat = String(form.get("category") ?? "");
    const auth = String(form.get("author") ?? "");
    const dt = String(form.get("date") ?? "");
    if (cat) params.set("category", cat);
    if (auth) params.set("author", auth);
    if (dt) params.set("date", dt);
    navigate(`/search${params.toString() ? `?${params.toString()}` : ""}`);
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

      <div className="mt-6 max-w-2xl">
        <SearchBox initialQuery={q} large />
      </div>

      <form onSubmit={handleFilterSubmit} className="card mt-5 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="filter-category" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            {t.category}
          </label>
          <select id="filter-category" name="category" defaultValue={category} className="field">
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
          <select id="filter-author" name="author" defaultValue={author} className="field">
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
          <select id="filter-date" name="date" defaultValue={date} className="field">
            <option value="">{t.anyTime}</option>
            <option value="7">{t.last7Days}</option>
            <option value="30">{t.last30Days}</option>
            <option value="90">{t.last90Days}</option>
          </select>
        </div>
        <div className="flex items-end">
          <button type="submit" className="btn btn-primary w-full">
            {t.applyFilters}
          </button>
        </div>
      </form>

      <div className="mt-8">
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
        ) : (
          <div className="card p-10 text-center">
            <p className="font-serif text-lg text-ink">{t.noSearchMatches}</p>
            <Link href="/search" className="btn btn-secondary mt-4">
              {t.viewAllArticles}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
