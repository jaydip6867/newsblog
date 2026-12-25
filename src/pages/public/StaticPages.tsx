import { NotificationsView } from "@/components/panel/NotificationsView";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { ContactForm } from "@/components/forms/ContactForm";
import { LegalPage } from "@/components/ui/LegalPage";
import { StaticPage } from "@/components/ui/StaticPage";
import { useCatalog } from "@/context/CatalogContext";
import { useLanguage } from "@/context/LanguageContext";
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
  const { user } = useCatalog();
  usePageSeo({
    title: "Notifications",
    description: "Personal notifications on Meridian Press.",
  });
  if (user) {
    return (
      <div className="shell py-8">
        <NotificationsView role={user.role === "admin" ? "admin" : "writer"} user={user} />
      </div>
    );
  }

  return (
    <div className="shell py-12">
      <div className="card mx-auto max-w-md p-8 text-center">
        <p className="eyebrow">Account required</p>
        <h1 className="mt-2 font-serif text-2xl text-ink">Sign in to view notifications</h1>
        <p className="mt-2 text-sm text-muted">
          Notifications are available only for signed-in writer and administrator accounts.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link href="/writer/login" className="btn btn-primary cursor-pointer text-xs">
            Writer login
          </Link>
          <Link href="/admin/login" className="btn btn-secondary cursor-pointer text-xs">
            Admin login
          </Link>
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
