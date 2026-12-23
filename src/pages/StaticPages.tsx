import { NotificationsView } from "@/components/panel/NotificationsView";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ContactForm } from "@/components/ui/ContactForm";
import { LegalPage } from "@/components/ui/LegalPage";
import { StaticPage } from "@/components/ui/StaticPage";
import { useCatalog } from "@/context/CatalogContext";
import { useLanguage } from "@/context/LanguageContext";
import { getPublishedPostsFromCatalog } from "@/lib/catalog-helpers";
import { formatDate } from "@/lib/content";
import { Link } from "@/lib/next-compat";
import { usePageSeo } from "@/lib/seo";

export function AboutPage() {
  const { catalog } = useCatalog();
  const { t, tx } = useLanguage();
  usePageSeo({
    title: "About",
    description: "Learn about Meridian Press, our editorial standards, and our contributing writers.",
  });
  if (!catalog) return null;
  const page = catalog.pages.find((p) => p.slug === "about");
  const writers = catalog.users.filter((u) => !u.status || u.status === "active");

  return (
    <div>
      {page ? (
        <StaticPage page={page} />
      ) : (
        <section className="shell pb-4 pt-8">
          <Breadcrumbs items={[{ label: t.about }]} />
          <p className="eyebrow mt-6">Meridian Press</p>
          <h1 className="mt-2 font-serif text-3xl leading-tight text-ink sm:text-4xl">
            {tx("About Meridian Press")}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
            {tx("An independent publication dedicated to clear, practical writing about technology, business, lifestyle and personal ideas.")}
          </p>
        </section>
      )}
      <section className="shell pb-12 pt-4">
        <h2 className="font-serif text-2xl text-ink">{t.editorialTeam}</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {writers.map((writer) => (
            <Link key={writer.id} href={`/author/${writer.username}`} className="card card-hover p-5">
              <div className="flex items-center gap-3">
                <img
                  src={writer.avatar ?? "/images/author-elena.webp"}
                  alt={writer.name}
                  loading="lazy"
                  className="h-12 w-12 rounded-full object-cover"
                />
                <div className="min-w-0">
                  <div className="font-display font-bold text-ink">{writer.name}</div>
                  <div className="text-xs text-muted capitalize">
                    {writer.title === "Editor-in-chief" || writer.role === "admin"
                      ? t.editorInChief
                      : t.contributingWriter}
                  </div>
                </div>
              </div>
              {writer.bio ? <p className="mt-3 line-clamp-2 text-sm text-muted">{tx(writer.bio)}</p> : null}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export function ContactPage() {
  const { catalog } = useCatalog();
  const { t, tx } = useLanguage();
  usePageSeo({
    title: "Contact",
    description: "Contact the Meridian Press editorial desk with pitches, corrections, or inquiries.",
  });
  if (!catalog) return null;
  const page = catalog.pages.find((p) => p.slug === "contact");

  return (
    <div className="shell py-8">
      <Breadcrumbs items={[{ label: t.contact }]} />
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-5 lg:sticky lg:top-24">
          <div>
            <p className="eyebrow">{t.contactDesk}</p>
            <h1 className="mt-2 font-serif text-3xl text-ink sm:text-4xl">
              {page?.title ? tx(page.title) : t.getInTouch}
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
              {page?.description ? tx(page.description) : t.contactDesc}
            </p>
          </div>
          <div className="card space-y-3 p-5 text-sm">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Response time</p>
              <p className="mt-0.5 text-ink">{t.replyNote}</p>
            </div>
            <div className="border-t border-line pt-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Editorial hours</p>
              <p className="mt-0.5 text-muted">Monday – Friday · 9:00 AM – 6:00 PM IST</p>
            </div>
          </div>
        </div>
        <ContactForm />
      </div>
    </div>
  );
}

export function LegalRoutePage({ slug }: { slug: string; eyebrow?: string }) {
  return <LegalPage slug={slug} />;
}

export function NotificationsPage() {
  const { catalog, user } = useCatalog();
  usePageSeo({
    title: "Notifications",
    description: "Latest published blogs and personal notifications on Meridian Press.",
  });
  if (user) {
    return (
      <div className="shell py-8">
        <NotificationsView role={user.role === "admin" ? "admin" : "writer"} user={user} />
      </div>
    );
  }
  const publicAlerts = (catalog?.notifications ?? []).filter((n) => n.audience === "all");
  const alertHrefs = new Set(publicAlerts.map((n) => n.href));
  const latest = catalog
    ? getPublishedPostsFromCatalog(catalog)
        .filter((post) => !alertHrefs.has(`/blog/${post.slug}`))
        .slice(0, 6)
    : [];
  const fmt = (iso: string) =>
    new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });

  return (
    <div className="shell py-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">Updates</p>
            <h1 className="mt-1 font-serif text-3xl text-ink">Notifications</h1>
            <p className="mt-1 text-sm text-muted">
              Latest published blogs and updates. Sign in for your personal alerts.
            </p>
          </div>
          <Link href="/writer/login" className="btn btn-primary cursor-pointer text-xs">
            Sign in
          </Link>
        </div>
        <div className="card divide-y divide-line overflow-hidden">
          {publicAlerts.map((alert) => (
            <Link
              key={alert.id}
              href={alert.href}
              className="block p-4 transition hover:bg-slate-50"
            >
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  New blog
                </span>
                <span>{fmt(alert.createdAt)}</span>
              </div>
              <p className="mt-1 text-sm font-semibold text-ink">{alert.title}</p>
              <p className="mt-0.5 line-clamp-2 text-xs text-muted">{alert.description}</p>
            </Link>
          ))}
          {latest.map((post) => (
            <Link
              key={post.id}
              href={`/blog/${post.slug}`}
              className="block p-4 transition hover:bg-slate-50"
            >
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  New article
                </span>
                <span>{fmt(post.publishedAt ?? post.updatedAt)}</span>
              </div>
              <p className="mt-1 text-sm font-semibold text-ink">{post.title}</p>
              <p className="mt-0.5 line-clamp-2 text-xs text-muted">{post.excerpt}</p>
            </Link>
          ))}
          {!publicAlerts.length && !latest.length ? (
            <p className="p-8 text-center text-sm text-slate-500">No updates yet.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  const { t } = useLanguage();
  return (
    <div className="shell py-20 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 font-serif text-3xl text-ink">{t.pageNotFound}</h1>
      <p className="mt-2 text-sm text-muted">
        {t.pageNotFoundDesc}
      </p>
      <Link href="/" className="btn btn-primary mt-6">
        {t.backToHome}
      </Link>
    </div>
  );
}
