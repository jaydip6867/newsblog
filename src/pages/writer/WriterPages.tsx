import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation, useSearchParams } from "react-router-dom";
import { CheckCircle2, Clock, Eye, FileText, PenLine } from "lucide-react";
import { AdminMediaManager } from "@/components/panel/AdminMediaManager";
import { AuthForm } from "@/components/panel/AuthForm";
import { KpiCard } from "@/components/panel/KpiCard";
import { NotificationsView } from "@/components/panel/NotificationsView";
import { PanelShell } from "@/components/panel/PanelShell";
import { PostEditor } from "@/components/writer/PostEditor";
import { ProfileForm } from "@/components/panel/ProfileForm";
import { WriterPostsTable } from "@/components/writer/WriterPostsTable";
import { useCatalog } from "@/context/CatalogContext";
import { Link } from "@/lib/next-compat";

function usePanelUser() {
  const { user } = useCatalog();
  return user;
}

export function WriterLoginPage() {
  const { user, loading } = useCatalog();
  if (loading) return <div className="p-10 text-center text-sm text-muted">Loading…</div>;
  if (user?.role === "writer") {
    return (
      <Navigate
        to={user.emailVerified === false ? "/writer/verify-email" : "/writer/dashboard"}
        replace
      />
    );
  }
  return <AuthForm mode="login" panel="writer" />;
}

export function WriterSignupPage() {
  const { user, loading } = useCatalog();
  if (loading) return <div className="p-10 text-center text-sm text-muted">Loading…</div>;
  if (user?.role === "writer") {
    return (
      <Navigate
        to={user.emailVerified === false ? "/writer/verify-email" : "/writer/dashboard"}
        replace
      />
    );
  }
  return <AuthForm mode="signup" panel="writer" />;
}

export function WriterLayout() {
  const { catalog, user, loading } = useCatalog();
  if (loading) return <div className="p-10 text-center text-sm text-muted">Loading…</div>;
  if (!user || user.role !== "writer") return <Navigate to="/writer/login" replace />;
  if (user.emailVerified === false) return <Navigate to="/writer/verify-email" replace />;
  if (!catalog) return null;
  return (
    <PanelShell role="writer" user={user}>
      <Outlet />
    </PanelShell>
  );
}

export function WriterDashboardPage() {
  const { catalog } = useCatalog();
  const user = usePanelUser();
  if (!catalog || !user) return null;
  const mine = catalog.posts.filter((p) => p.author.id === user.id);
  const published = mine.filter((p) => p.status === "published").length;
  const pending = mine.filter((p) => p.status === "pending").length;
  const reads = mine.reduce((sum, p) => sum + p.views, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">Writer workspace</p>
          <h1 className="mt-1 font-serif text-2xl text-ink">Welcome back, {user.name.split(" ")[0]}</h1>
        </div>
        <Link href="/writer/editor" className="btn btn-primary">
          <PenLine className="h-4 w-4" aria-hidden="true" />
          New article
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total posts" value={mine.length} icon={FileText} />
        <KpiCard label="Published" value={published} icon={CheckCircle2} />
        <KpiCard label="In review" value={pending} icon={Clock} />
        <KpiCard label="Total reads" value={reads.toLocaleString()} icon={Eye} />
      </div>
      <div>
        <h2 className="mb-4 font-serif text-xl text-ink">Recent articles</h2>
        <WriterPostsTable posts={mine.slice(0, 6)} />
      </div>
    </div>
  );
}

export function WriterPostsPage() {
  const { catalog, refresh } = useCatalog();
  const user = usePanelUser();
  const location = useLocation();
  const initialNotice = (location.state as { notice?: string } | null)?.notice ?? "";
  const [notice, setNotice] = useState(initialNotice);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (initialNotice) setNotice(initialNotice);
  }, [initialNotice]);

  if (!catalog || !user) return null;
  const mine = catalog.posts.filter((p) => p.author.id === user.id);
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="eyebrow">Your archive</p>
          <h1 className="mt-1 font-serif text-2xl text-ink">My posts</h1>
        </div>
        <Link href="/writer/editor" className="btn btn-primary">
          New article
        </Link>
      </div>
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
      <WriterPostsTable posts={mine} showFilters />
    </div>
  );
}

export function WriterEditorPage() {
  const [searchParams] = useSearchParams();
  const { catalog } = useCatalog();
  const user = usePanelUser();
  if (!catalog || !user) return null;
  const rawId = searchParams.get("post") ?? searchParams.get("id");
  const editId = rawId ? Number(rawId) : NaN;
  const initialPost = Number.isFinite(editId)
    ? catalog.posts.find((p) => p.id === editId) ?? null
    : null;
  return (
    <PostEditor
      key={initialPost?.id ?? "new"}
      post={initialPost}
      userId={user.id}
      categories={catalog.categories}
      tags={catalog.tags}
      media={catalog.media}
    />
  );
}

export function WriterMediaPage() {
  const { catalog } = useCatalog();
  const user = usePanelUser();
  if (!catalog || !user) return null;
  return <AdminMediaManager media={catalog.media} />;
}

export function WriterProfilePage() {
  const user = usePanelUser();
  if (!user) return null;
  return <ProfileForm user={user} />;
}

export function WriterNotificationsPage() {
  const user = usePanelUser();
  if (!user) return null;
  return <NotificationsView role="writer" user={user} />;
}
