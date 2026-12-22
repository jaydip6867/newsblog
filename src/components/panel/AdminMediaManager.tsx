"use client";

import { useRouter } from "@/lib/next-compat";
import { useState } from "react";
import { Check, ImagePlus, LoaderCircle, Pencil, Search, Trash, UserRound } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { MediaItem } from "@/lib/types";
import { Modal } from "./Modal";

type Filter = "all" | "missing-alt" | "with-alt";

export function AdminMediaManager({ media }: { media: MediaItem[] }) {
  const router = useRouter();
  const { refresh } = useCatalog();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<MediaItem | null>(null);
  const [form, setForm] = useState({ url: "", alt: "", caption: "", format: "webp" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const filtered = media.filter((item) => {
    const matchesQuery =
      !query.trim() ||
      `${item.alt} ${item.url} ${item.caption ?? ""}`.toLowerCase().includes(query.toLowerCase());
    const matchesFilter =
      filter === "all" || (filter === "missing-alt" ? !item.alt.trim() : Boolean(item.alt.trim()));
    return matchesQuery && matchesFilter;
  });

  async function addImage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await apiFetch("/api/admin/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not add the image.");
        return;
      }
      setMessage("Image added to the library.");
      setAddOpen(false);
      setForm({ url: "", alt: "", caption: "", format: "webp" });
      await refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setBusy(true);
    setError("");
    try {
      const response = await apiFetch(`/api/admin/media?id=${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: form.url, alt: form.alt, caption: form.caption }),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not update the image.");
        return;
      }
      setMessage(data.message ?? "Image updated.");
      setEditing(null);
      await refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: MediaItem) {
    if (!window.confirm("Delete this image from the media library?")) return;
    setBusy(true);
    try {
      await apiFetch(`/api/admin/media?id=${item.id}`, { method: "DELETE" });
      setMessage("Image deleted.");
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  function openEdit(item: MediaItem) {
    setEditing(item);
    setForm({ url: item.url, alt: item.alt, caption: item.caption ?? "", format: item.format });
    setError("");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Media library</h1>
          <p className="text-sm text-slate-500">
            {media.length} assets · WebP uploads · {media.filter((item) => !item.alt.trim()).length} missing alt text
          </p>
        </div>
        <button type="button" onClick={() => setAddOpen(true)} className="btn btn-primary">
          <ImagePlus className="h-4 w-4" />
          Add image
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by alt text or URL"
            className="field pl-9"
            aria-label="Search media"
          />
        </div>
        {(["all", "missing-alt", "with-alt"] as Filter[]).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-semibold capitalize",
              filter === value
                ? "border-ink bg-ink text-white"
                : "border-line bg-white text-muted hover:border-slate-400",
            )}
          >
            {value === "all" ? "All" : value === "missing-alt" ? "Missing alt" : "Alt set"}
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((item) => (
          <article key={item.id} className="card overflow-hidden">
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.url}
                alt={item.alt}
                width={item.width}
                height={item.height}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
              <span className="absolute left-2 top-2 rounded bg-slate-900/80 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                {item.format}
              </span>
            </div>
            <div className="p-3">
              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
                <span>
                  {item.width} × {item.height}
                </span>
                {item.alt.trim() ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                    <Check className="h-3 w-3" /> Alt set
                  </span>
                ) : (
                  <span className="font-semibold text-red-600">Missing alt</span>
                )}
              </div>
              <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                {item.alt || "No alt text yet"}
              </p>
              <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium text-slate-500">
                <UserRound className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                <span className="truncate">Uploaded by {item.uploaderName ?? "Admin / Legacy"}</span>
              </p>
              {item.caption ? (
                <p className="mt-1 line-clamp-1 text-[10px] italic text-slate-400">{item.caption}</p>
              ) : null}
              <div className="mt-2 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="btn btn-secondary px-2 py-1 text-[11px]"
                >
                  <Pencil className="h-3 w-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => remove(item)}
                  disabled={busy}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                  aria-label="Delete image"
                >
                  <Trash className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {!filtered.length ? (
        <p className="card p-10 text-center text-sm text-slate-500">No images match that filter.</p>
      ) : null}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add an image"
        description="Paste an image URL or a local path. Alt text is required for AdSense and accessibility."
      >
        <form onSubmit={addImage} className="space-y-3">
          <div>
            <label htmlFor="media-url" className="mb-1 block text-xs font-semibold text-ink">
              Image URL
            </label>
            <input
              id="media-url"
              value={form.url}
              onChange={(event) => setForm({ ...form, url: event.target.value })}
              className="field"
              placeholder="/images/workspace.webp"
              required
            />
          </div>
          <div>
            <label htmlFor="media-alt" className="mb-1 block text-xs font-semibold text-ink">
              Alt text <span className="text-red-600">*</span>
            </label>
            <input
              id="media-alt"
              value={form.alt}
              onChange={(event) => setForm({ ...form, alt: event.target.value })}
              className="field"
              required
            />
          </div>
          <div>
            <label htmlFor="media-caption" className="mb-1 block text-xs font-semibold text-ink">
              Caption
            </label>
            <input
              id="media-caption"
              value={form.caption}
              onChange={(event) => setForm({ ...form, caption: event.target.value })}
              className="field"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn btn-primary">
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              Add image
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit image"
        description="Keep the alt text descriptive and the caption informative."
      >
        <form onSubmit={saveEdit} className="space-y-3">
          <div>
            <label htmlFor="edit-media-url" className="mb-1 block text-xs font-semibold text-ink">
              Image URL
            </label>
            <input
              id="edit-media-url"
              value={form.url}
              onChange={(event) => setForm({ ...form, url: event.target.value })}
              className="field"
              required
            />
          </div>
          <div>
            <label htmlFor="edit-media-alt" className="mb-1 block text-xs font-semibold text-ink">
              Alt text <span className="text-red-600">*</span>
            </label>
            <input
              id="edit-media-alt"
              value={form.alt}
              onChange={(event) => setForm({ ...form, alt: event.target.value })}
              className="field"
              required
            />
          </div>
          <div>
            <label htmlFor="edit-media-caption" className="mb-1 block text-xs font-semibold text-ink">
              Caption
            </label>
            <input
              id="edit-media-caption"
              value={form.caption}
              onChange={(event) => setForm({ ...form, caption: event.target.value })}
              className="field"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditing(null)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn btn-primary">
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
              Save image
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
