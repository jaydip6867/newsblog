"use client";

import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { Check, Copy, ExternalLink, Mail } from "lucide-react";

export function ShareButtons({ title, url }: { title: string; url: string }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const shareUrl = encodeURIComponent(url);
  const shareTitle = encodeURIComponent(title);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const buttons = [
    {
      label: "Share on X",
      href: `https://twitter.com/intent/tweet?text=${shareTitle}&url=${shareUrl}`,
      display: "X",
    },
    {
      label: "Share on LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`,
      display: "in",
    },
    {
      label: "Share by email",
      href: `mailto:?subject=${shareTitle}&body=${shareUrl}`,
      display: "Mail",
      icon: <Mail className="h-4 w-4" aria-hidden="true" />,
    },
  ];

  return (
    <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-line pt-6">
      <span className="mr-1 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{t.share}</span>
      {buttons.map((button) => (
        <a
          key={button.label}
          href={button.href}
          target={button.href.startsWith("mailto") ? undefined : "_blank"}
          rel="noopener noreferrer"
          aria-label={button.label}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-muted transition hover:border-brand hover:text-brand"
        >
          {button.icon ?? <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />}
          {button.display}
        </a>
      ))}
      <button
        type="button"
        onClick={copyLink}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-muted transition hover:border-brand hover:text-brand"
      >
        {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
        {copied ? t.copied : t.copyLink}
      </button>
    </div>
  );
}
