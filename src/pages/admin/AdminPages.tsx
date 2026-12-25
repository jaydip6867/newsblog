import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation, useSearchParams } from "react-router-dom";
import { CheckCircle2, Clock, Eye, FileText, Users } from "lucide-react";
import { AdminActivityLog } from "@/components/admin/AdminActivityLog";
import { AdminCategoriesManager } from "@/components/admin/AdminCategoriesManager";
import { AdminCurationManager } from "@/components/admin/AdminCurationManager";
import { AdminMediaManager } from "@/components/panel/AdminMediaManager";
import { AdminMessagesInbox } from "@/components/admin/AdminMessagesInbox";
import { AdminPagesManager } from "@/components/admin/AdminPagesManager";
import { AdminPostsManager } from "@/components/admin/AdminPostsManager";
import { AdminSettingsManager } from "@/components/admin/AdminSettingsManager";
import { AdminSubscribersManager } from "@/components/admin/AdminSubscribersManager";
import { AdminUsersManager } from "@/components/admin/AdminUsersManager";
import { AuthForm } from "@/components/panel/AuthForm";
import { KpiCard } from "@/components/panel/KpiCard";
import { NotificationsView } from "@/components/panel/NotificationsView";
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
  const totalViews = catalog.posts.reduce((sum, p) => sum + (p.views ?? 0), 0);

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">Editorial desk</p>
        <h1 className="mt-1 font-serif text-2xl text-ink">Admin overview</h1>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
        <KpiCard label="Total posts" value={catalog.posts.length} icon={FileText} />
        <KpiCard label="Published" value={published} icon={CheckCircle2} />
        <KpiCard label="Pending review" value={pending} icon={Clock} />
        <KpiCard label="Writers" value={writers} icon={Users} />
        <div className="col-span-2 md:col-span-1">
          <KpiCard label="Total views" value={totalViews.toLocaleString()} icon={Eye} />
        </div>
      </div>
      <AdminPostsManager posts={catalog.posts} />
    </div>
  );
}

export function AdminPostsPage() {
  const { catalog, refresh } = useCatalog();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const rawReview = Number(searchParams.get("review"));
  const initialReviewId = Number.isFinite(rawReview) && rawReview > 0 ? rawReview : undefined;
  const initialNotice = (location.state as { notice?: string } | null)?.notice ?? "";
  const [notice, setNotice] = useState(initialNotice);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (initialNotice) setNotice(initialNotice);
  }, [initialNotice]);

  if (!catalog) return null;
  return (
    <div className="space-y-4">
      {notice ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}
      <AdminPostsManager
        key={initialReviewId ?? "posts"}
        posts={catalog.posts}
        initialReviewId={initialReviewId}
      />
    </div>
  );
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

export function AdminActivityPage() {
  return <AdminActivityLog />;
}

export function AdminSubscribersPage() {
  return <AdminSubscribersManager />;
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

export function AdminCurationPage() {
  const { catalog } = useCatalog();
  if (!catalog) return null;
  return (
    <AdminCurationManager
      settings={catalog.settings}
      categories={catalog.categories}
      posts={catalog.posts}
    />
  );
}

export function AdminNotificationsPage() {
  const { user } = useCatalog();
  if (!user) return null;
  return <NotificationsView role="admin" user={user} />;
}
