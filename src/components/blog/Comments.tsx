"use client";

import { useState } from "react";
import { LoaderCircle, MessageSquare } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/content";
import type { CommentItem } from "@/lib/types";

export function Comments({
  postSlug,
  comments,
}: {
  postSlug: string;
  comments: CommentItem[];
}) {
  const { lang, t, tx } = useLanguage();
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setState("loading");
    setMessage("");
    try {
      const response = await apiFetch("/api/public/comment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          postSlug,
          name: data.get("name"),
          email: data.get("email"),
          body: data.get("body"),
          website_url: data.get("website_url"),
        }),
      });
      const payload = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setState("error");
        setMessage(payload.error ?? "Please check your comment and try again.");
        return;
      }
      setState("success");
      setMessage(payload.message ?? "Thanks — your comment is awaiting moderation.");
      form.reset();
    } catch {
      setState("error");
      setMessage("Network error. Please try again.");
    }
  }

  return (
    <section aria-labelledby="comments-title" className="mt-10">
      <h2 id="comments-title" className="flex items-center gap-2 font-serif text-2xl text-ink">
        <MessageSquare className="h-5 w-5 text-brand" aria-hidden="true" />
        <span>
          {t.comments} ({comments.length})
        </span>
      </h2>

      <div className="mt-5 space-y-4">
        {comments.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line bg-white p-5 text-sm text-muted">
            {t.noCommentsYet}
          </p>
        ) : (
          comments.map((comment) => (
            <article key={comment.id} className="rounded-xl border border-line bg-white p-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                  {comment.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)}
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">{comment.name}</p>
                  <time dateTime={comment.createdAt} className="text-[11px] text-slate-500">
                    {formatDate(comment.createdAt, { month: "short", year: "2-digit", lang })}
                  </time>
                </div>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">{tx(comment.body)}</p>
            </article>
          ))
        )}
      </div>

      <form onSubmit={submit} className="mt-6 rounded-xl border border-line bg-white p-5">
        <h3 className="text-sm font-semibold text-ink">{t.leaveComment}</h3>
        <p className="mt-1 text-xs text-slate-500">{t.commentReviewNote}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="comment-name" className="mb-1.5 block text-xs font-semibold text-ink">
              {t.name}
            </label>
            <input id="comment-name" name="name" required className="field" placeholder={t.yourName} />
          </div>
          <div>
            <label htmlFor="comment-email" className="mb-1.5 block text-xs font-semibold text-ink">
              {t.email}
            </label>
            <input id="comment-email" name="email" type="email" required className="field" placeholder="you@example.com" />
          </div>
        </div>
        <div className="mt-4">
          <label htmlFor="comment-body" className="mb-1.5 block text-xs font-semibold text-ink">
            {t.comment}
          </label>
          <textarea
            id="comment-body"
            name="body"
            required
            rows={4}
            className="field resize-y"
            placeholder={t.commentPlaceholder}
          />
        </div>
        <input
          type="text"
          name="website_url"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"
        />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={state === "loading"} className="btn btn-primary">
            {state === "loading" ? <LoaderCircle className="h-4 w-4 animate-spin" /> : t.postComment}
          </button>
          <p
            role="status"
            aria-live="polite"
            className={state === "success" ? "text-xs text-emerald-600" : "text-xs text-red-600"}
          >
            {message}
          </p>
        </div>
      </form>
    </section>
  );
}
