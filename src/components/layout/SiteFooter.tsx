import { Link } from "@/lib/next-compat";
import { useLanguage } from "@/context/LanguageContext";
import type { CategoryItem } from "@/lib/types";
import { AdSlot } from "@/components/ui/AdSlot";

export function SiteFooter({ categories }: { categories: CategoryItem[] }) {
  const { t, tx } = useLanguage();
  const parents = categories.filter((category) => !category.parentId);
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16">
      <div className="shell pb-8">
        <AdSlot variant="footer" />
      </div>

      <div className="bg-ink pb-8 pt-12 text-slate-300">
        <div className="shell">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
            <div>
              <Link
                href="/"
                className="mb-3 inline-flex items-center gap-2.5 font-display text-[1.2rem] font-bold text-white"
              >
                <span className="brand-badge-gradient grid h-[34px] w-[34px] place-items-center rounded-lg font-display text-[1.05rem] font-bold text-white">
                  MP
                </span>
                <span>Meridian Press</span>
              </Link>
              <p className="m-0 max-w-[340px] text-[0.9rem] leading-relaxed text-slate-400">
                {t.footerDesc}
              </p>
            </div>

            <nav aria-label="Sections">
              <h2 className="mt-0 mb-3 font-display text-[0.95rem] font-bold text-white">
                {t.sections}
              </h2>
              <ul className="space-y-0.5 sm:space-y-1.5">
                {parents.map((parent) => (
                  <li key={parent.id}>
                    <Link
                      href={`/category/${parent.slug}`}
                      className="block py-2 text-[0.9rem] text-slate-400 transition-colors hover:text-white sm:py-0"
                    >
                      {tx(parent.name)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Compliance and info">
              <h2 className="mt-0 mb-3 font-display text-[0.95rem] font-bold text-white">
                {t.complianceInfo}
              </h2>
              <ul className="space-y-0.5 text-[0.9rem] sm:space-y-1.5">
                <li>
                  <Link href="/about" className="block py-2 text-slate-400 transition-colors hover:text-white sm:py-0">
                    {t.aboutUs}
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="block py-2 text-slate-400 transition-colors hover:text-white sm:py-0">
                    {t.contactUs}
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="block py-2 text-slate-400 transition-colors hover:text-white sm:py-0">
                    {t.privacyPolicy}
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="block py-2 text-slate-400 transition-colors hover:text-white sm:py-0">
                    {t.terms}
                  </Link>
                </li>
                <li>
                  <Link href="/disclaimer" className="block py-2 text-slate-400 transition-colors hover:text-white sm:py-0">
                    {t.disclaimer}
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="Platform and SEO">
              <h2 className="mt-0 mb-3 font-display text-[0.95rem] font-bold text-white">
                {t.platformSeo}
              </h2>
              <ul className="space-y-0.5 text-[0.9rem] sm:space-y-1.5">
                <li>
                  <Link href="/writer" className="block py-2 text-slate-400 transition-colors hover:text-white sm:py-0">
                    {t.writerPanel}
                  </Link>
                </li>
                <li>
                  <Link href="/admin" className="block py-2 text-slate-400 transition-colors hover:text-white sm:py-0">
                    {t.adminPanel}
                  </Link>
                </li>
                <li>
                  <Link href="/sitemap.xml" className="block py-2 text-slate-400 transition-colors hover:text-white sm:py-0">
                    {t.dynamicSitemap}
                  </Link>
                </li>
                <li>
                  <Link href="/robots.txt" className="block py-2 text-slate-400 transition-colors hover:text-white sm:py-0">
                    {t.robotsTxt}
                  </Link>
                </li>
              </ul>
            </nav>
          </div>

          <div className="mt-8 flex flex-col items-center justify-center gap-2 border-t border-slate-800 pt-5 text-center text-[0.84rem] text-slate-500 sm:flex-row sm:justify-between sm:text-left">
            <span>© {year} Meridian Press. {t.allRightsReserved}</span>
            <span>hello@meridian.press</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
