"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { Check, LoaderCircle, Send } from "lucide-react";

export function ContactForm() {
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setState("loading");
    setMessage("");
    try {
      const response = await apiFetch("/api/public/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          subject: data.get("subject"),
          body: data.get("body"),
        }),
      });
      const payload = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setState("error");
        setMessage(payload.error ?? "Please check the form and try again.");
        return;
      }
      setState("success");
      setMessage(payload.message ?? "Thanks — your message is with the editorial desk.");
      form.reset();
    } catch {
      setState("error");
      setMessage("Network error. Please try again.");
    }
  }

  return (
    <form onSubmit={submit} className="card p-6" aria-labelledby="contact-form-title">
      <h2 id="contact-form-title" className="font-serif text-xl text-ink">
        Send a message
      </h2>
      <p className="mt-1 text-sm text-muted">We reply within two working days.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="mb-1.5 block text-xs font-semibold text-ink">
            Your name
          </label>
          <input id="contact-name" name="name" required className="field" placeholder="Jane Doe" />
        </div>
        <div>
          <label htmlFor="contact-email" className="mb-1.5 block text-xs font-semibold text-ink">
            Email address
          </label>
          <input id="contact-email" name="email" type="email" required className="field" placeholder="jane@example.com" />
        </div>
      </div>
      <div className="mt-4">
        <label htmlFor="contact-subject" className="mb-1.5 block text-xs font-semibold text-ink">
          Subject
        </label>
        <input
          id="contact-subject"
          name="subject"
          required
          className="field"
          placeholder="Story pitch, correction, advertising…"
        />
      </div>
      <div className="mt-4">
        <label htmlFor="contact-body" className="mb-1.5 block text-xs font-semibold text-ink">
          Message
        </label>
        <textarea
          id="contact-body"
          name="body"
          required
          rows={6}
          className="field resize-y"
          placeholder="Tell us what you have in mind. Include links if you have them."
        />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={state === "loading"} className="btn btn-primary">
          {state === "loading" ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : state === "success" ? (
            <Check className="h-4 w-4" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          Send message
        </button>
        {message ? (
          <p role="status" className={state === "success" ? "text-xs text-emerald-600" : "text-xs text-red-600"}>
            {message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
