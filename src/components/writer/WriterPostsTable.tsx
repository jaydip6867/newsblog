"use client";

import { Link } from "@/lib/next-compat";
import { useMemo, useState } from "react";
import { Eye, LoaderCircle, MessageSquare, Pencil, Search, Trash, X } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/content";
import type { PostDetail } from "@/lib/types";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DataTable, TableCell, TableHead, TableRow } from "@/components/panel/DataTable";
import { Modal } from "@/components/panel/Modal";

export function WriterPostsTable({
  posts,
  showFilters = false,
}: {
  posts: PostDetail[];
  showFilters?: boolean;
}) {
  const { catalog, refresh } = useCatalog();
  const [feedbackPost, setFeedbackPost] = useState<PostDetail | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [categorySlug, setCategorySlug] = useState("");

  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of catalog?.categories ?? []) {
      map.set(c.slug, c.name);
    }
    for (const p of posts) {
      if (p.category?.slug && !map.has(p.category.slug)) {
        map.set(p.category.slug, p.category.name);
      }
    }
    return [...map.entries()]
      .map(([slug, name]) => ({ slug, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [catalog?.categories, posts]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      if (categorySlug && post.category?.slug !== categorySlug) return false;
      if (!q) return true;
      const inTitle = post.title.toLowerCase().includes(q);
      const inSlug = post.slug.toLowerCase().includes(q);
      const inExcerpt = (post.excerpt ?? "").toLowerCase().includes(q);
      const inCat = (post.category?.name ?? "").toLowerCase().includes(q);
      const inTags = (post.tags ?? []).some((t) =>
        (typeof t === "string" ? t : t.name).toLowerCase().includes(q),
      );
      return inTitle || inSlug || inExcerpt || inCat || inTags;
    });
  }, [posts, query, categorySlug]);

  const hasActiveFilters = Boolean(query.trim() || categorySlug);

  async function remove(post: PostDetail) {
    if (!window.confirm(`Delete “${post.title}”? This cannot be undone.`)) return;
    setDeletingId(post.id);
    try {
      await apiFetch(`/api/admin/posts?id=${post.id}`, { method: "DELETE" });
      await refresh();
    } finally {
      setDeletingId(null);
    }
  }

  if (!posts.length) {
    return (
      <div className="card p-10 text-center">
        <p className="font-serif text-lg text-ink">No posts yet</p>
        <p className="mt-1 text-sm text-slate-500">Start a draft and it will appear here.</p>
        <Link href="/writer/editor" className="btn btn-primary mt-4">
          New blog post
        </Link>
      </div>
    );
  }

  return (
    <>
      {showFilters ? (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, slug, or tag…"
                aria-label="Search my posts"
                className="field pl-9"
              />
            </div>
            <select
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              aria-label="Filter by category"
              className="field w-full sm:w-48"
            >
              <option value="">All categories</option>
              {categoryOptions.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCategorySlug("");
                }}
                className="inline-flex cursor-pointer items-center gap-1 self-start whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-ink sm:self-auto"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            ) : null}
          </div>
          <p className="text-xs text-slate-500">
            Showing <span className="font-semibold text-ink">{filteredPosts.length}</span> of{" "}
            <span className="font-semibold text-ink">{posts.length}</span>{" "}
            {posts.length === 1 ? "post" : "posts"}
          </p>
        </div>
      ) : null}

      {filteredPosts.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="font-serif text-lg text-ink">No matching posts</p>
          <p className="mt-1 text-sm text-slate-500">
            Try a different search term or clear the category filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategorySlug("");
            }}
            className="btn btn-secondary mt-4 cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <DataTable>
            <TableHead>
              <th scope="col" className="px-4 py-3">Post</th>
              <th scope="col" className="px-3 py-3">Category</th>
              <th scope="col" className="px-3 py-3 text-right">Views</th>
              <th scope="col" className="px-3 py-3">Updated</th>
              <th scope="col" className="px-3 py-3">Status</th>
              <th scope="col" className="px-4 py-3 text-right">Actions</th>
            </TableHead>
            <tbody>
              {filteredPosts.map((post) => (
                <TableRow key={post.id}>
                  <TableCell className="px-4">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={post.image ?? "/images/workspace.webp"}
                        alt=""
                        width={1400}
                        height={933}
                        className="h-11 w-16 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0">
                        <Link
                          href={`/writer/editor?post=${post.id}`}
                          className="block max-w-xs truncate text-sm font-semibold text-ink hover:text-brand hover:underline"
                        >
                          {post.title}
                        </Link>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">/blog/{post.slug}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-muted">{post.category.name}</span>
                  </TableCell>
                  <TableCell className="text-right">
                    <span
                      className="inline-flex items-center justify-end gap-1.5 text-xs font-semibold tabular-nums text-ink"
                      title={`${(post.views ?? 0).toLocaleString()} total views`}
                    >
                      <Eye className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {(post.views ?? 0).toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-muted">
                      {formatDate(post.updatedAt, { month: "short", year: "numeric" })}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <StatusBadge status={post.status} />
                      {post.feedback ? (
                        <button
                          type="button"
                          onClick={() => setFeedbackPost(post)}
                          className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
                        >
                          <MessageSquare className="h-3 w-3" /> Read feedback
                        </button>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="px-4">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`/writer/editor?post=${post.id}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-ink"
                        aria-label={`Edit ${post.title}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                      {post.status === "published" ? (
                        <Link
                          href={`/blog/${post.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center rounded-lg px-2 text-[11px] font-semibold text-slate-500 hover:text-brand"
                        >
                          View
                        </Link>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => remove(post)}
                        disabled={deletingId === post.id}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label={`Delete ${post.title}`}
                      >
                        {deletingId === post.id ? (
                          <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </tbody>
          </DataTable>
        </div>
      )}

      <Modal
        open={Boolean(feedbackPost)}
        onClose={() => setFeedbackPost(null)}
        title="Editor feedback"
        description={feedbackPost ? `On “${feedbackPost.title}”` : undefined}
      >
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
          {feedbackPost?.feedback ?? "No feedback note was left."}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Update the article in the editor, then submit it for review again.
        </p>
        {feedbackPost ? (
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setFeedbackPost(null)} className="btn btn-secondary">
              Close
            </button>
            <Link href={`/writer/editor?post=${feedbackPost.id}`} className="btn btn-primary">
              Open in editor
            </Link>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
