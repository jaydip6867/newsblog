import { Navigate, Outlet } from "react-router-dom";
import { CheckCircle2, Clock, FileText, Users } from "lucide-react";
import { AdminCategoriesManager } from "@/components/panel/AdminCategoriesManager";
import { AdminMediaManager } from "@/components/panel/AdminMediaManager";
import { AdminMessagesInbox } from "@/components/panel/AdminMessagesInbox";
import { AdminPagesManager } from "@/components/panel/AdminPagesManager";
import { AdminPostsManager } from "@/components/panel/AdminPostsManager";
import { AdminSettingsManager } from "@/components/panel/AdminSettingsManager";
import { AdminUsersManager } from "@/components/panel/AdminUsersManager";
import { AuthForm } from "@/components/panel/AuthForm";
import { KpiCard } from "@/components/panel/KpiCard";
import { PanelShell } from "@/components/panel/PanelShell";
import { useCatalog } from "@/context/CatalogContext";

export function AdminLoginPage() {
  const { user, loading } = useCatalog();
  if (loading) return <div className="p-10 text-center text-sm text-muted">Loading…</div>;
  if (user?.role === "admin") return <Navigate to="/admin/dashboard" replace />;
  return <AuthForm mode="login" panel="admin" />;
}

export function AdminLayout() {
  const { catalog, user, loading } = useCatalog();
  if (loading) return <div className="p-10 text-center text-sm text-muted">Loading…</div>;
  if (!user || user.role !== "admin") return <Navigate to="/admin/login" replace />;
  if (!catalog) return null;
  return (
    <PanelShell role="admin" user={user}>
      <Outlet />
    </PanelShell>
  );
}

export function AdminDashboardPage() {
  const { catalog } = useCatalog();
  if (!catalog) return null;
  const published = catalog.posts.filter((p) => p.status === "published").length;
  const pending = catalog.posts.filter((p) => p.status === "pending").length;
  const writers = catalog.users.filter((u) => u.role === "writer").length;

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">Editorial desk</p>
        <h1 className="mt-1 font-serif text-2xl text-ink">Admin overview</h1>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total posts" value={catalog.posts.length} icon={FileText} />
        <KpiCard label="Published" value={published} icon={CheckCircle2} />
        <KpiCard label="Pending review" value={pending} icon={Clock} />
        <KpiCard label="Writers" value={writers} icon={Users} />
      </div>
      <AdminPostsManager posts={catalog.posts} />
    </div>
  );
}

export function AdminPostsPage() {
  const { catalog } = useCatalog();
  if (!catalog) return null;
  return <AdminPostsManager posts={catalog.posts} />;
}

export function AdminCategoriesPage() {
  const { catalog } = useCatalog();
  if (!catalog) return null;
  return (
    <AdminCategoriesManager
      categories={catalog.categories}
      tags={catalog.tags}
      posts={catalog.posts}
    />
  );
}

export function AdminUsersPage() {
  const { catalog } = useCatalog();
  if (!catalog) return null;
  return <AdminUsersManager users={catalog.users} />;
}

export function AdminMediaPage() {
  const { catalog } = useCatalog();
  if (!catalog) return null;
  return <AdminMediaManager media={catalog.media} />;
}

export function AdminMessagesPage() {
  const { catalog } = useCatalog();
  if (!catalog) return null;
  return <AdminMessagesInbox messages={catalog.messages} />;
}

export function AdminPagesPage() {
  const { catalog } = useCatalog();
  if (!catalog) return null;
  return <AdminPagesManager pages={catalog.pages} />;
}

export function AdminSettingsPage() {
  const { catalog } = useCatalog();
  if (!catalog) return null;
  return <AdminSettingsManager settings={catalog.settings} />;
}
