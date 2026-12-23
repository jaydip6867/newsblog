"use client";

import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { apiFetch } from "@/lib/api";
import { Check, LoaderCircle, Send } from "lucide-react";

export function ContactForm() {
  const { t } = useLanguage();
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
          phone: data.get("phone"),
          subject: data.get("subject"),
          body: data.get("body"),
          website_url: data.get("website_url"),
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
        {t.sendMessage}
      </h2>
      <p className="mt-1 text-sm text-muted">{t.replyNote}</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="mb-1.5 block text-xs font-semibold text-ink">
            {t.yourName}
          </label>
          <input id="contact-name" name="name" required className="field" placeholder={t.yourName} />
        </div>
        <div>
          <label htmlFor="contact-email" className="mb-1.5 block text-xs font-semibold text-ink">
            {t.emailAddress}
          </label>
          <input id="contact-email" name="email" type="email" required className="field" placeholder="jane@example.com" />
        </div>
      </div>
      <div className="mt-4">
        <label htmlFor="contact-phone" className="mb-1.5 block text-xs font-semibold text-ink">
          {t.contactNumber}
        </label>
        <input
          id="contact-phone"
          name="phone"
          type="tel"
          required
          minLength={7}
          maxLength={20}
          className="field"
          placeholder={t.contactNumberPlaceholder}
        />
      </div>
      <div className="mt-4">
        <label htmlFor="contact-subject" className="mb-1.5 block text-xs font-semibold text-ink">
          {t.subject}
        </label>
        <input
          id="contact-subject"
          name="subject"
          required
          className="field"
          placeholder={t.subjectPlaceholder}
        />
      </div>
      <div className="mt-4">
        <label htmlFor="contact-body" className="mb-1.5 block text-xs font-semibold text-ink">
          {t.message}
        </label>
        <textarea
          id="contact-body"
          name="body"
          required
          rows={6}
          className="field resize-y"
          placeholder={t.messagePlaceholder}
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
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={state === "loading"} className="btn btn-primary">
          {state === "loading" ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : state === "success" ? (
            <Check className="h-4 w-4" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          {t.sendMessageBtn}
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
