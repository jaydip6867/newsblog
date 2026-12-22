import type { PostDetail, ScheduledSlot, SiteCuration } from "./types";

const EMPTY_CURATION: SiteCuration = {
  hero: null,
  categories: {},
  homeCategoryOrder: [],
};

function normalizeSlot(raw: unknown): ScheduledSlot | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const postId = Number(obj.postId);
  if (!Number.isFinite(postId) || postId <= 0) return null;
  const timeless = Boolean(obj.timeless);
  const startRaw = typeof obj.startAt === "string" && obj.startAt.trim() ? obj.startAt.trim() : null;
  const endRaw = !timeless && typeof obj.endAt === "string" && obj.endAt.trim() ? obj.endAt.trim() : null;
  const startAt = startRaw && Number.isFinite(Date.parse(startRaw)) ? new Date(startRaw).toISOString() : null;
  const endAt = endRaw && Number.isFinite(Date.parse(endRaw)) ? new Date(endRaw).toISOString() : null;
  return { postId, startAt, endAt, timeless };
}

export function parseSiteCuration(raw?: string | null): SiteCuration {
  if (!raw || typeof raw !== "string") return { ...EMPTY_CURATION, categories: {}, homeCategoryOrder: [] };
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const hero = normalizeSlot(parsed.hero);
    const categories: Record<string, ScheduledSlot[]> = {};
    if (parsed.categories && typeof parsed.categories === "object") {
      for (const [catKey, slotsRaw] of Object.entries(parsed.categories as Record<string, unknown>)) {
        if (!Array.isArray(slotsRaw)) continue;
        const clean = slotsRaw.map(normalizeSlot).filter((s): s is ScheduledSlot => s !== null).slice(0, 3);
        if (clean.length) categories[catKey] = clean;
      }
    }
    const homeCategoryOrder = Array.isArray(parsed.homeCategoryOrder)
      ? parsed.homeCategoryOrder.map(Number).filter((id) => Number.isFinite(id) && id > 0)
      : [];
    return {
      hero,
      categories,
      homeCategoryOrder,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : undefined,
    };
  } catch {
    return { ...EMPTY_CURATION, categories: {}, homeCategoryOrder: [] };
  }
}

export type SlotState = "scheduled" | "active" | "expired";

export function getSlotState(slot: ScheduledSlot | null | undefined, nowMs = Date.now()): SlotState {
  if (!slot || !slot.postId) return "expired";
  if (slot.startAt) {
    const startMs = Date.parse(slot.startAt);
    if (Number.isFinite(startMs) && nowMs < startMs) return "scheduled";
  }
  if (!slot.timeless && slot.endAt) {
    const endMs = Date.parse(slot.endAt);
    if (Number.isFinite(endMs) && nowMs >= endMs) return "expired";
  }
  return "active";
}

export function isSlotActive(slot: ScheduledSlot | null | undefined, nowMs = Date.now()): boolean {
  return getSlotState(slot, nowMs) === "active";
}

export function resolveHeroPost(
  publishedPosts: PostDetail[],
  curation: SiteCuration,
  nowMs = Date.now(),
): PostDetail | undefined {
  if (isSlotActive(curation.hero, nowMs) && curation.hero) {
    const match = publishedPosts.find((p) => p.id === curation.hero!.postId);
    if (match) return match;
  }
  const featured = publishedPosts.find((p) => p.featured);
  return featured ?? publishedPosts[0];
}

export function orderParentCategories<T extends { id: number }>(
  parents: T[],
  curation: SiteCuration,
): T[] {
  if (!curation.homeCategoryOrder.length) return parents;
  const rank = new Map<number, number>();
  curation.homeCategoryOrder.forEach((id, idx) => rank.set(id, idx));
  return parents.slice().sort((a, b) => {
    const ra = rank.has(a.id) ? rank.get(a.id)! : Number.MAX_SAFE_INTEGER;
    const rb = rank.has(b.id) ? rank.get(b.id)! : Number.MAX_SAFE_INTEGER;
    return ra - rb;
  });
}

export function resolveCategoryPosts(
  categoryId: number,
  allowedCategoryIds: Set<number>,
  allPublishedPosts: PostDetail[],
  curation: SiteCuration,
  nowMs = Date.now(),
): PostDetail[] {
  const defaultPosts = allPublishedPosts.filter((post) => allowedCategoryIds.has(post.category.id));
  const rawSlots = curation.categories[String(categoryId)] ?? [];
  const pinnedPosts: PostDetail[] = [];
  const seen = new Set<number>();

  for (const slot of rawSlots) {
    if (!isSlotActive(slot, nowMs)) continue;
    if (seen.has(slot.postId)) continue;
    const found = allPublishedPosts.find((p) => p.id === slot.postId);
    if (!found) continue;
    pinnedPosts.push(found);
    seen.add(found.id);
    if (pinnedPosts.length >= 3) break;
  }

  const remaining = defaultPosts.filter((p) => !seen.has(p.id));
  return [...pinnedPosts, ...remaining];
}

export function formatTimeDelta(targetIso: string, nowMs = Date.now()): string {
  const diffMs = Date.parse(targetIso) - nowMs;
  if (!Number.isFinite(diffMs)) return "";
  const absSec = Math.round(Math.abs(diffMs) / 1000);
  if (absSec < 60) return `${absSec}s`;
  const min = Math.round(absSec / 60);
  if (min < 60) return `${min}m`;
  const hours = Math.floor(min / 60);
  const remMin = min % 60;
  if (hours < 24) return remMin ? `${hours}h ${remMin}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours ? `${days}d ${remHours}h` : `${days}d`;
}
