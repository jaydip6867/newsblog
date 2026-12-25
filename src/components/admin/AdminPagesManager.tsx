"use client";

import { useRouter } from "@/lib/next-compat";
import { useState } from "react";
import { Eye, LoaderCircle, Save } from "lucide-react";
import { ArticleBody } from "@/components/blog/ArticleBody";
import { apiFetch } from "@/lib/api";
import { blocksToMarkdown, formatDate, markdownToBlocks } from "@/lib/content";
import type { PageItem } from "@/lib/types";
import { Modal } from "@/components/panel/Modal";

export function AdminPagesManager({ pages }: { pages: PageItem[] }) {
  const router = useRouter();
  const initial = pages[0] ?? null;
  const [selected, setSelected] = useState<PageItem | null>(initial);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [content, setContent] = useState(initial ? blocksToMarkdown(initial.content) : "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);

  function choose(page: PageItem) {
    setSelected(page);
    setTitle(page.title);
    setDescription(page.description);
    setContent(blocksToMarkdown(page.content));
    setMessage("");
    setError("");
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await apiFetch(`/api/admin/pages?id=${selected.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), description: description.trim(), content }),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not save the page.");
        return;
      }
      setMessage(data.message ?? "Page updated.");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!selected) {
    return <p className="card p-8 text-sm text-slate-500">No pages are available yet.</p>;
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-ink">Static pages CMS</h1>
        <p className="text-sm text-slate-500">
          Edit About, Contact, Privacy Policy, Terms and Disclaimer. Changes appear on the public site.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        <nav className="card h-fit overflow-hidden" aria-label="Static pages">
          {pages.map((page) => (
            <button
              key={page.slug}
              type="button"
              onClick={() => choose(page)}
              className={
                selected.slug === page.slug
                  ? "block w-full border-b border-line bg-brand-soft px-4 py-3 text-left"
                  : "block w-full border-b border-line px-4 py-3 text-left hover:bg-slate-50"
              }
            >
              <span className={selected.slug === page.slug ? "text-sm font-semibold text-brand" : "text-sm font-semibold text-ink"}>
                {page.title}
              </span>
              <span className="mt-0.5 block font-mono text-[10px] text-slate-400">/{page.slug}</span>
            </button>
          ))}
        </nav>

        <form onSubmit={save} className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-ink">{selected.title}</h2>
              <p className="text-[11px] text-slate-500">
                Updated {formatDate(selected.updatedAt)} · /{selected.slug}
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPreviewOpen(true)} className="btn btn-secondary text-xs">
                <Eye className="h-4 w-4" />
                Preview
              </button>
              <button type="submit" disabled={busy} className="btn btn-primary text-xs">
                {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save page
              </button>
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="page-title" className="mb-1 block text-[11px] font-semibold text-slate-500">
              Page title
            </label>
            <input
              id="page-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="field"
            />
          </div>
          <div className="mt-3">
            <label htmlFor="page-description" className="mb-1 block text-[11px] font-semibold text-slate-500">
              Meta description
            </label>
            <textarea
              id="page-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={2}
              className="field resize-y"
            />
          </div>
          <div className="mt-3">
            <label htmlFor="page-content" className="mb-1 block text-[11px] font-semibold text-slate-500">
              Content (semantic markup)
            </label>
            <textarea
              id="page-content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              rows={22}
              className="field resize-y font-mono text-[12px] leading-relaxed"
            />
            <p className="mt-1.5 text-[10px] leading-relaxed text-slate-500">
              Use <code>##</code> for <code>&lt;h2&gt;</code>, <code>###</code> for <code>&lt;h3&gt;</code>,{" "}
              <code>&gt;</code> for blockquotes, <code>-</code> for lists and <code>![alt](src &quot;caption&quot;)</code> for figures.
            </p>
          </div>

          {error ? (
            <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
              {error}
            </p>
          ) : null}
          {message ? (
            <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700" role="status">
              {message}
            </p>
          ) : null}
        </form>
      </div>

      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`Preview: ${selected.title}`}
        description="Rendered with the same semantic components as the public page."
        wide
      >
        <div className="rounded-xl border border-line bg-canvas p-5 sm:p-8">
          <article>
            <h1 className="font-serif text-3xl leading-tight text-ink">{title || selected.title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>
            <div className="my-5 border-t border-line" />
            <ArticleBody blocks={markdownToBlocks(content)} showAds={false} />
          </article>
        </div>
      </Modal>
    </div>
  );
}
