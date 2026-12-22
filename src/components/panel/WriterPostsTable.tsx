"use client";

import { Link } from "@/lib/next-compat";
import { useRouter } from "@/lib/next-compat";
import { useState } from "react";
import { LoaderCircle, MessageSquare, Pencil, Trash } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/content";
import type { PostDetail } from "@/lib/types";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DataTable, TableCell, TableHead, TableRow } from "./DataTable";
import { Modal } from "./Modal";

export function WriterPostsTable({ posts }: { posts: PostDetail[] }) {
  const router = useRouter();
  const { refresh } = useCatalog();
  const [feedbackPost, setFeedbackPost] = useState<PostDetail | null>(null);
  const [busy, setBusy] = useState(false);

  async function remove(post: PostDetail) {
    if (!window.confirm(`Delete “${post.title}”? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await apiFetch(`/api/admin/posts?id=${post.id}`, { method: "DELETE" });
      await refresh();
    } finally {
      setBusy(false);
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
      <div className="card overflow-hidden">
        <DataTable>
          <TableHead>
            <th scope="col" className="px-4 py-3">Post</th>
            <th scope="col" className="px-3 py-3">Category</th>
            <th scope="col" className="px-3 py-3">Updated</th>
            <th scope="col" className="px-3 py-3">Status</th>
            <th scope="col" className="px-4 py-3 text-right">Actions</th>
          </TableHead>
          <tbody>
            {posts.map((post) => (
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
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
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
                        className="inline-flex h-8 items-center rounded-lg px-2 text-[11px] font-semibold text-slate-500 hover:text-brand"
                      >
                        View
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => remove(post)}
                      disabled={busy}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      aria-label={`Delete ${post.title}`}
                    >
                      {busy ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Trash className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </tbody>
        </DataTable>
      </div>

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
