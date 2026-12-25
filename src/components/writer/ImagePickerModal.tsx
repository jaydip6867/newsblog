"use client";

import { useEffect, useState } from "react";
import { ImageOff, LoaderCircle, Search } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { MediaItem } from "@/lib/types";
import { Modal } from "@/components/panel/Modal";

export type PickedImage = { src: string; alt: string; caption: string };

export function ImagePickerModal({
  open,
  onClose,
  images,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  images: MediaItem[];
  onSelect: (image: PickedImage) => void;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const [alt, setAlt] = useState("");
  const [caption, setCaption] = useState("");
  const [urlMode, setUrlMode] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [brokenIds, setBrokenIds] = useState<Set<number>>(() => new Set());

  useEffect(() => {
    if (!open) {
      setSelected(null);
      setAlt("");
      setCaption("");
      setUrl("");
      setUrlMode(false);
      setError("");
      setQuery("");
    }
  }, [open]);

  const filtered = images.filter(
    (image) =>
      image.status !== "inactive" &&
      (image.alt.toLowerCase().includes(query.toLowerCase()) ||
        image.url.toLowerCase().includes(query.toLowerCase())),
  );

  function choose(image: MediaItem) {
    setSelected(image);
    setUrlMode(false);
    setAlt(image.alt);
    setCaption(image.caption ?? "");
    setError("");
  }

  async function insert() {
    const src = urlMode ? url.trim() : selected?.url;
    if (!src) {
      setError("Choose an image or paste an image URL.");
      return;
    }
    if (alt.trim().length < 3) {
      setError("Alt text is required — describe the image for readers who cannot see it.");
      return;
    }
    if (caption.trim().length < 3) {
      setError("A caption is required. Add the context that belongs with the image.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (urlMode) {
        await apiFetch("/api/admin/media", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: src, alt: alt.trim(), caption: caption.trim(), format: "webp" }),
        });
      }
      onSelect({ src, alt: alt.trim(), caption: caption.trim() });
      onClose();
    } catch {
      setError("Could not insert the image. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Insert image"
      description="Alt text and a caption are required for every image."
      wide
    >
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search the media library"
            className="field pl-9"
            aria-label="Search media library"
          />
        </div>
        <button
          type="button"
          onClick={() => setUrlMode((value) => !value)}
          className="btn btn-secondary shrink-0 text-xs"
        >
          {urlMode ? "Pick from library" : "Use a URL"}
        </button>
      </div>

      {urlMode ? (
        <div className="mt-4 rounded-lg border border-line bg-slate-50 p-4">
          <label htmlFor="image-url" className="mb-1.5 block text-xs font-semibold text-ink">
            Image URL
          </label>
          <input
            id="image-url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://example.com/image.webp"
            className="field"
          />
          <p className="mt-2 text-[11px] text-slate-500">
            Uploaded images are stored as WebP in the media library.
          </p>
        </div>
      ) : (
        <div className="thin-scroll mt-4 grid max-h-56 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
          {filtered.map((image) => (
            <button
              key={image.id}
              type="button"
              onClick={() => choose(image)}
              className={
                selected?.id === image.id
                  ? "overflow-hidden rounded-lg border-2 border-brand"
                  : "overflow-hidden rounded-lg border border-line hover:border-slate-400"
              }
            >
              {brokenIds.has(image.id) ? (
                <div className="flex h-24 w-full flex-col items-center justify-center gap-1 bg-slate-100 text-[10px] text-slate-400">
                  <ImageOff className="h-4 w-4" aria-hidden="true" />
                  <span>Missing</span>
                </div>
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={image.url}
                  alt=""
                  onError={() =>
                    setBrokenIds((prev) => {
                      if (prev.has(image.id)) return prev;
                      const next = new Set(prev);
                      next.add(image.id);
                      return next;
                    })
                  }
                  className="h-24 w-full object-cover"
                  loading="lazy"
                />
              )}
            </button>
          ))}
          {!filtered.length ? (
            <p className="col-span-full py-6 text-center text-xs text-slate-500">
              No images match that search.
            </p>
          ) : null}
        </div>
      )}

      <div className="mt-4 space-y-3">
        <div>
          <label htmlFor="image-alt" className="mb-1 block text-xs font-semibold text-ink">
            Alt text <span className="text-red-600">*</span>
          </label>
          <input
            id="image-alt"
            value={alt}
            onChange={(event) => setAlt(event.target.value)}
            className="field"
            placeholder="Describe what is in the image"
          />
        </div>
        <div>
          <label htmlFor="image-caption" className="mb-1 block text-xs font-semibold text-ink">
            Caption <span className="text-red-600">*</span>
          </label>
          <input
            id="image-caption"
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            className="field"
            placeholder="Rendered in a figcaption below the image"
          />
        </div>
      </div>

      {error ? <p className="mt-3 text-xs text-red-600" role="alert">{error}</p> : null}

      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="btn btn-secondary">
          Cancel
        </button>
        <button type="button" onClick={insert} disabled={busy} className="btn btn-primary">
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
          Insert image
        </button>
      </div>
    </Modal>
  );
}
