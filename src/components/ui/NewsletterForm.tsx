"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { ArrowRight, Check, LoaderCircle } from "lucide-react";

export function NewsletterForm({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("loading");
    setMessage("");
    try {
      const response = await apiFetch("/api/public/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setState("error");
        setMessage(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setState("success");
      setMessage(data.message ?? "You are on the list.");
      setEmail("");
    } catch {
      setState("error");
      setMessage("Network error. Please try again.");
    }
  }

  if (compact) {
    return (
      <section className="card p-5" aria-labelledby="sidebar-newsletter-title">
        <h2 id="sidebar-newsletter-title" className="text-sm font-semibold text-ink">
          The Sunday note
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-muted">
          One considered email each week. No noise.
        </p>
        <form onSubmit={submit} className="mt-3 space-y-2">
          <label htmlFor="sidebar-email" className="sr-only">
            Email address
          </label>
          <input
            id="sidebar-email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className="field"
          />
          <button type="submit" disabled={state === "loading"} className="btn btn-primary w-full">
            {state === "loading" ? <LoaderCircle className="h-4 w-4 animate-spin" /> : "Subscribe"}
          </button>
          {message ? (
            <p className={state === "success" ? "text-xs text-emerald-600" : "text-xs text-red-600"} role="status">
              {message}
            </p>
          ) : null}
        </form>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-6 sm:p-8" aria-labelledby="newsletter-title">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <h2 id="newsletter-title" className="font-serif text-2xl text-ink sm:text-3xl">
            The Sunday note
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            One carefully edited email each week: the best thing we published, one idea worth
            thinking about, and a link or two. No noise, unsubscribe in one click.
          </p>
        </div>
        <form onSubmit={submit} className="w-full max-w-md">
          <label htmlFor="newsletter-email" className="mb-1.5 block text-xs font-semibold text-ink">
            Email address
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="newsletter-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="field sm:flex-1"
            />
            <button type="submit" disabled={state === "loading"} className="btn btn-primary">
              {state === "loading" ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : state === "success" ? (
                <Check className="h-4 w-4" />
              ) : (
                <ArrowRight className="h-4 w-4" />
              )}
              Subscribe
            </button>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            By subscribing you agree to our privacy policy. We never share your address.
          </p>
          {message ? (
            <p
              className={state === "success" ? "mt-2 text-xs text-emerald-600" : "mt-2 text-xs text-red-600"}
              role="status"
            >
              {message}
            </p>
          ) : null}
        </form>
      </div>
    </section>
  );
}
