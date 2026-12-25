import { TrendingUp } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { Link } from "@/lib/next-compat";
import type { PostCard } from "@/lib/types";
import { AdSlot } from "@/components/ui/AdSlot";

export function Sidebar({
  posts,
  adCode,
  title,
  children,
}: {
  posts: PostCard[];
  adCode?: string;
  title?: string;
  children?: React.ReactNode;
}) {
  const { t, tx } = useLanguage();
  return (
    <aside className="min-w-0 space-y-8" aria-label="Sidebar">
      <section className="card p-5">
        <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
          <TrendingUp className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
          {title ?? t.trendingThisWeek}
        </h2>
        <ol className="mt-4 space-y-4">
          {posts.map((post, index) => (
            <li key={post.id} className="flex gap-3">
              <span
                aria-hidden="true"
                className="font-serif text-2xl leading-none text-slate-300"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold leading-snug text-ink">
                  <Link href={`/blog/${post.slug}`} className="hover:text-brand hover:underline">
                    {tx(post.title)}
                  </Link>
                </h3>
                <p className="mt-1 text-[11px] text-slate-500">
                  {post.author.name} · {post.views.toLocaleString()} {t.reads}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <AdSlot variant="sidebar" code={adCode} />
      {children}
    </aside>
  );
}
