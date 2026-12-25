"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Download,
  LoaderCircle,
  Mail,
  Power,
  RefreshCw,
  Search,
  Send,
  Trash,
  UserMinus,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/cn";
import { KpiCard } from "@/components/panel/KpiCard";

type SubscriberItem = {
  id: number;
  email: string;
  status: "active" | "unsubscribed";
  createdAt: string;
  unsubscribedAt: string | null;
};

type SubscriberStats = {
  total: number;
  active: number;
  unsubscribed: number;
  thisWeek: number;
  today: number;
};

type LastSentMeta = {
  sentAt: string;
  subject: string;
  sent: number;
  failed: number;
  total: number;
} | null;

function formatDateTime(iso: string) {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return iso;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function AdminSubscribersManager() {
  const [items, setItems] = useState<SubscriberItem[]>([]);
  const [stats, setStats] = useState<SubscriberStats>({
    total: 0,
    active: 0,
    unsubscribed: 0,
    thisWeek: 0,
    today: 0,
  });
  const [autoEnabled, setAutoEnabled] = useState(false);
  const [lastSentMeta, setLastSentMeta] = useState<LastSentMeta>(null);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "unsubscribed">("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [autoBusy, setAutoBusy] = useState(false);

  const [subject, setSubject] = useState(
    `The Sunday note — ${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`,
  );
  const [intro, setIntro] = useState(
    "Happy Sunday! Here are our top stories from the week at Meridian Press.",
  );
  const [includeLatest, setIncludeLatest] = useState(true);
  const [sending, setSending] = useState(false);

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const fetchSubscribers = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (opts?.silent) setRefreshing(true);
      else setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ status: statusFilter });
        if (query.trim()) params.set("q", query.trim());
        const res = await apiFetch(`/api/admin/subscribers?${params.toString()}`, {
          cache: "no-store",
        });
        const data = (await res.json()) as {
          items?: SubscriberItem[];
          stats?: SubscriberStats;
          autoEnabled?: boolean;
          lastSentMeta?: LastSentMeta;
          error?: string;
        };
        if (!res.ok) {
          setError(data.error ?? "Could not load subscribers.");
          return;
        }
        setItems(data.items ?? []);
        if (data.stats) setStats(data.stats);
        setAutoEnabled(Boolean(data.autoEnabled));
        setLastSentMeta(data.lastSentMeta ?? null);
      } catch {
        setError("Network error while loading subscribers.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [query, statusFilter],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchSubscribers();
    }, query ? 220 : 0);
    return () => window.clearTimeout(timer);
  }, [fetchSubscribers, query]);

  async function toggleAuto() {
    setAutoBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await apiFetch("/api/admin/subscribers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle-auto", enabled: !autoEnabled }),
      });
      const data = (await res.json()) as { autoEnabled?: boolean; message?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not update auto-send setting.");
        return;
      }
      setAutoEnabled(Boolean(data.autoEnabled));
      setNotice(data.message ?? "Scheduler updated.");
    } catch {
      setError("Network error.");
    } finally {
      setAutoBusy(false);
    }
  }

  async function sendSundayNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (stats.active === 0) {
      setError("There are no active subscribers to email yet.");
      return;
    }
    if (
      !window.confirm(
        `Send “${subject.trim()}” to ${stats.active} active subscriber${stats.active === 1 ? "" : "s"}?`,
      )
    ) {
      return;
    }
    setSending(true);
    setError("");
    setNotice("");
    try {
      const res = await apiFetch("/api/admin/subscribers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send-now",
          subject: subject.trim(),
          intro: intro.trim(),
          includeLatest,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to send Sunday note.");
        return;
      }
      setNotice(data.message ?? "Sunday note sent!");
      await fetchSubscribers({ silent: true });
    } catch {
      setError("Network error while sending Sunday note.");
    } finally {
      setSending(false);
    }
  }

  async function toggleStatus(item: SubscriberItem) {
    const nextStatus = item.status === "active" ? "unsubscribed" : "active";
    setTogglingId(item.id);
    setError("");
    setNotice("");
    try {
      const res = await apiFetch(`/api/admin/subscribers?id=${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not update subscriber.");
        return;
      }
      setNotice(data.message ?? "Subscriber updated.");
      await fetchSubscribers({ silent: true });
    } catch {
      setError("Network error.");
    } finally {
      setTogglingId(null);
    }
  }

  async function remove(item: SubscriberItem) {
    if (!window.confirm(`Remove ${item.email} permanently from subscribers?`)) return;
    setDeletingId(item.id);
    setError("");
    setNotice("");
    try {
      const res = await apiFetch(`/api/admin/subscribers?id=${item.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Could not delete subscriber.");
        return;
      }
      setNotice(`Removed ${item.email}.`);
      await fetchSubscribers({ silent: true });
    } catch {
      setError("Network error.");
    } finally {
      setDeletingId(null);
    }
  }

  function exportCsv() {
    if (!items.length) return;
    const esc = (v: string | number | null | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = ["ID", "Email", "Status", "Subscribed At", "Unsubscribed At"];
    const rows = items.map((s) => [
      esc(s.id),
      esc(s.email),
      esc(s.status),
      esc(formatDateTime(s.createdAt)),
      esc(s.unsubscribedAt ? formatDateTime(s.unsubscribedAt) : ""),
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "meridian-sunday-note-subscribers.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">The Sunday note</p>
          <h1 className="mt-1 font-serif text-2xl text-ink">Newsletter subscribers</h1>
          <p className="mt-1 text-sm text-muted">
            Manage subscribers, toggle automatic weekly Sunday delivery, or send a digest right now.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            disabled={!items.length}
            className="btn btn-secondary cursor-pointer text-xs disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => void fetchSubscribers({ silent: true })}
            disabled={refreshing || loading}
            className="btn btn-secondary cursor-pointer text-xs disabled:opacity-60"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", (refreshing || loading) && "animate-spin")} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Active subscribers" value={stats.active.toLocaleString()} icon={Users} />
        <KpiCard label="This week" value={stats.thisWeek.toLocaleString()} icon={CheckCircle2} />
        <KpiCard label="Today" value={stats.today.toLocaleString()} icon={Mail} />
        <KpiCard label="Unsubscribed" value={stats.unsubscribed.toLocaleString()} icon={UserMinus} />
      </div>

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700" role="status">
          {notice}
        </p>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        <form onSubmit={sendSundayNote} className="card space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-ink">Send Sunday note now</h2>
              <p className="text-xs text-muted">
                Emails all active subscribers using your configured email provider.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void toggleAuto()}
              disabled={autoBusy}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60",
                autoEnabled
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  : "border-line bg-slate-50 text-slate-600 hover:bg-slate-100",
              )}
            >
              {autoBusy ? (
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Auto-send Sundays: {autoEnabled ? "ON" : "OFF"}
            </button>
          </div>
          <div>
            <label htmlFor="sunday-subject" className="mb-1 block text-xs font-semibold text-ink">
              Email subject
            </label>
            <input
              id="sunday-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              className="field"
            />
          </div>
          <div>
            <label htmlFor="sunday-intro" className="mb-1 block text-xs font-semibold text-ink">
              Intro note
            </label>
            <textarea
              id="sunday-intro"
              value={intro}
              onChange={(e) => setIntro(e.target.value)}
              rows={3}
              className="field resize-y"
              placeholder="Write a short note to readers..."
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
            <input
              type="checkbox"
              checked={includeLatest}
              onChange={(e) => setIncludeLatest(e.target.checked)}
              className="h-4 w-4 rounded border-line accent-brand"
            />
            Include the latest 5 published articles automatically
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
            <p className="text-[11px] text-slate-500">
              {lastSentMeta
                ? `Last sent: ${formatDateTime(lastSentMeta.sentAt)} (${lastSentMeta.sent}/${lastSentMeta.total})`
                : "No Sunday note broadcast sent yet."}
            </p>
            <button
              type="submit"
              disabled={sending || stats.active === 0}
              className="btn btn-primary cursor-pointer text-xs disabled:opacity-60"
            >
              {sending ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Send to {stats.active} active
            </button>
          </div>
        </form>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-ink">How it works</h2>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-muted">
            <li>
              <strong className="text-ink">Instant welcome email:</strong> New subscribers immediately receive a confirmation email with a one-click unsubscribe link.
            </li>
            <li>
              <strong className="text-ink">Notifications &amp; Activity Log:</strong> Every new signup, unsubscribe, and broadcast is logged in Admin Notifications and Activity Log.
            </li>
            <li>
              <strong className="text-ink">Weekly scheduler:</strong> When <em>Auto-send Sundays</em> is ON, the backend automatically sends the latest 5 published articles every Sunday morning (09:00 UTC / ~2:30 PM IST).
            </li>
            <li>
              <strong className="text-ink">Optional Sheet sync:</strong> Add <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-ink">NEWSLETTER_SHEET_WEBHOOK_URL</code> in env vars to log new subscribers to a separate Google Sheet without mixing them with Contact form rows.
            </li>
          </ul>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search subscriber email…"
            aria-label="Search subscribers"
            className="field pl-9"
          />
        </div>
        {(["all", "active", "unsubscribed"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatusFilter(key)}
            className={cn(
              "cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold capitalize transition",
              statusFilter === key
                ? "border-ink bg-ink text-white"
                : "border-line bg-white text-muted hover:border-slate-400",
            )}
          >
            {key}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-10 text-sm text-muted">
            <LoaderCircle className="h-4 w-4 animate-spin text-brand" />
            Loading subscribers…
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center">
            <Mail className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
            <p className="mt-2 font-serif text-lg text-ink">No subscribers yet</p>
            <p className="mt-1 text-sm text-slate-500">
              Readers who subscribe via “The Sunday note” box on articles will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead className="border-b border-line bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3">Email</th>
                  <th scope="col" className="px-3 py-3">Status</th>
                  <th scope="col" className="px-3 py-3">Subscribed</th>
                  <th scope="col" className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-ink">{item.email}</td>
                    <td className="px-3 py-3">
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                          item.status === "active"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-slate-200 bg-slate-100 text-slate-600",
                        )}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-muted">{formatDateTime(item.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void toggleStatus(item)}
                          disabled={togglingId === item.id}
                          className="btn btn-secondary h-8 cursor-pointer px-2.5 text-[11px] disabled:opacity-50"
                        >
                          {togglingId === item.id ? (
                            <LoaderCircle className="h-3 w-3 animate-spin" />
                          ) : (
                            <Power className="h-3 w-3" />
                          )}
                          {item.status === "active" ? "Unsubscribe" : "Reactivate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => void remove(item)}
                          disabled={deletingId === item.id}
                          aria-label={`Delete ${item.email}`}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                        >
                          {deletingId === item.id ? (
                            <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
