import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ContactForm } from "@/components/ui/ContactForm";
import { LegalPage } from "@/components/ui/LegalPage";
import { StaticPage } from "@/components/ui/StaticPage";
import { useCatalog } from "@/context/CatalogContext";
import { Link } from "@/lib/next-compat";

export function AboutPage() {
  const { catalog } = useCatalog();
  if (!catalog) return null;
  const page = catalog.pages.find((p) => p.slug === "about");
  const writers = catalog.users.filter((u) => u.status === "active");

  return (
    <div>
      {page ? <StaticPage page={page} /> : null}
      <section className="shell pb-12 pt-4">
        <h2 className="font-serif text-2xl text-ink">Editorial team &amp; writers</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {writers.map((writer) => (
            <Link key={writer.id} href={`/author/${writer.username}`} className="card card-hover p-5">
              <div className="flex items-center gap-3">
                <img
                  src={writer.avatar ?? "/images/author-elena.webp"}
                  alt={writer.name}
                  className="h-12 w-12 rounded-full object-cover"
                />
                <div>
                  <div className="font-display font-bold text-ink">{writer.name}</div>
                  <div className="text-xs text-muted capitalize">{writer.role}</div>
                </div>
              </div>
              {writer.bio ? <p className="mt-3 line-clamp-2 text-sm text-muted">{writer.bio}</p> : null}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export function ContactPage() {
  const { catalog } = useCatalog();
  if (!catalog) return null;
  const page = catalog.pages.find((p) => p.slug === "contact");

  return (
    <div className="shell py-8">
      <Breadcrumbs items={[{ label: "Contact" }]} />
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="eyebrow">Contact the desk</p>
          <h1 className="mt-2 font-serif text-3xl text-ink sm:text-4xl">
            {page?.title ?? "Get in touch"}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {page?.description ??
              "Send pitches, corrections, advertising enquiries or general feedback directly to the editorial desk."}
          </p>
        </div>
        <div className="card p-6">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}

export function LegalRoutePage({ slug }: { slug: string; eyebrow?: string }) {
  return <LegalPage slug={slug} />;
}

export function NotFoundPage() {
  return (
    <div className="shell py-20 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 font-serif text-3xl text-ink">Page not found</h1>
      <p className="mt-2 text-sm text-muted">
        The page you are looking for may have moved or been unpublished.
      </p>
      <Link href="/" className="btn btn-primary mt-6">
        Back to homepage
      </Link>
    </div>
  );
}
