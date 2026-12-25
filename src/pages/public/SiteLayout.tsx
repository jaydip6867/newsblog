import { Outlet } from "react-router-dom";
import { AdSlot } from "@/components/ui/AdSlot";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { useCatalog } from "@/context/CatalogContext";
import { getPublishedPostsFromCatalog } from "@/lib/catalog-helpers";

export function SiteLayout() {
  const { catalog, user, loading, error } = useCatalog();

  if (loading && !catalog) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-muted">
        Loading Meridian Press…
      </div>
    );
  }

  if (error && !catalog) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6 text-center">
        <div className="card max-w-md p-6">
          <h1 className="font-display text-lg font-bold text-ink">Unable to load publication</h1>
          <p className="mt-2 text-sm text-muted">{error}</p>
        </div>
      </div>
    );
  }

  if (!catalog) return null;

  const parents = catalog.categories.filter((category) => !category.parentId);
  const childrenByParent = Object.fromEntries(
    parents.map((parent) => [
      parent.slug,
      catalog.categories.filter((category) => category.parentId === parent.id),
    ]),
  );
  const posts = getPublishedPostsFromCatalog(catalog);
  const latestBrief = posts[0] ? { title: posts[0].title, slug: posts[0].slug } : null;
  const settings = catalog.settings;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader
        parents={parents}
        childrenByParent={childrenByParent}
        user={user}
        latestBrief={latestBrief}
      />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <div className="shell py-4">
          <AdSlot
            variant="header"
            code={settings.ad_header_enabled === "true" ? settings.ad_header_code : ""}
          />
        </div>
        <Outlet />
      </main>
      <SiteFooter categories={catalog.categories} />
    </div>
  );
}
