"use client";

import { useRouter } from "@/lib/next-compat";
import { useState } from "react";
import { Ban, Check, LoaderCircle, Plus, ShieldCheck, Trash } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/content";
import type { UserListItem } from "@/lib/types";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DataTable, TableCell, TableHead, TableRow } from "@/components/panel/DataTable";
import { Modal } from "@/components/panel/Modal";

export function AdminUsersManager({ users }: { users: UserListItem[] }) {
  const router = useRouter();
  const { refresh } = useCatalog();
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", bio: "" });

  async function action(id: number, payload: Record<string, string>) {
    setBusyId(id);
    setMessage("");
    setError("");
    try {
      const response = await apiFetch(`/api/admin/users?id=${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? "Action failed.");
        return;
      }
      setMessage(data.message ?? "Done.");
      await refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(user: UserListItem) {
    if (!window.confirm(`Delete ${user.name}? Their posts will be removed too.`)) return;
    setDeletingId(user.id);
    setMessage("");
    setError("");
    try {
      const response = await apiFetch(`/api/admin/users?id=${user.id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Delete failed.");
        return;
      }
      setMessage("Writer deleted.");
      await refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setDeletingId(null);
    }
  }

  async function addWriter(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await apiFetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not create the writer.");
        return;
      }
      setMessage("Writer account created.");
      setAddOpen(false);
      setForm({ name: "", email: "", password: "", bio: "" });
      await refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Writers &amp; accounts</h1>
          <p className="text-sm text-slate-500">
            {users.filter((user) => user.role === "writer" && user.status === "active").length} active ·{" "}
            {users.filter((user) => user.role === "writer" && user.status === "inactive").length} inactive ·{" "}
            {users.filter((user) => user.status === "blocked").length} blocked
          </p>
        </div>
        <button type="button" onClick={() => setAddOpen(true)} className="btn btn-primary">
          <Plus className="h-4 w-4" />
          Add writer
        </button>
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

      <div className="card overflow-hidden">
        <DataTable>
          <TableHead>
            <th scope="col" className="px-4 py-3">Writer</th>
            <th scope="col" className="px-3 py-3">Role</th>
            <th scope="col" className="px-3 py-3">Posts</th>
            <th scope="col" className="px-3 py-3">Status</th>
            <th scope="col" className="px-3 py-3">Joined</th>
            <th scope="col" className="px-4 py-3 text-right">Actions</th>
          </TableHead>
          <tbody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="px-4">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={user.avatar ?? "/images/author-elena.webp"}
                      alt=""
                      width={600}
                      height={900}
                      className="h-9 w-9 rounded-full object-cover"
                    />
                    <div>
                      <p className="text-sm font-semibold text-ink">{user.name}</p>
                      <p className="text-[11px] text-slate-500">{user.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="inline-flex items-center gap-1 text-xs text-muted">
                    {user.role === "admin" ? <ShieldCheck className="h-3.5 w-3.5" /> : null}
                    {user.role === "admin" ? "Admin" : "Writer"}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="text-sm text-ink">{user.postCount}</span>
                </TableCell>
                <TableCell>
                  <StatusBadge
                    status={user.status ?? "active"}
                    label={
                      user.status === "blocked"
                        ? "Blocked"
                        : user.status === "inactive"
                          ? "Inactive"
                          : "Active"
                    }
                  />
                </TableCell>
                <TableCell>
                  <span className="text-xs text-muted">
                    {formatDate(user.createdAt, { month: "short", year: "numeric" })}
                  </span>
                </TableCell>
                <TableCell className="px-4">
                  <div className="flex items-center justify-end gap-1">
                    {user.role === "admin" ? (
                      <span className="px-2 text-xs text-slate-400">Always active</span>
                    ) : user.status === "active" ? (
                      <button
                        type="button"
                        onClick={() => action(user.id, { action: "deactivate" })}
                        disabled={busyId === user.id || deletingId === user.id}
                        className="btn btn-secondary cursor-pointer px-2.5 text-xs disabled:cursor-not-allowed"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Set inactive
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => action(user.id, { action: "activate" })}
                        disabled={busyId === user.id || deletingId === user.id}
                        className="btn btn-secondary cursor-pointer px-2.5 text-xs disabled:cursor-not-allowed"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Set active
                      </button>
                    )}
                    {user.role === "writer" ? (
                      <button
                        type="button"
                        onClick={() => remove(user)}
                        disabled={deletingId === user.id || busyId === user.id}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label={`Delete ${user.name}`}
                      >
                        {deletingId === user.id ? (
                          <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash className="h-3.5 w-3.5" />
                        )}
                      </button>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </tbody>
        </DataTable>
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add a writer"
        description="New writers start as active contributors."
      >
        <form onSubmit={addWriter} className="space-y-3">
          <div>
            <label htmlFor="new-writer-name" className="mb-1 block text-xs font-semibold text-ink">
              Full name
            </label>
            <input
              id="new-writer-name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              className="field"
              required
            />
          </div>
          <div>
            <label htmlFor="new-writer-email" className="mb-1 block text-xs font-semibold text-ink">
              Email
            </label>
            <input
              id="new-writer-email"
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              className="field"
              required
            />
          </div>
          <div>
            <label htmlFor="new-writer-password" className="mb-1 block text-xs font-semibold text-ink">
              Temporary password
            </label>
            <input
              id="new-writer-password"
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              className="field"
              minLength={8}
              required
            />
          </div>
          <div>
            <label htmlFor="new-writer-bio" className="mb-1 block text-xs font-semibold text-ink">
              Bio
            </label>
            <textarea
              id="new-writer-bio"
              value={form.bio}
              onChange={(event) => setForm({ ...form, bio: event.target.value })}
              className="field"
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn btn-primary">
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Create writer
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
