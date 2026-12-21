import { useNavigate, useSearchParams } from "react-router-dom";
import { BlogCard } from "@/components/ui/BlogCard";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { SearchBox } from "@/components/ui/SearchBox";
import { useCatalog } from "@/context/CatalogContext";
import { getPublishedPostsFromCatalog } from "@/lib/catalog-helpers";
import { blocksToPlainText } from "@/lib/content";
import { Link } from "@/lib/next-compat";

export function SearchPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { catalog } = useCatalog();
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

  const writers = catalog.users.filter((user) => user.role === "writer");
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
      <Breadcrumbs items={[{ label: "Search" }]} />
      <header className="mt-6 max-w-3xl">
        <p className="eyebrow">Search the archive</p>
        <h1 className="mt-2 font-serif text-3xl leading-tight text-ink sm:text-4xl">
          Find a story worth reading
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Search by title, topic, author or a phrase from an article. Try something specific — most
          readers find what they need in two or three words.
        </p>
      </header>

      <div className="mt-6 max-w-2xl">
        <SearchBox initialQuery={q} large />
      </div>

      <form onSubmit={handleFilterSubmit} className="card mt-5 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="filter-category" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            Category
          </label>
          <select id="filter-category" name="category" defaultValue={category} className="field">
            <option value="">All categories</option>
            {parents.map((parent) => (
              <optgroup key={parent.id} label={parent.name}>
                <option value={parent.slug}>{parent.name}</option>
                {catalog.categories
                  .filter((item) => item.parentId === parent.id)
                  .map((child) => (
                    <option key={child.id} value={child.slug}>
                      {child.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-author" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            Author
          </label>
          <select id="filter-author" name="author" defaultValue={author} className="field">
            <option value="">All authors</option>
            {writers.map((writer) => (
              <option key={writer.id} value={writer.username}>
                {writer.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-date" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            Date
          </label>
          <select id="filter-date" name="date" defaultValue={date} className="field">
            <option value="">Any time</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
        </div>
        <div className="flex items-end">
          <button type="submit" className="btn btn-primary w-full">
            Apply filters
          </button>
        </div>
      </form>

      <div className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink">
            {results.length} {results.length === 1 ? "article" : "articles"}
            {q ? ` matching “${q}”` : ""}
          </h2>
          {(q || category || author || date) ? (
            <Link href="/search" className="text-xs font-semibold text-brand hover:underline">
              Clear filters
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
            <p className="font-serif text-lg text-ink">No articles matched your search.</p>
            <Link href="/search" className="btn btn-secondary mt-4">
              View all articles
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
