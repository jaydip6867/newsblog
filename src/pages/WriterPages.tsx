import { Outlet, useSearchParams } from "react-router-dom";
import { CheckCircle2, Clock, Eye, FileText, PenLine } from "lucide-react";
import { AuthForm } from "@/components/panel/AuthForm";
import { KpiCard } from "@/components/panel/KpiCard";
import { PanelShell } from "@/components/panel/PanelShell";
import { PostEditor } from "@/components/panel/PostEditor";
import { ProfileForm } from "@/components/panel/ProfileForm";
import { WriterPostsTable } from "@/components/panel/WriterPostsTable";
import { useCatalog } from "@/context/CatalogContext";
import { Link } from "@/lib/next-compat";

function usePanelUser(role: "admin" | "writer") {
  const { catalog, user } = useCatalog();
  if (!catalog) return null;
  if (user && (role === "admin" ? user.role === "admin" : true)) return user;
  return (
    catalog.users.find((u) => u.role === role && u.status === "active") ??
    catalog.users.find((u) => u.status === "active") ??
    null
  );
}

export function WriterLoginPage() {
  return <AuthForm mode="login" />;
}

export function WriterSignupPage() {
  return <AuthForm mode="signup" />;
}

export function WriterLayout() {
  const { catalog, loading } = useCatalog();
  const user = usePanelUser("writer");
  if (loading && !catalog) return <div className="p-10 text-center text-sm text-muted">Loading…</div>;
  if (!catalog || !user) return null;
  return (
    <PanelShell role="writer" user={user}>
      <Outlet />
    </PanelShell>
  );
}

export function WriterDashboardPage() {
  const { catalog } = useCatalog();
  const user = usePanelUser("writer");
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
  const { catalog } = useCatalog();
  const user = usePanelUser("writer");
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
      <WriterPostsTable posts={mine} />
    </div>
  );
}

export function WriterEditorPage() {
  const [searchParams] = useSearchParams();
  const { catalog } = useCatalog();
  const user = usePanelUser("writer");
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

export function WriterProfilePage() {
  const user = usePanelUser("writer");
  if (!user) return null;
  return <ProfileForm user={user} />;
}
