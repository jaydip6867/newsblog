"use client";

import { Link } from "@/lib/next-compat";
import { useRouter } from "@/lib/next-compat";
import { useMemo, useState } from "react";
import { Check, CircleX, Eye, FilePenLine, LoaderCircle, Pencil, Search, Star, Trash } from "lucide-react";
import { ArticleBody } from "@/components/blog/ArticleBody";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCatalog } from "@/context/CatalogContext";
import { apiFetch } from "@/lib/api";
import { formatDate, runSeoChecks } from "@/lib/content";
import { cn } from "@/lib/cn";
import type { PostDetail, PostStatus } from "@/lib/types";
import { DataTable, TableCell, TableHead, TableRow } from "@/components/panel/DataTable";
import { Modal } from "@/components/panel/Modal";
import { SeoChecker } from "@/components/writer/SeoChecker";

const TABS: { key: "all" | PostStatus; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending Review" },
  { key: "published", label: "Published" },
  { key: "rejected", label: "Rejected" },
  { key: "draft", label: "Drafts" },
];

export function AdminPostsManager({
  posts,
  initialReviewId,
}: {
  posts: PostDetail[];
  initialReviewId?: number;
}) {
  const router = useRouter();
  const { refresh } = useCatalog();
  const [tab, setTab] = useState<"all" | PostStatus>("all");
  const [query, setQuery] = useState("");
  const [review, setReview] = useState<PostDetail | null>(
    initialReviewId ? posts.find((post) => post.id === initialReviewId) ?? null : null,
  );
  const [rejecting, setRejecting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesTab = tab === "all" || post.status === tab;
      const matchesQuery =
        !needle ||
        `${post.title} ${post.author.name} ${post.category.name} ${post.slug}`
          .toLowerCase()
          .includes(needle);
      return matchesTab && matchesQuery;
    });
  }, [posts, tab, query]);

  async function action(id: number, payload: Record<string, string>) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch(`/api/admin/posts?id=${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? "That action could not be completed.");
        return;
      }
      setMessage(data.message ?? "Done.");
      setReview(null);
      setRejecting(false);
      setFeedback("");
      await refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(post: PostDetail) {
    if (!window.confirm(`Delete “${post.title}”? This cannot be undone.`)) return;
    setBusy(true);
    try {
      const response = await apiFetch(`/api/admin/posts?id=${post.id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Delete failed.");
        return;
      }
      setMessage("Post deleted.");
      setReview(null);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  const counts = (key: "all" | PostStatus) =>
    key === "all" ? posts.length : posts.filter((post) => post.status === key).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Posts &amp; approval</h1>
          <p className="text-sm text-slate-500">
            Review rendered SEO HTML, approve, reject with feedback, or manage the archive.
          </p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search posts, authors…"
            className="field w-64 pl-9"
            aria-label="Search posts"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1 rounded-lg border border-line bg-white p-1">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition",
              tab === item.key ? "bg-ink text-white" : "text-muted hover:bg-slate-50 hover:text-ink",
            )}
          >
            {item.label}
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px]",
                tab === item.key ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500",
              )}
            >
              {counts(item.key)}
            </span>
          </button>
        ))}
      </div>

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700" role="status">
          {message}
        </p>
      ) : null}

      <div className="card overflow-hidden">
        {/* Mobile stacked card layout — zero clipping or horizontal scroll */}
        <div className="divide-y divide-line md:hidden">
          {filtered.map((post) => (
            <div key={post.id} className="space-y-3 p-4">
              <div className="flex items-start gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.image || "/images/workspace.webp"}
                  alt=""
                  width={1400}
                  height={933}
                  className="h-14 w-20 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="line-clamp-2 text-sm font-semibold leading-snug text-ink">{post.title}</p>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                    <span>{post.author.name}</span>
                    <span>·</span>
                    <span>{post.category.name}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3 w-3 text-slate-400" aria-hidden="true" />
                      {post.views.toLocaleString()}
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <StatusBadge status={post.status} />
                    <span className="text-[11px] text-slate-400">
                      {post.wordCount} words · {post.readingTime} min
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link
                  href={`/admin/editor?post=${post.id}`}
                  className="btn btn-secondary min-h-[40px] cursor-pointer px-3 text-xs"
                  aria-label={`Edit ${post.title}`}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </Link>
                <Link
                  href={`/admin/posts?review=${post.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary min-h-[40px] cursor-pointer px-3 text-xs"
                >
                  Review
                </Link>
                {post.status !== "published" ? (
                  <button
                    type="button"
                    onClick={() => action(post.id, { action: "approve" })}
                    disabled={busy}
                    className="btn btn-primary min-h-[40px] cursor-pointer px-3 text-xs"
                    aria-label={`Publish ${post.title}`}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Publish
                  </button>
                ) : null}
                {post.status !== "draft" ? (
                  <button
                    type="button"
                    onClick={() => action(post.id, { action: "move-to-draft" })}
                    disabled={busy}
                    className="btn btn-secondary min-h-[40px] cursor-pointer px-3 text-xs"
                    aria-label={`Move ${post.title} to draft`}
                  >
                    <FilePenLine className="h-3.5 w-3.5" aria-hidden="true" />
                    Draft
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => remove(post)}
                  disabled={busy}
                  className="ml-auto inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-line text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                  aria-label={`Delete ${post.title}`}
                >
                  <Trash className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Tablet / Desktop table — compact columns fit cleanly without clipping */}
        <div className="hidden md:block">
          <DataTable>
            <TableHead>
              <th scope="col" className="px-3 py-3">Post</th>
              <th scope="col" className="hidden px-2.5 py-3 2xl:table-cell">Author</th>
              <th scope="col" className="hidden px-2.5 py-3 lg:table-cell">Category</th>
              <th scope="col" className="px-2.5 py-3">Views</th>
              <th scope="col" className="hidden px-2.5 py-3 2xl:table-cell">Updated</th>
              <th scope="col" className="px-2.5 py-3">Status</th>
              <th scope="col" className="px-3 py-3 text-right">Actions</th>
            </TableHead>
            <tbody>
              {filtered.map((post) => (
                <TableRow key={post.id}>
                  <TableCell className="px-3">
                    <div className="flex items-center gap-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={post.image || "/images/workspace.webp"}
                        alt=""
                        width={1400}
                        height={933}
                        className="h-10 w-14 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0">
                        <p className="max-w-[180px] truncate text-sm font-semibold text-ink lg:max-w-[200px] 2xl:max-w-[260px]">
                          {post.title}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-400">
                          {post.featured ? <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> : null}
                          <span className="2xl:hidden">{post.author.name} ·</span>
                          <span className="lg:hidden">{post.category.name} ·</span>
                          <span>{post.wordCount} words</span>
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden 2xl:table-cell">
                    <span className="whitespace-nowrap text-xs text-muted">{post.author.name}</span>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <span className="whitespace-nowrap text-xs text-muted">{post.category.name}</span>
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-ink">
                      <Eye className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {post.views.toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell className="hidden 2xl:table-cell">
                    <span className="whitespace-nowrap text-xs text-muted">
                      {formatDate(post.updatedAt, { month: "short", year: "numeric" })}
                    </span>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={post.status} />
                  </TableCell>
                  <TableCell className="px-3">
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      <Link
                        href={`/admin/editor?post=${post.id}`}
                        className="btn btn-secondary h-8 cursor-pointer px-2 text-[11px]"
                        aria-label={`Edit ${post.title}`}
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        Edit
                      </Link>
                      <Link
                        href={`/admin/posts?review=${post.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary h-8 cursor-pointer px-2 text-[11px]"
                      >
                        Review
                      </Link>
                      {post.status !== "published" ? (
                        <button
                          type="button"
                          onClick={() => action(post.id, { action: "approve" })}
                          disabled={busy}
                          className="btn btn-primary h-8 cursor-pointer px-2 text-[11px]"
                          aria-label={`Publish ${post.title}`}
                          title="Publish post"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Publish
                        </button>
                      ) : null}
                      {post.status !== "draft" ? (
                        <button
                          type="button"
                          onClick={() => action(post.id, { action: "move-to-draft" })}
                          disabled={busy}
                          className="btn btn-secondary h-8 cursor-pointer px-2 text-[11px]"
                          aria-label={`Move ${post.title} to draft`}
                          title="Move to draft"
                        >
                          <FilePenLine className="h-3 w-3" aria-hidden="true" />
                          Draft
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => remove(post)}
                        disabled={busy}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                        aria-label={`Delete ${post.title}`}
                      >
                        <Trash className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </tbody>
          </DataTable>
        </div>
        {!filtered.length ? (
          <p className="border-t border-line px-4 py-10 text-center text-sm text-slate-500">
            No posts in this view.
          </p>
        ) : null}
      </div>

      <Modal
        open={Boolean(review)}
        onClose={() => {
          setReview(null);
          setRejecting(false);
        }}
        title="Review preview"
        description={
          review ? `${review.author.name} · ${review.category.name} · ${formatDate(review.updatedAt)}` : undefined
        }
        wide
      >
        {review ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={review.status} />
              {review.featured ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                  <Star className="h-3 w-3 fill-amber-500 text-amber-500" /> Featured
                </span>
              ) : null}
              <span className="text-[11px] text-slate-500">
                {review.wordCount} words · {review.readingTime} min read · {review.views.toLocaleString()} views
              </span>
            </div>

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
              <article className="rounded-xl border border-line bg-canvas p-5">
                <p className="eyebrow">{review.category.name}</p>
                <h3 className="mt-1 font-serif text-2xl leading-tight text-ink">{review.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{review.excerpt}</p>
                <div className="my-4 border-t border-line" />
                <ArticleBody blocks={review.content} showAds={false} />
              </article>
              <div className="space-y-4">
                <SeoChecker
                  checks={runSeoChecks({
                    title: review.title,
                    metaTitle: review.metaTitle,
                    metaDescription: review.metaDescription,
                    content: review.content,
                  })}
                />
                <div className="rounded-lg border border-line bg-white p-3 text-[11px] leading-relaxed text-slate-500">
                  <p className="font-semibold text-ink">Search settings</p>
                  <p className="mt-1">Meta title: {review.metaTitle || "—"}</p>
                  <p className="mt-1">Description: {review.metaDescription || "—"}</p>
                </div>
              </div>
            </div>

            {error ? (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
                {error}
              </p>
            ) : null}

            {rejecting ? (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                <label htmlFor="reject-feedback" className="text-xs font-semibold text-red-900">
                  Feedback note (required)
                </label>
                <textarea
                  id="reject-feedback"
                  value={feedback}
                  onChange={(event) => setFeedback(event.target.value)}
                  rows={3}
                  className="field mt-2"
                  placeholder="Explain what needs to change before this can be published."
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => action(review.id, { action: "reject", feedback })}
                    disabled={busy || feedback.trim().length < 5}
                    className="btn btn-danger"
                  >
                    {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CircleX className="h-4 w-4" />}
                    Reject with feedback
                  </button>
                  <button type="button" onClick={() => setRejecting(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
                <Link href={`/admin/editor?post=${review.id}`} className="btn btn-secondary">
                  <Pencil className="h-4 w-4" />
                  Edit
                </Link>
                {review.status === "published" ? (
                  <Link
                    href={`/blog/${review.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary"
                  >
                    <Eye className="h-4 w-4" />
                    View live
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={() => action(review.id, { action: "approve" })}
                  disabled={busy}
                  className="btn btn-primary"
                >
                  {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  Approve &amp; publish
                </button>
                {review.status !== "draft" ? (
                  <button
                    type="button"
                    onClick={() => action(review.id, { action: "move-to-draft" })}
                    disabled={busy}
                    className="btn btn-secondary cursor-pointer"
                  >
                    <FilePenLine className="h-4 w-4" aria-hidden="true" />
                    Move to draft
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setRejecting(true)}
                  className="btn btn-danger"
                >
                  <CircleX className="h-4 w-4" />
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => action(review.id, { action: "toggle-featured" })}
                  disabled={busy}
                  className="btn btn-secondary"
                >
                  <Star className="h-4 w-4" />
                  {review.featured ? "Remove featured" : "Toggle featured"}
                </button>
                <button type="button" onClick={() => remove(review)} disabled={busy} className="btn btn-ghost text-red-600">
                  <Trash className="h-4 w-4" />
                  Delete
                </button>
              </div>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
