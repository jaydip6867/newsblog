import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Bell, CheckCheck, CircleDot } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/content";
import {
  buildPanelNotifications,
  loadReadNotifIds,
  saveReadNotifIds,
} from "@/lib/notifications";
import { Link } from "@/lib/next-compat";
import type { UserListItem } from "@/lib/types";

const TONE_CLASS: Record<"blue" | "amber" | "emerald" | "red", string> = {
  blue: "bg-blue-50 text-brand border-blue-200",
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  red: "bg-red-50 text-red-700 border-red-200",
};

function formatNotifDateTime(iso: string): string {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function NotificationsView({
  role,
  user,
}: {
  role: "admin" | "writer";
  user: UserListItem;
}) {
  const { catalog, refresh } = useCatalog();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadNotifIds(user.id));

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    setReadIds(loadReadNotifIds(user.id));
  }, [user.id]);

  const items = useMemo(
    () => buildPanelNotifications(role, catalog, user),
    [role, catalog, user],
  );
  const unreadCount = items.filter((item) => !readIds.has(item.id)).length;
  const visible = filter === "unread" ? items.filter((item) => !readIds.has(item.id)) : items;

  function markRead(id: string) {
    setReadIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      saveReadNotifIds(user.id, next);
      return next;
    });
  }

  function markAllRead() {
    const next = new Set(readIds);
    items.forEach((item) => next.add(item.id));
    setReadIds(next);
    saveReadNotifIds(user.id, next);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Notifications</h1>
          <p className="text-sm text-slate-500">
            {unreadCount} unread of {items.length} notification{items.length === 1 ? "" : "s"}.
          </p>
        </div>
        <button
          type="button"
          onClick={markAllRead}
          disabled={unreadCount === 0}
          className="btn btn-secondary cursor-pointer text-xs disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Mark all as read
        </button>
      </div>

      <div className="flex gap-1 rounded-lg border border-line bg-white p-1 w-fit">
        {(["all", "unread"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={cn(
              "cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition",
              filter === tab ? "bg-ink text-white" : "text-muted hover:bg-slate-50 hover:text-ink",
            )}
          >
            {tab}
            {tab === "unread" ? (
              <span
                className={cn(
                  "ml-1.5 rounded-full px-1.5 py-0.5 text-[10px]",
                  filter === tab ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600",
                )}
              >
                {unreadCount}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      <div className="card divide-y divide-line overflow-hidden">
        {visible.length ? (
          visible.map((item) => {
            const isRead = readIds.has(item.id);
            return (
              <div
                key={item.id}
                className={cn(
                  "flex flex-col gap-3 p-4 transition sm:flex-row sm:items-start sm:justify-between sm:gap-4",
                  isRead ? "bg-white" : "bg-brand-soft/40",
                )}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {!isRead ? (
                      <CircleDot className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                    ) : null}
                    <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-semibold", TONE_CLASS[item.tone])}>
                      {item.category}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {formatNotifDateTime(item.time)}
                    </span>
                  </div>
                  <p className={cn("text-sm text-ink", isRead ? "font-medium" : "font-semibold")}>
                    {item.title}
                  </p>
                  <p className="text-xs leading-relaxed text-muted">{item.description}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {!isRead ? (
                    <button
                      type="button"
                      onClick={() => markRead(item.id)}
                      className="btn btn-ghost cursor-pointer px-2.5 py-1.5 text-xs"
                    >
                      Mark read
                    </button>
                  ) : null}
                  <Link
                    href={item.href}
                    onClick={() => markRead(item.id)}
                    className="btn btn-secondary cursor-pointer px-2.5 py-1.5 text-xs"
                  >
                    Open
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
            <Bell className="h-8 w-8 text-slate-300" aria-hidden="true" />
            <p className="text-sm font-semibold text-ink">
              {filter === "unread" ? "You're all caught up!" : "No notifications yet"}
            </p>
            <p className="max-w-xs text-xs text-slate-500">
              {role === "admin"
                ? "Pending article reviews, new contact messages, and publishing updates appear here."
                : "Editorial feedback, review status updates, and published article alerts appear here."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
