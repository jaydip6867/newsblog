"use client";

import { useRouter } from "@/lib/next-compat";
import { useState } from "react";
import { FolderTree, LoaderCircle, Pencil, Plus, Tag, Trash } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { CategoryItem, PostDetail, TagItem } from "@/lib/types";
import { Modal } from "@/components/panel/Modal";

type CategoryForm = { id?: number; name: string; description: string; parentId: number | null };

export function AdminCategoriesManager({
  categories,
  tags,
  posts,
}: {
  categories: CategoryItem[];
  tags: TagItem[];
  posts: PostDetail[];
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CategoryForm>({ name: "", description: "", parentId: null });
  const [tagName, setTagName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const parents = categories.filter((category) => !category.parentId);
  const countFor = (categoryId: number) =>
    posts.filter((post) => post.category.id === categoryId).length;

  function openCreate(parentId: number | null = null) {
    setForm({ name: "", description: "", parentId });
    setError("");
    setModalOpen(true);
  }

  function openEdit(category: CategoryItem) {
    setForm({
      id: category.id,
      name: category.name,
      description: category.description,
      parentId: category.parentId,
    });
    setError("");
    setModalOpen(true);
  }

  async function saveCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        parentId: form.parentId,
        ...(form.id ? { action: "update" } : {}),
      };
      const response = await apiFetch(
        form.id ? `/api/admin/categories?id=${form.id}` : "/api/admin/categories",
        {
          method: form.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not save the category.");
        return;
      }
      setMessage(data.message ?? "Category saved.");
      setModalOpen(false);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function removeCategory(category: CategoryItem) {
    if (!window.confirm(`Delete “${category.name}”? Its articles will be moved to the parent.`)) return;
    setBusy(true);
    try {
      const response = await apiFetch(`/api/admin/categories?id=${category.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete" }),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Delete failed.");
        return;
      }
      setMessage("Category deleted.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function addTag(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!tagName.trim()) return;
    setBusy(true);
    setError("");
    try {
      const response = await apiFetch("/api/admin/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: tagName.trim() }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not add the tag.");
        return;
      }
      setTagName("");
      setMessage("Tag added.");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function removeTag(tag: TagItem) {
    if (!window.confirm(`Delete tag “${tag.name}”?`)) return;
    setBusy(true);
    try {
      await apiFetch(`/api/admin/tags?id=${tag.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete" }),
      });
      setMessage("Tag deleted.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Categories &amp; tags</h1>
          <p className="text-sm text-slate-500">
            {parents.length} parent categories · {categories.filter((category) => category.parentId).length} sub-categories · {tags.length} tags
          </p>
        </div>
        <button type="button" onClick={() => openCreate(null)} className="btn btn-primary">
          <Plus className="h-4 w-4" />
          New category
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

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="card overflow-hidden" aria-labelledby="category-tree-title">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <FolderTree className="h-4 w-4 text-brand" />
            <h2 id="category-tree-title" className="text-sm font-semibold text-ink">
              Category tree
            </h2>
          </div>
          <ul className="divide-y divide-line">
            {parents.map((parent) => (
              <li key={parent.id}>
                <div className="flex items-center gap-2 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">{parent.name}</p>
                    <p className="text-[11px] text-slate-500">
                      /{parent.slug} · {countFor(parent.id)} posts
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openCreate(parent.id)}
                      className="btn btn-ghost px-2 text-[11px]"
                    >
                      <Plus className="h-3 w-3" /> Sub
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(parent)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                      aria-label={`Edit ${parent.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeCategory(parent)}
                      disabled={busy}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                      aria-label={`Delete ${parent.name}`}
                    >
                      <Trash className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <ul className="border-t border-line bg-slate-50/70">
                  {categories
                    .filter((category) => category.parentId === parent.id)
                    .map((child) => (
                      <li key={child.id} className="flex items-center gap-2 px-4 py-2.5 pl-8">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-ink">{child.name}</p>
                          <p className="text-[11px] text-slate-500">
                            /{child.slug} · {countFor(child.id)} posts
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openEdit(child)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-white"
                          aria-label={`Edit ${child.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCategory(child)}
                          disabled={busy}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Delete ${child.name}`}
                        >
                          <Trash className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>

        <section className="card overflow-hidden" aria-labelledby="tags-title">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <Tag className="h-4 w-4 text-brand" />
            <h2 id="tags-title" className="text-sm font-semibold text-ink">
              Tags
            </h2>
          </div>
          <form onSubmit={addTag} className="flex gap-2 border-b border-line px-4 py-3">
            <input
              value={tagName}
              onChange={(event) => setTagName(event.target.value)}
              placeholder="New tag name"
              className="field"
              aria-label="New tag name"
            />
            <button type="submit" disabled={busy} className="btn btn-secondary shrink-0">
              <Plus className="h-4 w-4" />
              Add
            </button>
          </form>
          <ul className="max-h-[420px] divide-y divide-line overflow-y-auto">
            {tags.map((tag) => (
              <li key={tag.id} className="flex items-center gap-2 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink">{tag.name}</p>
                  <p className="text-[11px] text-slate-500">/{tag.slug}</p>
                </div>
                <span className="text-[11px] text-slate-400">
                  {posts.filter((post) => post.tags.some((item) => item.id === tag.id)).length} posts
                </span>
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  disabled={busy}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                  aria-label={`Delete tag ${tag.name}`}
                >
                  <Trash className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? "Edit category" : "New category"}
        description="Categories support one level of sub-categories."
      >
        <form onSubmit={saveCategory} className="space-y-3">
          <div>
            <label htmlFor="category-name" className="mb-1 block text-xs font-semibold text-ink">
              Name
            </label>
            <input
              id="category-name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              className="field"
              required
            />
          </div>
          <div>
            <label htmlFor="category-parent" className="mb-1 block text-xs font-semibold text-ink">
              Parent category
            </label>
            <select
              id="category-parent"
              value={form.parentId ?? ""}
              onChange={(event) =>
                setForm({ ...form, parentId: event.target.value ? Number(event.target.value) : null })
              }
              className="field"
            >
              <option value="">No parent (top-level)</option>
              {parents
                .filter((parent) => parent.id !== form.id)
                .map((parent) => (
                  <option key={parent.id} value={parent.id}>
                    {parent.name}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label htmlFor="category-description" className="mb-1 block text-xs font-semibold text-ink">
              Description
            </label>
            <textarea
              id="category-description"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              className="field"
              rows={3}
              placeholder="Shown on the category page."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={busy} className={cn("btn btn-primary")}>
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <FolderTree className="h-4 w-4" />}
              Save category
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
