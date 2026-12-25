"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Image,
  LoaderCircle,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/cn";
import { KpiCard } from "@/components/panel/KpiCard";

type ActivityItem = {
  id: string;
  userId: number | null;
  userName: string;
  userEmail: string | null;
  userRole: string;
  category: string;
  action: string;
  description: string;
  target: string | null;
  ip: string | null;
  createdAt: string;
};

type ActivityStats = {
  today: number;
  auth: number;
  posts: number;
  media: number;
  users: number;
};

const CATEGORY_META: Record<string, { label: string; className: string }> = {
  auth: { label: "Auth", className: "bg-blue-50 text-blue-700 border-blue-200" },
  posts: { label: "Posts", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  media: { label: "Media", className: "bg-violet-50 text-violet-700 border-violet-200" },
  users: { label: "Users", className: "bg-amber-50 text-amber-800 border-amber-200" },
  settings: { label: "Settings", className: "bg-slate-100 text-slate-700 border-slate-200" },
  public: { label: "Public", className: "bg-cyan-50 text-cyan-800 border-cyan-200" },
  system: { label: "System", className: "bg-slate-100 text-slate-700 border-slate-200" },
};

const ROLE_META: Record<string, string> = {
  admin: "bg-ink text-white",
  writer: "bg-brand-soft text-brand",
  public: "bg-slate-100 text-slate-600",
};

function formatDateTime(iso: string) {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return { date: iso, time: "" };
  return {
    date: date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    time: date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
    }),
  };
}

export function AdminActivityLog() {
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [stats, setStats] = useState<ActivityStats>({
    today: 0,
    auth: 0,
    posts: 0,
    media: 0,
    users: 0,
  });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 25;

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [role, setRole] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchLogs = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (opts?.silent) setRefreshing(true);
      else setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(limit),
          category,
          role,
        });
        if (query.trim()) params.set("q", query.trim());
        if (dateFrom) params.set("dateFrom", dateFrom);
        if (dateTo) params.set("dateTo", dateTo);

        const res = await apiFetch(`/api/admin/activity?${params.toString()}`, {
          cache: "no-store",
        });
        const data = (await res.json()) as {
          items?: ActivityItem[];
          total?: number;
          stats?: ActivityStats;
          error?: string;
        };
        if (!res.ok) {
          setError(data.error ?? "Could not load activity log.");
          return;
        }
        setItems(data.items ?? []);
        setTotal(data.total ?? 0);
        if (data.stats) setStats(data.stats);
      } catch {
        setError("Network error while loading activity logs.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, limit, category, role, query, dateFrom, dateTo],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchLogs();
    }, query ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [fetchLogs, query]);

  const hasFilters = Boolean(query.trim() || category !== "all" || role !== "all" || dateFrom || dateTo);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const startIndex = total === 0 ? 0 : (page - 1) * limit + 1;
  const endIndex = Math.min(total, page * limit);

  function clearFilters() {
    setQuery("");
    setCategory("all");
    setRole("all");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  }

  function exportCsv() {
    if (!items.length) return;
    const escapeCsv = (val: string | number | null | undefined) =>
      `"${String(val ?? "").replace(/"/g, '""')}"`;
    const header = ["Date & Time", "User", "Email", "Role", "Category", "Action", "Description", "IP"];
    const rows = items.map((row) => [
      escapeCsv(new Date(row.createdAt).toLocaleString()),
      escapeCsv(row.userName),
      escapeCsv(row.userEmail),
      escapeCsv(row.userRole),
      escapeCsv(row.category),
      escapeCsv(row.action),
      escapeCsv(row.description),
      escapeCsv(row.ip),
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `meridian-activity-log-page-${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Audit trail</p>
          <h1 className="mt-1 font-serif text-2xl text-ink">Activity log</h1>
          <p className="mt-1 text-sm text-muted">
            Every sign-in, article update, media change, account edit, and reader submission with exact date and time.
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
            onClick={() => void fetchLogs({ silent: true })}
            disabled={refreshing || loading}
            className="btn btn-primary cursor-pointer text-xs disabled:opacity-60"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", (refreshing || loading) && "animate-spin")} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiCard label="Total events" value={total.toLocaleString()} icon={Activity} />
        <KpiCard label="Today" value={stats.today.toLocaleString()} icon={Clock} />
        <KpiCard label="Auth & logins" value={stats.auth.toLocaleString()} icon={ShieldCheck} />
        <KpiCard label="Posts" value={stats.posts.toLocaleString()} icon={FileText} />
        <div className="col-span-2 lg:col-span-1">
          <KpiCard label="Media / Users" value={`${stats.media + stats.users}`} icon={Users} />
        </div>
      </div>

      <div className="card p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <div className="relative md:col-span-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search user, email, action, or IP…"
              aria-label="Search activity log"
              className="field pl-9"
            />
          </div>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="field"
          >
            <option value="all">All categories</option>
            <option value="auth">Auth &amp; logins</option>
            <option value="posts">Posts</option>
            <option value="media">Media</option>
            <option value="users">Users</option>
            <option value="settings">Settings &amp; pages</option>
            <option value="public">Public forms</option>
          </select>
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by role"
            className="field"
          >
            <option value="all">All roles</option>
            <option value="admin">Admin</option>
            <option value="writer">Writer</option>
            <option value="public">Public / Reader</option>
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
            className="field"
          />
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              aria-label="To date"
              className="field flex-1"
            />
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                title="Clear filters"
                aria-label="Clear filters"
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line text-slate-600 transition hover:bg-slate-100 hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700" role="alert">
          {error}
        </p>
      ) : null}

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-muted">
            <LoaderCircle className="h-4 w-4 animate-spin text-brand" />
            Loading activity logs…
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center">
            <Activity className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
            <p className="mt-3 font-serif text-lg text-ink">No activity recorded yet</p>
            <p className="mt-1 text-sm text-slate-500">
              {hasFilters
                ? "Try clearing or changing your filters."
                : "New user actions will appear here automatically with date and time."}
            </p>
            {hasFilters ? (
              <button type="button" onClick={clearFilters} className="btn btn-secondary mt-4 cursor-pointer text-xs">
                Clear filters
              </button>
            ) : null}
          </div>
        ) : (
          <>
            {/* Mobile stacked cards */}
            <div className="divide-y divide-line md:hidden">
              {items.map((item) => {
                const dt = formatDateTime(item.createdAt);
                const cat = CATEGORY_META[item.category] ?? CATEGORY_META.system;
                return (
                  <div key={item.id} className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-ink">{item.action}</p>
                        <p className="text-xs text-slate-500">
                          {dt.date} · {dt.time}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                          cat.className,
                        )}
                      >
                        {cat.label}
                      </span>
                    </div>
                    {item.description ? (
                      <p className="text-xs leading-relaxed text-muted">{item.description}</p>
                    ) : null}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.5 text-[9px] font-bold uppercase",
                            ROLE_META[item.userRole] ?? ROLE_META.public,
                          )}
                        >
                          {item.userRole}
                        </span>
                        <span className="font-medium text-ink">{item.userName}</span>
                      </div>
                      {item.ip ? <span className="font-mono text-slate-400">{item.ip}</span> : null}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                <thead className="border-b border-line bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3">Date &amp; time</th>
                    <th scope="col" className="px-3 py-3">User</th>
                    <th scope="col" className="px-3 py-3">Category</th>
                    <th scope="col" className="px-3 py-3">Action &amp; details</th>
                    <th scope="col" className="px-4 py-3 text-right">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {items.map((item) => {
                    const dt = formatDateTime(item.createdAt);
                    const cat = CATEGORY_META[item.category] ?? CATEGORY_META.system;
                    return (
                      <tr key={item.id} className="transition hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-4 py-3 align-top">
                          <p className="text-xs font-semibold text-ink">{dt.date}</p>
                          <p className="mt-0.5 font-mono text-[11px] text-slate-500">{dt.time}</p>
                        </td>
                        <td className="px-3 py-3 align-top">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-ink">{item.userName}</span>
                            <span
                              className={cn(
                                "rounded px-1.5 py-0.5 text-[9px] font-bold uppercase",
                                ROLE_META[item.userRole] ?? ROLE_META.public,
                              )}
                            >
                              {item.userRole}
                            </span>
                          </div>
                          {item.userEmail ? (
                            <p className="mt-0.5 truncate text-[11px] text-slate-500">{item.userEmail}</p>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 align-top">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                              cat.className,
                            )}
                          >
                            {item.category === "media" ? (
                              <Image className="h-2.5 w-2.5" aria-hidden="true" />
                            ) : item.category === "settings" ? (
                              <Settings className="h-2.5 w-2.5" aria-hidden="true" />
                            ) : null}
                            {cat.label}
                          </span>
                        </td>
                        <td className="px-3 py-3 align-top">
                          <p className="text-xs font-semibold text-ink">{item.action}</p>
                          {item.description ? (
                            <p className="mt-0.5 text-xs text-muted">{item.description}</p>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right align-top font-mono text-[11px] text-slate-400">
                          {item.ip || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-slate-50/60 px-4 py-3 text-xs text-slate-600">
              <span>
                Showing <span className="font-semibold text-ink">{startIndex}</span>–
                <span className="font-semibold text-ink">{endIndex}</span> of{" "}
                <span className="font-semibold text-ink">{total.toLocaleString()}</span> events
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="btn btn-secondary h-8 cursor-pointer px-2.5 text-xs disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Prev
                </button>
                <span className="px-1 font-medium text-ink">
                  Page {page} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="btn btn-secondary h-8 cursor-pointer px-2.5 text-xs disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
