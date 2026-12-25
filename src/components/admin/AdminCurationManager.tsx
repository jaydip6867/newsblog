"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  CheckCircle2,
  Infinity as InfinityIcon,
  LayoutTemplate,
  LoaderCircle,
  Save,
  Sparkles,
  X,
} from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatTimeDelta, getSlotState, parseSiteCuration } from "@/lib/curation";
import type { CategoryItem, PostDetail, ScheduledSlot, SiteCuration } from "@/lib/types";

const DURATION_PRESETS = [
  { label: "1h", ms: 60 * 60 * 1000 },
  { label: "6h", ms: 6 * 60 * 60 * 1000 },
  { label: "12h", ms: 12 * 60 * 60 * 1000 },
  { label: "24h", ms: 24 * 60 * 60 * 1000 },
  { label: "3d", ms: 3 * 24 * 60 * 60 * 1000 },
  { label: "7d", ms: 7 * 24 * 60 * 60 * 1000 },
  { label: "30d", ms: 30 * 24 * 60 * 60 * 1000 },
] as const;

function toLocalInputValue(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromLocalInputValue(localStr: string): string | null {
  if (!localStr.trim()) return null;
  const date = new Date(localStr);
  if (!Number.isFinite(date.getTime())) return null;
  return date.toISOString();
}

function formatReadable(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function SlotStatusPill({ slot, nowMs }: { slot: ScheduledSlot; nowMs: number }) {
  const state = getSlotState(slot, nowMs);
  if (state === "active") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
        {slot.timeless || !slot.endAt ? (
          <>
            <InfinityIcon className="h-3 w-3" aria-hidden="true" />
            Active · Timeless
          </>
        ) : (
          <>
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            Active · ends in {formatTimeDelta(slot.endAt, nowMs)}
          </>
        )}
      </span>
    );
  }
  if (state === "scheduled" && slot.startAt) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
        <CalendarClock className="h-3 w-3" aria-hidden="true" />
        Scheduled · starts in {formatTimeDelta(slot.startAt, nowMs)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
      Expired · showing auto fallback
    </span>
  );
}

function SlotEditor({
  label,
  slot,
  publishedPosts,
  preferredPostIds,
  emptyLabel,
  nowMs,
  onChange,
}: {
  label: string;
  slot: ScheduledSlot | null;
  publishedPosts: PostDetail[];
  preferredPostIds?: Set<number>;
  emptyLabel: string;
  nowMs: number;
  onChange: (next: ScheduledSlot | null) => void;
}) {
  const preferred = preferredPostIds
    ? publishedPosts.filter((p) => preferredPostIds.has(p.id))
    : publishedPosts;
  const others = preferredPostIds
    ? publishedPosts.filter((p) => !preferredPostIds.has(p.id))
    : [];

  function handleSelectPost(raw: string) {
    const postId = Number(raw);
    if (!postId || !Number.isFinite(postId)) {
      onChange(null);
      return;
    }
    if (slot) {
      onChange({ ...slot, postId });
    } else {
      onChange({ postId, startAt: null, endAt: null, timeless: true });
    }
  }

  function applyDuration(ms: number) {
    if (!slot) return;
    const baseMs =
      slot.startAt && Number.isFinite(Date.parse(slot.startAt)) && Date.parse(slot.startAt) > Date.now()
        ? Date.parse(slot.startAt)
        : Date.now();
    onChange({
      ...slot,
      timeless: false,
      endAt: new Date(baseMs + ms).toISOString(),
    });
  }

  return (
    <div className="rounded-xl border border-line bg-slate-50/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-ink">{label}</span>
        <div className="flex items-center gap-2">
          {slot ? <SlotStatusPill slot={slot} nowMs={nowMs} /> : null}
          {slot ? (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600"
              aria-label={`Clear ${label}`}
              title="Clear slot (revert to automatic)"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      <select
        value={slot?.postId ?? ""}
        onChange={(event) => handleSelectPost(event.target.value)}
        className="field mt-2 bg-white text-sm"
        aria-label={`Select blog for ${label}`}
      >
        <option value="">{emptyLabel}</option>
        {preferred.length > 0 && preferredPostIds ? (
          <optgroup label="In this category">
            {preferred.map((post) => (
              <option key={post.id} value={post.id}>
                {post.title} ({post.category.name})
              </option>
            ))}
          </optgroup>
        ) : (
          preferred.map((post) => (
            <option key={post.id} value={post.id}>
              {post.title} ({post.category.name})
            </option>
          ))
        )}
        {others.length > 0 ? (
          <optgroup label="Other published posts">
            {others.map((post) => (
              <option key={post.id} value={post.id}>
                {post.title} ({post.category.name})
              </option>
            ))}
          </optgroup>
        ) : null}
      </select>

      {slot ? (
        <div className="mt-3 space-y-2.5 border-t border-line pt-3">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Start time <span className="text-slate-400">(blank = now)</span>
              </label>
              <input
                type="datetime-local"
                value={toLocalInputValue(slot.startAt)}
                onChange={(event) =>
                  onChange({ ...slot, startAt: fromLocalInputValue(event.target.value) })
                }
                className="field bg-white py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                End time <span className="text-slate-400">(auto-reverts after)</span>
              </label>
              <input
                type="datetime-local"
                value={slot.timeless ? "" : toLocalInputValue(slot.endAt)}
                disabled={slot.timeless}
                onChange={(event) => {
                  const iso = fromLocalInputValue(event.target.value);
                  onChange({ ...slot, endAt: iso, timeless: iso ? false : slot.timeless });
                }}
                className="field bg-white py-1.5 text-xs disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 text-[11px] text-slate-500">Duration:</span>
              {DURATION_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyDuration(preset.ms)}
                  className="rounded-md border border-line bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition hover:border-brand hover:text-brand"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={slot.timeless}
                onChange={(event) =>
                  onChange({
                    ...slot,
                    timeless: event.target.checked,
                    endAt: event.target.checked ? null : slot.endAt,
                  })
                }
                className="h-3.5 w-3.5 rounded border-line text-brand focus:ring-brand"
              />
              Timeless (no expiry)
            </label>
          </div>

          {slot.startAt || slot.endAt ? (
            <p className="text-[11px] text-slate-500">
              {slot.startAt ? `Starts ${formatReadable(slot.startAt)}` : "Starts immediately"}
              {" · "}
              {slot.timeless || !slot.endAt
                ? "Runs timelessly until removed"
                : `Ends ${formatReadable(slot.endAt)} (then reverts to category posts)`}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function serializeCurationState(
  hero: ScheduledSlot | null,
  catSlots: Record<string, (ScheduledSlot | null)[]>,
  parentOrder: number[],
): string {
  const categories: Record<string, ScheduledSlot[]> = {};
  for (const key of Object.keys(catSlots).sort()) {
    const list = (catSlots[key] ?? []).filter((s): s is ScheduledSlot => s !== null).slice(0, 3);
    if (list.length) categories[key] = list;
  }
  return JSON.stringify({ hero: hero ?? null, categories, homeCategoryOrder: parentOrder });
}

export function AdminCurationManager({
  settings,
  categories,
  posts,
}: {
  settings: Record<string, string>;
  categories: CategoryItem[];
  posts: PostDetail[];
}) {
  const { refresh } = useCatalog();
  const initial = useMemo(() => parseSiteCuration(settings.site_curation), [settings.site_curation]);
  const [hero, setHero] = useState<ScheduledSlot | null>(initial.hero);
  const [catSlots, setCatSlots] = useState<Record<string, (ScheduledSlot | null)[]>>(() => {
    const map: Record<string, (ScheduledSlot | null)[]> = {};
    for (const cat of categories) {
      const saved = initial.categories[String(cat.id)] ?? [];
      map[String(cat.id)] = [saved[0] ?? null, saved[1] ?? null, saved[2] ?? null];
    }
    return map;
  });

  const parentCategories = useMemo(
    () => categories.filter((c) => !c.parentId),
    [categories],
  );
  const [parentOrder, setParentOrder] = useState<number[]>(() => {
    const existing = initial.homeCategoryOrder.filter((id) =>
      parentCategories.some((c) => c.id === id),
    );
    const missing = parentCategories.map((c) => c.id).filter((id) => !existing.includes(id));
    return [...existing, ...missing];
  });

  const currentSnapshot = useMemo(
    () => serializeCurationState(hero, catSlots, parentOrder),
    [hero, catSlots, parentOrder],
  );
  const [savedSnapshot, setSavedSnapshot] = useState(() => {
    const map: Record<string, (ScheduledSlot | null)[]> = {};
    for (const cat of categories) {
      const saved = initial.categories[String(cat.id)] ?? [];
      map[String(cat.id)] = [saved[0] ?? null, saved[1] ?? null, saved[2] ?? null];
    }
    const existing = initial.homeCategoryOrder.filter((id) =>
      parentCategories.some((c) => c.id === id),
    );
    const missing = parentCategories.map((c) => c.id).filter((id) => !existing.includes(id));
    return serializeCurationState(initial.hero, map, [...existing, ...missing]);
  });
  const isDirty = currentSnapshot !== savedSnapshot;

  const [catFilter, setCatFilter] = useState<"all" | "parents" | "sub">("all");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const publishedPosts = useMemo(
    () => posts.filter((p) => p.status === "published"),
    [posts],
  );

  const orderedParents = useMemo(() => {
    const map = new Map(parentCategories.map((c) => [c.id, c]));
    return parentOrder.map((id) => map.get(id)).filter((c): c is CategoryItem => Boolean(c));
  }, [parentCategories, parentOrder]);

  const visibleCategories = useMemo(() => {
    if (catFilter === "parents") return orderedParents;
    if (catFilter === "sub") return categories.filter((c) => Boolean(c.parentId));
    return [
      ...orderedParents,
      ...categories.filter((c) => Boolean(c.parentId)),
    ];
  }, [catFilter, orderedParents, categories]);

  function preferredIdsForCategory(category: CategoryItem): Set<number> {
    const childIds = categories.filter((c) => c.parentId === category.id).map((c) => c.id);
    const allowed = new Set([category.id, ...childIds]);
    return new Set(publishedPosts.filter((p) => allowed.has(p.category.id)).map((p) => p.id));
  }

  function updateCategorySlot(categoryId: number, slotIndex: number, next: ScheduledSlot | null) {
    const key = String(categoryId);
    setCatSlots((current) => {
      const existing = current[key] ?? [null, null, null];
      const copy = [...existing];
      copy[slotIndex] = next;
      return { ...current, [key]: copy };
    });
  }

  function moveParent(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= parentOrder.length) return;
    setParentOrder((current) => {
      const copy = [...current];
      const tmp = copy[index];
      copy[index] = copy[target];
      copy[target] = tmp;
      return copy;
    });
  }

  const summary = useMemo(() => {
    const allSlots: ScheduledSlot[] = [];
    if (hero) allSlots.push(hero);
    for (const arr of Object.values(catSlots)) {
      for (const s of arr) if (s) allSlots.push(s);
    }
    return {
      active: allSlots.filter((s) => getSlotState(s, nowMs) === "active").length,
      scheduled: allSlots.filter((s) => getSlotState(s, nowMs) === "scheduled").length,
      expired: allSlots.filter((s) => getSlotState(s, nowMs) === "expired").length,
      timeless: allSlots.filter((s) => s.timeless).length,
    };
  }, [hero, catSlots, nowMs]);

  async function saveCuration() {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const cleanCategories: Record<string, ScheduledSlot[]> = {};
      for (const [key, slots] of Object.entries(catSlots)) {
        const list = slots.filter((s): s is ScheduledSlot => s !== null).slice(0, 3);
        if (list.length) cleanCategories[key] = list;
      }
      const payload: SiteCuration = {
        hero,
        categories: cleanCategories,
        homeCategoryOrder: parentOrder,
        updatedAt: new Date().toISOString(),
      };
      const response = await apiFetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            site_curation: JSON.stringify(payload),
          },
        }),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not save homepage & category layout.");
        return;
      }
      setSavedSnapshot(currentSnapshot);
      await refresh();
      setMessage("Homepage & category schedule saved! Changes are live right now.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow flex items-center gap-1.5">
            <LayoutTemplate className="h-3.5 w-3.5" aria-hidden="true" />
            Editorial placement
          </p>
          <h1 className="mt-1 font-serif text-2xl text-ink">Homepage &amp; featured control</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Choose which blog appears in the hero section, set category display order, and pin up to 3 top blogs
            per category with scheduled start/end times or a timeless option. Expired slots automatically fall back
            to normal published blogs in each category.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {isDirty ? (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
              Unsaved changes
            </span>
          ) : null}
          <button
            type="button"
            onClick={saveCuration}
            disabled={busy || !isDirty}
            className="btn btn-primary shrink-0 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save schedule
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="card p-4">
          <p className="text-xs font-medium text-slate-500">Active pins</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{summary.active}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium text-slate-500">Scheduled (upcoming)</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">{summary.scheduled}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium text-slate-500">Timeless pins</p>
          <p className="mt-1 text-2xl font-bold text-brand">{summary.timeless}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium text-slate-500">Expired (auto fallback)</p>
          <p className="mt-1 text-2xl font-bold text-slate-600">{summary.expired}</p>
        </div>
      </div>

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
          {message}
        </p>
      ) : null}

      {/* 1. Hero Section Lead Story */}
      <section className="card space-y-4 p-5">
        <div>
          <h2 className="flex items-center gap-2 font-serif text-lg text-ink">
            <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
            Hero section lead blog
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Controls the main featured blog card at the top of the home page. Leave empty or let it expire to
            automatically show the latest featured story.
          </p>
        </div>
        <SlotEditor
          label="Hero Lead Story"
          slot={hero}
          publishedPosts={publishedPosts}
          emptyLabel="Automatic (latest featured published blog)"
          nowMs={nowMs}
          onChange={setHero}
        />
      </section>

      {/* 2. Home Page Category Section Order */}
      <section className="card space-y-3 p-5">
        <div>
          <h2 className="font-serif text-lg text-ink">Homepage category order</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Choose which category sections users see first as they scroll the home page.
          </p>
        </div>
        <div className="divide-y divide-line rounded-xl border border-line bg-white">
          {orderedParents.map((parent, idx) => (
            <div key={parent.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                  {idx + 1}
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">{parent.name}</p>
                  <p className="text-[11px] text-slate-400">/{parent.slug}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveParent(idx, -1)}
                  disabled={idx === 0}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                  aria-label={`Move ${parent.name} up`}
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => moveParent(idx, 1)}
                  disabled={idx === orderedParents.length - 1}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                  aria-label={`Move ${parent.name} down`}
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Top 3 Blogs Per Category */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg text-ink">First 3 blogs per category</h2>
            <p className="text-xs text-slate-500">
              Applies to both category sections on the Home page and each category&apos;s own page.
            </p>
          </div>
          <div className="flex gap-1 rounded-lg border border-line bg-white p-1">
            {(
              [
                { key: "all", label: "All categories" },
                { key: "parents", label: "Main categories" },
                { key: "sub", label: "Sub-categories" },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setCatFilter(item.key)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-semibold transition",
                  catFilter === item.key ? "bg-ink text-white" : "text-muted hover:bg-slate-50 hover:text-ink",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {visibleCategories.map((category) => {
            const parent = category.parentId
              ? categories.find((c) => c.id === category.parentId) ?? null
              : null;
            const preferredIds = preferredIdsForCategory(category);
            const slots = catSlots[String(category.id)] ?? [null, null, null];
            return (
              <div key={category.id} className="card space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-serif text-base font-semibold text-ink">{category.name}</h3>
                      {parent ? (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                          Sub-category of {parent.name}
                        </span>
                      ) : (
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-brand">
                          Main category
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      /category/{category.slug} · {preferredIds.size} published blog{preferredIds.size === 1 ? "" : "s"} in category
                    </p>
                  </div>
                </div>

                <div className="grid gap-3">
                  {[0, 1, 2].map((slotIdx) => (
                    <SlotEditor
                      key={slotIdx}
                      label={`Position #${slotIdx + 1}`}
                      slot={slots[slotIdx] ?? null}
                      publishedPosts={publishedPosts}
                      preferredPostIds={preferredIds}
                      emptyLabel={`Automatic (next latest blog in ${category.name})`}
                      nowMs={nowMs}
                      onChange={(next) => updateCategorySlot(category.id, slotIdx, next)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="flex items-center justify-end gap-3 border-t border-line pt-4">
        {isDirty ? (
          <span className="text-xs font-medium text-amber-700">You have unsaved changes</span>
        ) : (
          <span className="text-xs text-slate-400">All changes saved</span>
        )}
        <button
          type="button"
          onClick={saveCuration}
          disabled={busy || !isDirty}
          className="btn btn-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save schedule
        </button>
      </div>
    </div>
  );
}
