import { useLanguage } from "@/context/LanguageContext";
import { Link } from "@/lib/next-compat";
import { AtSign, ExternalLink, Globe } from "lucide-react";
import type { AuthorItem } from "@/lib/types";

export function AuthorBox({ author }: { author: AuthorItem }) {
  const { t, tx } = useLanguage();
  return (
    <section aria-labelledby="author-box-title" className="card mt-10 p-6 sm:p-7">
      <h2 id="author-box-title" className="eyebrow">
        {t.aboutTheAuthor}
      </h2>
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={author.avatar ?? "/images/author-elena.webp"}
          alt={`Portrait of ${author.name}`}
          width={600}
          height={900}
          loading="lazy"
          className="h-16 w-16 shrink-0 rounded-full border border-line object-cover"
        />
        <div className="min-w-0 flex-1">
          <h3 className="font-serif text-xl text-ink">
            <Link href={`/author/${author.username}`} className="hover:text-brand">
              {author.name}
            </Link>
          </h3>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            {author.title
              ? author.title === "Editor-in-chief"
                ? t.editorInChief
                : t.contributingWriter
              : author.role === "admin"
                ? t.editorInChief
                : t.contributingWriter}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">{tx(author.bio ?? "")}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Link href={`/author/${author.username}`} className="text-xs font-semibold text-brand hover:underline">
              {t.viewAllArticles}
            </Link>
            {author.website ? (
              <a
                href={author.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-brand"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" /> {t.website}
              </a>
            ) : null}
            {author.twitter ? (
              <a
                href={author.twitter}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-brand"
              >
                <AtSign className="h-3.5 w-3.5" aria-hidden="true" /> Twitter
              </a>
            ) : null}
            {author.linkedin ? (
              <a
                href={author.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-brand"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> LinkedIn
              </a>
            ) : null}
            {author.instagram ? (
              <a
                href={author.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-brand"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Instagram
              </a>
            ) : null}
            {author.facebook ? (
              <a
                href={author.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-brand"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Facebook
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
