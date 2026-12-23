"use client";

import { useRouter } from "@/lib/next-compat";
import { useState } from "react";
import { Inbox, Mail, Phone, RefreshCw, Search, Trash } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/content";
import type { MessageItem } from "@/lib/types";

export function AdminMessagesInbox({ messages }: { messages: MessageItem[] }) {
  const router = useRouter();
  const { refresh } = useCatalog();
  const [selectedId, setSelectedId] = useState<number | null>(messages[0]?.id ?? null);
  const [query, setQuery] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  async function refreshMessages() {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }

  const selected = messages.find((message) => message.id === selectedId) ?? null;
  const filtered = messages.filter((message) => {
    const matchesUnread = unreadOnly ? !message.read : true;
    const matchesQuery =
      !query.trim() ||
      `${message.name} ${message.email} ${message.phone ?? ""} ${message.subject} ${message.body}`
        .toLowerCase()
        .includes(query.toLowerCase());
    return matchesUnread && matchesQuery;
  });

  async function select(message: MessageItem) {
    setSelectedId(message.id);
    if (!message.read) {
      await apiFetch(`/api/admin/messages?id=${message.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ read: true }),
      });
      await refresh();
    }
  }

  async function toggleRead() {
    if (!selected) return;
    setBusy(true);
    try {
      await apiFetch(`/api/admin/messages?id=${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ read: !selected.read }),
      });
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!selected) return;
    if (!window.confirm("Delete this message?")) return;
    setBusy(true);
    try {
      await apiFetch(`/api/admin/messages?id=${selected.id}`, { method: "DELETE" });
      setSelectedId(null);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Contact inbox</h1>
          <p className="text-sm text-slate-500">
            {messages.filter((message) => !message.read).length} unread of {messages.length} messages.
          </p>
        </div>
        <button
          type="button"
          onClick={refreshMessages}
          disabled={refreshing}
          className="btn btn-secondary cursor-pointer text-xs disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} aria-hidden="true" />
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        <section className="card flex flex-col overflow-hidden" aria-labelledby="inbox-list-title">
          <div className="border-b border-line p-3">
            <h2 id="inbox-list-title" className="sr-only">
              Messages
            </h2>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search messages"
                className="field pl-9"
                aria-label="Search messages"
              />
            </div>
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs text-muted">
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(event) => setUnreadOnly(event.target.checked)}
                className="h-4 w-4 rounded border-line text-brand focus:ring-brand"
              />
              Unread only
            </label>
          </div>
          <ul className="thin-scroll max-h-[60vh] divide-y divide-line overflow-y-auto">
            {filtered.map((message) => (
              <li key={message.id}>
                <button
                  type="button"
                  onClick={() => select(message)}
                  className={cn(
                    "block w-full px-4 py-3 text-left transition",
                    selectedId === message.id ? "bg-brand-soft" : "hover:bg-slate-50",
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "h-2 w-2 shrink-0 rounded-full",
                        message.read ? "bg-transparent" : "bg-brand",
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate text-sm font-semibold text-ink">{message.name}</span>
                    <span className="ml-auto shrink-0 text-[10px] text-slate-400">
                      {formatDate(message.createdAt, { month: "short" })}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-muted">{message.subject}</p>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">{message.body}</p>
                </button>
              </li>
            ))}
            {!filtered.length ? (
              <li className="px-4 py-8 text-center text-xs text-slate-500">No messages match.</li>
            ) : null}
          </ul>
        </section>

        <section className="card p-5" aria-labelledby="message-detail-title">
          {selected ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 id="message-detail-title" className="text-base font-semibold text-ink">
                    {selected.subject}
                  </h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                    <span>From {selected.name} ·</span>
                    <a href={`mailto:${selected.email}`} className="text-brand hover:underline">
                      {selected.email}
                    </a>
                    {selected.phone ? (
                      <>
                        <span>·</span>
                        <a href={`tel:${selected.phone}`} className="inline-flex items-center gap-1 text-brand hover:underline">
                          <Phone className="h-3 w-3" aria-hidden="true" />
                          {selected.phone}
                        </a>
                      </>
                    ) : null}
                    <span>·</span>
                    <time dateTime={selected.createdAt}>{formatDate(selected.createdAt)}</time>
                  </p>
                </div>
                <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold", selected.read ? "bg-slate-100 text-slate-500" : "bg-brand-soft text-brand")}>
                  {selected.read ? "Read" : "Unread"}
                </span>
              </div>

              <div className="mt-5 rounded-lg border border-line bg-canvas p-4 text-sm leading-relaxed text-ink">
                {selected.body}
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <a
                  href={`mailto:${selected.email}?subject=Re: ${encodeURIComponent(selected.subject)}`}
                  className="btn btn-primary"
                >
                  <Mail className="h-4 w-4" />
                  Reply by email
                </a>
                <button type="button" onClick={toggleRead} disabled={busy} className="btn btn-secondary">
                  {selected.read ? "Mark unread" : "Mark read"}
                </button>
                <button type="button" onClick={remove} disabled={busy} className="btn btn-danger">
                  <Trash className="h-4 w-4" />
                  Delete
                </button>
              </div>
            </>
          ) : (
            <div className="flex h-full min-h-[280px] flex-col items-center justify-center gap-2 text-center">
              <Inbox className="h-8 w-8 text-slate-300" />
              <p className="text-sm font-semibold text-ink">No message selected</p>
              <p className="max-w-xs text-xs text-slate-500">
                Choose a message from the list to read it. The contact form on the public site appears here.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
