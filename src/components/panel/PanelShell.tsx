"use client";

import { Link } from "@/lib/next-compat";
import { usePathname, useRouter } from "@/lib/next-compat";
import { useState, type ComponentType, type ReactNode } from "react";
import {
  Bell,
  ExternalLink,
  FileText,
  FolderTree,
  Image,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Settings,
  SquarePen,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import { apiFetch } from "@/lib/api";
import type { UserListItem } from "@/lib/types";

type Icon = ComponentType<{ className?: string }>;
type NavEntry = { label: string; href: string; icon: Icon };

const NAV: Record<"admin" | "writer", NavEntry[]> = {
  writer: [
    { label: "Dashboard", href: "/writer/dashboard", icon: LayoutDashboard },
    { label: "New post", href: "/writer/editor", icon: SquarePen },
    { label: "My posts", href: "/writer/posts", icon: FileText },
    { label: "My media", href: "/writer/media", icon: Image },
    { label: "Profile settings", href: "/writer/profile", icon: UserRound },
  ],
  admin: [
    { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
    { label: "Posts & approval", href: "/admin/posts", icon: FileText },
    { label: "Writers", href: "/admin/users", icon: Users },
    { label: "Categories & tags", href: "/admin/categories", icon: FolderTree },
    { label: "Pages", href: "/admin/pages", icon: Newspaper },
    { label: "SEO & AdSense", href: "/admin/settings", icon: Settings },
    { label: "Media library", href: "/admin/media", icon: Image },
    { label: "Messages", href: "/admin/messages", icon: Inbox },
  ],
};

function LogoutButton({ role }: { role: "admin" | "writer" }) {
  const router = useRouter();
  const { refresh } = useCatalog();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
      await refresh();
      router.push(role === "admin" ? "/admin/login" : "/writer/login");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={logout}
      disabled={busy}
      className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-white px-2.5 text-xs font-semibold text-red-600 transition hover:border-red-200 hover:bg-red-50 disabled:opacity-60"
    >
      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}

function NavLinks({
  role,
  pathname,
  onNavigate,
}: {
  role: "admin" | "writer";
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label={`${role} navigation`} className="space-y-1">
      {NAV[role].map((item) => {
        const active =
          pathname === item.href || (item.href === "/writer/editor" && pathname.startsWith(item.href));
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={
              active
                ? "flex items-center gap-2.5 rounded-lg bg-brand-soft px-3 py-2 text-sm font-semibold text-brand"
                : "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-slate-50 hover:text-ink"
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function PanelShell({
  role,
  user,
  children,
}: {
  role: "admin" | "writer";
  user: UserListItem;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const nav = NAV[role];
  const current = nav.find((item) => pathname.startsWith(item.href))?.label ?? "Overview";

  const sidebar = (
    <>
      <div className="flex h-16 items-center gap-2.5 border-b border-line px-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink font-serif text-lg text-white">
          M
        </span>
        <div>
          <p className="font-serif text-[15px] font-semibold leading-none text-ink">Meridian Press</p>
          <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            {role} panel
          </p>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        <NavLinks role={role} pathname={pathname} onNavigate={() => setMobileOpen(false)} />
      </div>
      <div className="border-t border-line p-3">
        <div className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={user.avatar ?? "/images/author-elena.webp"}
            alt=""
            width={600}
            height={900}
            className="h-9 w-9 rounded-full object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
            <p className="text-[11px] text-slate-500">{user.role} account</p>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold text-slate-500 hover:text-brand"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            View site
          </Link>
          <LogoutButton role={role} />
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-white lg:flex">
        {sidebar}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40"
            role="presentation"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebar}
          </div>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <p className="text-sm font-semibold text-ink">{current}</p>
              <p className="text-[11px] text-slate-500">
                {role === "admin" ? "Admin workspace" : "Writer workspace"}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <Link
                href="/"
                className="btn btn-secondary hidden h-9 text-xs sm:inline-flex"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                View site
              </Link>
              <button
                type="button"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line text-slate-500 hover:text-ink"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-brand" />
              </button>
              <Link href={role === "admin" ? "/admin/dashboard" : "/writer/dashboard"} className="flex items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={user.avatar ?? "/images/author-elena.webp"}
                  alt={user.name}
                  width={600}
                  height={900}
                  className="h-9 w-9 rounded-full border border-line object-cover"
                />
              </Link>
              <LogoutButton role={role} />
            </div>
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
