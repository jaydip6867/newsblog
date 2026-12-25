import { Link } from "@/lib/next-compat";
import { Clock } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/content";
import { imageSize, responsiveImageProps } from "@/lib/image-dimensions";
import type { PostCard } from "@/lib/types";

type Variant = "hero" | "default" | "compact" | "list" | "opinion";

function Meta({ post, className }: { post: PostCard; className?: string }) {
  const { lang, t } = useLanguage();
  return (
    <div className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500", className)}>
      <time dateTime={post.publishedAt ?? undefined}>{formatDate(post.publishedAt, { lang })}</time>
      <span aria-hidden="true">·</span>
      <span className="inline-flex items-center gap-1">
        <Clock className="h-3 w-3" aria-hidden="true" />
        {post.readingTime} {t.minRead}
      </span>
    </div>
  );
}

function CategoryLink({ post, className }: { post: PostCard; className?: string }) {
  const { tx } = useLanguage();
  return (
    <Link
      href={`/category/${post.category.slug}`}
      className={cn("text-[11px] font-bold uppercase tracking-[0.14em] text-brand hover:text-brand-dark", className)}
    >
      {tx(post.category.name)}
    </Link>
  );
}

export function BlogCard({
  post,
  variant = "default",
  titleAs: TitleTag = "h3",
  className,
}: {
  post: PostCard;
  variant?: Variant;
  titleAs?: "h2" | "h3" | "h4";
  className?: string;
}) {
  const { lang, t, tx } = useLanguage();
  if (variant === "opinion") {
    return (
      <article className={cn("flex h-full flex-col rounded-xl border border-white/15 bg-white/5 p-6", className)}>
        <CategoryLink post={post} className="text-blue-300 hover:text-white" />
        <TitleTag className="mt-3 font-serif text-xl leading-snug text-white">
          <Link href={`/blog/${post.slug}`} className="hover:underline">
            {tx(post.title)}
          </Link>
        </TitleTag>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-300">{tx(post.excerpt)}</p>
        <div className="mt-auto pt-5 text-xs text-slate-400">
          {post.author.name} · {formatDate(post.publishedAt, { month: "short", year: "2-digit", lang })}
        </div>
      </article>
    );
  }

  if (variant === "compact") {
    const size = imageSize(post.image);
    return (
      <article className={cn("flex gap-3", className)}>
        {post.image ? (
          <Link href={`/blog/${post.slug}`} className="shrink-0 overflow-hidden rounded-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.image}
              alt={post.imageAlt ?? post.title}
              width={size?.width ?? 64}
              height={size?.height ?? 64}
              loading="lazy"
              className="h-16 w-16 rounded-lg object-cover transition-transform duration-300 hover:scale-105"
            />
          </Link>
        ) : null}
        <div className="min-w-0">
          <TitleTag className="text-sm font-semibold leading-snug text-ink">
            <Link href={`/blog/${post.slug}`} className="hover:text-brand hover:underline">
              {tx(post.title)}
            </Link>
          </TitleTag>
          <div className="mt-1 text-[11px] text-slate-500">
            {post.author.name} · {post.readingTime} {t.minRead}
          </div>
        </div>
      </article>
    );
  }

  if (variant === "list") {
    const size = imageSize(post.image);
    return (
      <article className={cn("flex flex-col gap-4 sm:flex-row", className)}>
        {post.image ? (
          <Link
            href={`/blog/${post.slug}`}
            className="relative block w-full shrink-0 overflow-hidden rounded-xl sm:w-48"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.image}
              alt={post.imageAlt ?? post.title}
              width={size?.width ?? 800}
              height={size?.height ?? 600}
              loading="lazy"
              className="aspect-[16/10] w-full object-cover transition-transform duration-300 hover:scale-105 sm:aspect-[4/3]"
            />
          </Link>
        ) : null}
        <div className="min-w-0 flex-1">
          <CategoryLink post={post} />
          <TitleTag className="mt-2 font-serif text-xl leading-snug text-ink">
            <Link href={`/blog/${post.slug}`} className="hover:text-brand hover:underline">
              {tx(post.title)}
            </Link>
          </TitleTag>
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{tx(post.excerpt)}</p>
          <Meta post={post} className="mt-3" />
        </div>
      </article>
    );
  }

  const isHero = variant === "hero";
  const size = imageSize(post.image);
  return (
    <article className={cn("card card-hover group flex h-full flex-col overflow-hidden", className)}>
      {post.image ? (
        <Link href={`/blog/${post.slug}`} className="block aspect-[16/9] overflow-hidden">
          <img
            src={post.image}
            {...responsiveImageProps(
              post.image,
              isHero ? "(max-width: 1024px) 100vw, 760px" : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px",
            )}
            alt={post.imageAlt ?? post.title}
            width={size?.width ?? 1200}
            height={size?.height ?? 675}
            loading={isHero ? "eager" : "lazy"}
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>
      ) : null}
      <div className="flex flex-1 flex-col p-[1.15rem]">
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {post.parentCategory ? (
            <Link
              href={`/category/${post.parentCategory.slug}`}
              className="badge-pill badge-neutral transition-colors hover:text-brand"
            >
              {tx(post.parentCategory.name)}
            </Link>
          ) : null}
          <Link
            href={`/category/${post.category.slug}`}
            className="badge-pill badge-primary transition-colors hover:bg-blue-100"
          >
            {tx(post.category.name)}
          </Link>
        </div>
        <TitleTag
          className={cn(
            "font-display font-bold leading-[1.35] text-ink transition-colors group-hover:text-brand",
            isHero ? "text-2xl sm:text-[28px]" : "text-[1.1rem]",
          )}
        >
          <Link href={`/blog/${post.slug}`}>{tx(post.title)}</Link>
        </TitleTag>
        <p className="mt-2 mb-4 line-clamp-3 flex-1 text-[0.9rem] leading-relaxed text-muted">
          {tx(post.excerpt)}
        </p>
        <div className="mt-auto flex items-center justify-between border-t border-line pt-3 text-[0.82rem] text-muted">
          <Link
            href={`/author/${post.author.username}`}
            className="flex items-center gap-2 font-medium text-ink transition-colors hover:text-brand"
          >
            <img
              src={post.author.avatar ?? "/images/author-elena.webp"}
              alt={post.author.name}
              width={26}
              height={26}
              loading="lazy"
              className="h-[26px] w-[26px] rounded-full object-cover"
            />
            <span>{post.author.name}</span>
          </Link>
          <span className="inline-flex items-center gap-1 text-muted">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {post.readingTime} {t.minRead}
          </span>
        </div>
      </div>
    </article>
  );
}
