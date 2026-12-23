import type { Catalog, UserListItem } from "./types";

export type PanelNotification = {
  id: string;
  title: string;
  description: string;
  href: string;
  time: string;
  tone: "blue" | "amber" | "emerald" | "red";
  category: string;
};

export function readNotifStorageKey(userId: number): string {
  return `meridian_read_notifs_${userId}`;
}

export function loadReadNotifIds(userId: number): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(readNotifStorageKey(userId));
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export function saveReadNotifIds(userId: number, ids: Set<string>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(readNotifStorageKey(userId), JSON.stringify(Array.from(ids)));
    window.dispatchEvent(new CustomEvent("meridian:notifications-updated"));
  } catch {}
}

export function buildPanelNotifications(
  role: "admin" | "writer",
  catalog: Catalog | null,
  user: UserListItem,
): PanelNotification[] {
  if (!catalog) return [];
  const items: PanelNotification[] = [];
  const seenIds = new Set<string>();

  const EVENT_CATEGORY: Record<string, string> = {
    login: "Login",
    signup: "New User",
    verified: "Verified",
    account: "Account",
    comment: "Comment",
    "new-blog": "New Blog",
    "post-submitted": "Blog Uploaded",
    "post-approved": "Published",
    "post-rejected": "Feedback",
    "post-draft": "Draft",
    message: "Inbox",
  };

  for (const evt of catalog.notifications ?? []) {
    if (seenIds.has(evt.id)) continue;
    seenIds.add(evt.id);
    items.push({
      id: evt.id,
      title: evt.title,
      description: evt.description,
      href: evt.href,
      time: evt.createdAt,
      tone: evt.tone || "blue",
      category: EVENT_CATEGORY[evt.type] ?? "Activity",
    });
  }

  if (role === "admin") {
    for (const post of catalog.posts.filter((p) => p.status === "pending")) {
      items.push({
        id: `pending-post-${post.id}-${post.updatedAt}`,
        title: `Pending review: ${post.title}`,
        description: `Submitted by ${post.author.name} in ${post.category.name}.`,
        href: `/admin/posts`,
        time: post.updatedAt,
        tone: "amber",
        category: "Review",
      });
    }
    for (const msg of catalog.messages.filter((m) => !m.read)) {
      items.push({
        id: `unread-msg-${msg.id}`,
        title: `New message: ${msg.subject}`,
        description: `From ${msg.name} (${msg.email}${msg.phone ? ` · ${msg.phone}` : ""}).`,
        href: `/admin/messages`,
        time: msg.createdAt,
        tone: "blue",
        category: "Inbox",
      });
    }
    for (const writer of catalog.users.filter((u) => u.role === "writer" && u.status !== "active")) {
      items.push({
        id: `inactive-writer-${writer.id}-${writer.status}`,
        title: `Writer account ${writer.status}: ${writer.name}`,
        description: `${writer.email} currently cannot sign in until activated.`,
        href: `/admin/users`,
        time: writer.createdAt,
        tone: "red",
        category: "Account",
      });
    }
    for (const post of catalog.posts.filter((p) => p.status === "published").slice(0, 4)) {
      items.push({
        id: `pub-post-${post.id}`,
        title: `Published: ${post.title}`,
        description: `By ${post.author.name} · ${post.views.toLocaleString()} reads.`,
        href: `/blog/${post.slug}`,
        time: post.publishedAt ?? post.updatedAt,
        tone: "emerald",
        category: "Published",
      });
    }
  } else {
    if (user.emailVerified === false) {
      items.push({
        id: `verify-email-${user.id}`,
        title: "Verify your email address",
        description: "Enter the 6-digit OTP sent to your Gmail to unlock publishing.",
        href: "/writer/verify-email",
        time: user.createdAt,
        tone: "amber",
        category: "Verification",
      });
    }
    const mine = catalog.posts.filter((p) => p.author.id === user.id);
    for (const post of mine.filter((p) => p.status === "rejected")) {
      items.push({
        id: `rejected-${post.id}-${post.updatedAt}`,
        title: `Changes requested: ${post.title}`,
        description: post.feedback || "An editor asked for revisions before publishing.",
        href: `/writer/editor?post=${post.id}`,
        time: post.updatedAt,
        tone: "red",
        category: "Feedback",
      });
    }
    for (const post of mine.filter((p) => p.status === "pending")) {
      items.push({
        id: `in-review-${post.id}-${post.updatedAt}`,
        title: `In editorial review: ${post.title}`,
        description: `Submitted in ${post.category.name}. Editors will review it shortly.`,
        href: `/writer/posts`,
        time: post.updatedAt,
        tone: "blue",
        category: "Review",
      });
    }
    for (const post of mine.filter((p) => p.status === "published").slice(0, 5)) {
      items.push({
        id: `writer-pub-${post.id}`,
        title: `Live now: ${post.title}`,
        description: `Published in ${post.category.name} · ${post.views.toLocaleString()} reads.`,
        href: `/blog/${post.slug}`,
        time: post.publishedAt ?? post.updatedAt,
        tone: "emerald",
        category: "Published",
      });
    }
  }

  return items.sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
}
