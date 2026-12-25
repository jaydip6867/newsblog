import { useCatalog } from "@/context/CatalogContext";
import { NotFoundPage } from "@/pages/public/StaticPages";
import { StaticPage } from "./StaticPage";

export function LegalPage({ slug }: { slug: string }) {
  const { catalog } = useCatalog();
  if (!catalog) return null;
  const page = catalog.pages.find((p) => p.slug === slug);
  if (!page) return <NotFoundPage />;
  const settings = catalog.settings;
  return (
    <StaticPage
      page={page}
      adCodes={{
        sidebar: settings.ad_sidebar_enabled === "true" ? settings.ad_sidebar_code : "",
      }}
    />
  );
}
