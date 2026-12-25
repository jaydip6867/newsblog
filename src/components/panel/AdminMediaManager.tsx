"use client";

import { useRef, useState } from "react";
import {
  Check,
  ImageOff,
  ImagePlus,
  LoaderCircle,
  Pencil,
  Power,
  Search,
  Trash,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { MediaItem } from "@/lib/types";
import { Modal } from "./Modal";

type Filter = "all" | "active" | "inactive" | "missing-alt" | "with-alt";

export function AdminMediaManager({ media }: { media: MediaItem[] }) {
  const { refresh } = useCatalog();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<MediaItem | null>(null);
  const [uploadDataUrl, setUploadDataUrl] = useState("");
  const [uploadFileName, setUploadFileName] = useState("");
  const [uploadFileSize, setUploadFileSize] = useState("");
  const [form, setForm] = useState<{
    alt: string;
    caption: string;
    status: "active" | "inactive";
  }>({ alt: "", caption: "", status: "active" });
  const [busy, setBusy] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [brokenIds, setBrokenIds] = useState<Set<number>>(() => new Set());
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isActive = (item: MediaItem) => item.status !== "inactive";
  const activeCount = media.filter(isActive).length;
  const inactiveCount = media.length - activeCount;
  const missingAltCount = media.filter((item) => !item.alt.trim()).length;

  const filtered = media.filter((item) => {
    const matchesQuery =
      !query.trim() ||
      `${item.alt} ${item.url} ${item.caption ?? ""} ${item.uploaderName ?? ""}`
        .toLowerCase()
        .includes(query.toLowerCase());
    const matchesFilter =
      filter === "all" ||
      (filter === "active"
        ? isActive(item)
        : filter === "inactive"
          ? !isActive(item)
          : filter === "missing-alt"
            ? !item.alt.trim()
            : Boolean(item.alt.trim()));
    return matchesQuery && matchesFilter;
  });

  function resetAddForm() {
    setUploadDataUrl("");
    setUploadFileName("");
    setUploadFileSize("");
    setForm({ alt: "", caption: "", status: "active" });
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPG, WebP, GIF).");
      event.target.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Image file must be under 10 MB.");
      event.target.value = "";
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setUploadDataUrl(reader.result);
        setUploadFileName(file.name);
        setUploadFileSize(
          file.size >= 1024 * 1024
            ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
            : `${Math.max(1, Math.round(file.size / 1024))} KB`,
        );
      }
    };
    reader.onerror = () => setError("Could not read the selected image file.");
    reader.readAsDataURL(file);
  }

  async function addImage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!uploadDataUrl) {
      setError("Please upload an image file.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await apiFetch("/api/admin/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dataUrl: uploadDataUrl,
          alt: form.alt.trim(),
          caption: form.caption.trim(),
          status: form.status,
        }),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not upload the image.");
        return;
      }
      setMessage("Image uploaded to the library as WebP.");
      setAddOpen(false);
      resetAddForm();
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
        body: JSON.stringify({
          alt: form.alt.trim(),
          caption: form.caption.trim(),
          status: form.status,
        }),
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

  async function toggleStatus(item: MediaItem) {
    const nextStatus = isActive(item) ? "inactive" : "active";
    setTogglingId(item.id);
    setError("");
    try {
      const response = await apiFetch(`/api/admin/media?id=${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not update image status.");
        return;
      }
      setMessage(data.message ?? `Image set to ${nextStatus}.`);
      await refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setTogglingId(null);
    }
  }

  async function remove(item: MediaItem) {
    if (!window.confirm("Delete this image from the media library?")) return;
    setDeletingId(item.id);
    setError("");
    try {
      const response = await apiFetch(`/api/admin/media?id=${item.id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Could not delete the image.");
        return;
      }
      setMessage("Image deleted.");
      await refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setDeletingId(null);
    }
  }

  function openEdit(item: MediaItem) {
    setEditing(item);
    setForm({
      alt: item.alt,
      caption: item.caption ?? "",
      status: isActive(item) ? "active" : "inactive",
    });
    setError("");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Media library</h1>
          <p className="text-sm text-slate-500">
            {media.length} assets · {activeCount} active · {inactiveCount} inactive ·{" "}
            {missingAltCount} missing alt text
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetAddForm();
            setAddOpen(true);
          }}
          className="btn btn-primary cursor-pointer"
        >
          <ImagePlus className="h-4 w-4" />
          Add image
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by alt text, caption, or uploader"
            className="field pl-9"
            aria-label="Search media"
          />
        </div>
        {(["all", "active", "inactive", "missing-alt", "with-alt"] as Filter[]).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={cn(
              "cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold",
              filter === value
                ? "border-ink bg-ink text-white"
                : "border-line bg-white text-muted hover:border-slate-400",
            )}
          >
            {value === "all"
              ? "All"
              : value === "active"
                ? "Active"
                : value === "inactive"
                  ? "Inactive"
                  : value === "missing-alt"
                    ? "Missing alt"
                    : "Alt set"}
          </button>
        ))}
      </div>

      {error ? (
        <p
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {message ? (
        <p
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700"
          role="status"
        >
          {message}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((item) => {
          const active = isActive(item);
          return (
            <article
              key={item.id}
              className={cn("card overflow-hidden transition", !active && "opacity-75")}
            >
              <div className="relative">
                {brokenIds.has(item.id) ? (
                  <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1.5 bg-slate-100 px-3 text-center text-slate-500">
                    <ImageOff className="h-6 w-6 text-slate-400" aria-hidden="true" />
                    <span className="text-[11px] font-semibold text-slate-600">Image file missing</span>
                    <span className="text-[10px] leading-tight text-slate-400">
                      Re-upload or delete this item
                    </span>
                  </div>
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={item.url}
                    alt={item.alt}
                    width={item.width}
                    height={item.height}
                    loading="lazy"
                    onError={() =>
                      setBrokenIds((prev) => {
                        if (prev.has(item.id)) return prev;
                        const next = new Set(prev);
                        next.add(item.id);
                        return next;
                      })
                    }
                    className={cn("aspect-[4/3] w-full object-cover", !active && "grayscale-[40%]")}
                  />
                )}
                <span className="absolute left-2 top-2 rounded bg-slate-900/80 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                  {item.format}
                </span>
                <span
                  className={cn(
                    "absolute right-2 top-2 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide",
                    active
                      ? "bg-emerald-600 text-white"
                      : "bg-amber-600 text-white",
                  )}
                >
                  {active ? "Active" : "Inactive"}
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
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="btn btn-secondary cursor-pointer px-2 py-1 text-[11px]"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleStatus(item)}
                    disabled={togglingId === item.id}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
                      active
                        ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                        : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
                    )}
                    title={active ? "Mark image inactive" : "Mark image active"}
                  >
                    {togglingId === item.id ? (
                      <LoaderCircle className="h-3 w-3 animate-spin" />
                    ) : (
                      <Power className="h-3 w-3" />
                    )}
                    {active ? "Deactivate" : "Activate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(item)}
                    disabled={deletingId === item.id}
                    className="ml-auto inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label="Delete image"
                  >
                    {deletingId === item.id ? (
                      <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {!filtered.length ? (
        <p className="card p-10 text-center text-sm text-slate-500">No images match that filter.</p>
      ) : null}

      <Modal
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          resetAddForm();
        }}
        title="Add an image"
        description="Upload an image from your device. It will be optimized and stored as WebP."
      >
        <form onSubmit={addImage} className="space-y-3">
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-ink">
              Upload image <span className="text-red-600">*</span>
            </span>
            {uploadDataUrl ? (
              <div className="overflow-hidden rounded-xl border border-line bg-slate-50">
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={uploadDataUrl}
                    alt="Upload preview"
                    className="h-44 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setUploadDataUrl("");
                      setUploadFileName("");
                      setUploadFileSize("");
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    aria-label="Remove selected image"
                    className="absolute right-2 top-2 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-slate-900"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2 text-[11px] text-slate-600">
                  <span className="truncate font-medium">{uploadFileName}</span>
                  <span className="shrink-0 text-slate-400">{uploadFileSize}</span>
                </div>
              </div>
            ) : (
              <label
                htmlFor="media-file-upload"
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-slate-50 px-4 py-7 text-center transition hover:border-brand hover:bg-brand-soft/30"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand shadow-sm">
                  <Upload className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="mt-2 text-xs font-semibold text-ink">Click to choose an image</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  PNG, JPG, WebP or GIF · max 10 MB
                </p>
              </label>
            )}
            <input
              ref={fileInputRef}
              id="media-file-upload"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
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
              placeholder="Describe what is in the image"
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
              placeholder="Optional caption"
            />
          </div>
          <div>
            <label htmlFor="media-status" className="mb-1 block text-xs font-semibold text-ink">
              Status
            </label>
            <select
              id="media-status"
              value={form.status}
              onChange={(event) =>
                setForm({ ...form, status: event.target.value as "active" | "inactive" })
              }
              className="field"
            >
              <option value="active">Active (available in editor picker)</option>
              <option value="inactive">Inactive (hidden from editor picker)</option>
            </select>
          </div>
          {error ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setAddOpen(false);
                resetAddForm();
              }}
              className="btn btn-secondary cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !uploadDataUrl}
              className="btn btn-primary cursor-pointer disabled:opacity-60"
            >
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              Upload image
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit image"
        description="Update alt text, caption, or active status."
      >
        <form onSubmit={saveEdit} className="space-y-3">
          {editing ? (
            <div className="overflow-hidden rounded-xl border border-line bg-slate-50">
              {brokenIds.has(editing.id) ? (
                <div className="flex h-40 w-full flex-col items-center justify-center gap-1 bg-slate-100 text-slate-500">
                  <ImageOff className="h-6 w-6 text-slate-400" aria-hidden="true" />
                  <span className="text-xs font-medium">Image file missing</span>
                </div>
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={editing.url}
                  alt={editing.alt || "Preview"}
                  onError={() =>
                    setBrokenIds((prev) => {
                      if (prev.has(editing.id)) return prev;
                      const next = new Set(prev);
                      next.add(editing.id);
                      return next;
                    })
                  }
                  className="h-40 w-full object-cover"
                />
              )}
            </div>
          ) : null}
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
          <div>
            <label htmlFor="edit-media-status" className="mb-1 block text-xs font-semibold text-ink">
              Status
            </label>
            <select
              id="edit-media-status"
              value={form.status}
              onChange={(event) =>
                setForm({ ...form, status: event.target.value as "active" | "inactive" })
              }
              className="field"
            >
              <option value="active">Active (available in editor picker)</option>
              <option value="inactive">Inactive (hidden from editor picker)</option>
            </select>
          </div>
          {error ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="btn btn-secondary cursor-pointer"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn btn-primary cursor-pointer disabled:opacity-60">
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
              Save image
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
