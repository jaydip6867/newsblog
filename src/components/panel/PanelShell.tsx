"use client";

import { Link } from "@/lib/next-compat";
import { usePathname, useRouter } from "@/lib/next-compat";
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import {
  Activity,
  Bell,
  ExternalLink,
  FileText,
  FolderTree,
  Image,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Mail,
  Menu,
  Newspaper,
  Settings,
  SquarePen,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useCatalog } from "@/context/CatalogContext";
import { apiFetch } from "@/lib/api";
import { buildPanelNotifications, loadReadNotifIds } from "@/lib/notifications";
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
    { label: "Homepage & featured", href: "/admin/featured", icon: LayoutTemplate },
    { label: "Writers", href: "/admin/users", icon: Users },
    { label: "Categories & tags", href: "/admin/categories", icon: FolderTree },
    { label: "Pages", href: "/admin/pages", icon: Newspaper },
    { label: "SEO & AdSense", href: "/admin/settings", icon: Settings },
    { label: "Media library", href: "/admin/media", icon: Image },
    { label: "Messages", href: "/admin/messages", icon: Inbox },
    { label: "Subscribers", href: "/admin/subscribers", icon: Mail },
    { label: "Activity log", href: "/admin/activity", icon: Activity },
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
      className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-white px-2.5 text-xs font-semibold text-red-600 transition hover:border-red-200 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
    >
      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}

function ProfileMenu({
  role,
  user,
}: {
  role: "admin" | "writer";
  user: UserListItem;
}) {
  const router = useRouter();
  const { refresh } = useCatalog();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDocClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function logout() {
    setBusy(true);
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
      await refresh();
      setOpen(false);
      router.push(role === "admin" ? "/admin/login" : "/writer/login");
    } finally {
      setBusy(false);
    }
  }

  const dashboardHref = role === "admin" ? "/admin/dashboard" : "/writer/dashboard";

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open profile menu"
        className="flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-line transition hover:ring-2 hover:ring-brand/25 focus:outline-none focus:ring-2 focus:ring-brand/40"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={user.avatar || "/images/author-elena.webp"}
          alt={user.name}
          onError={(e) => {
            e.currentTarget.src = "/images/author-elena.webp";
          }}
          width={600}
          height={900}
          className="h-full w-full object-cover"
        />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl border border-line bg-white py-1.5 shadow-[0_12px_30px_rgba(15,23,42,0.12)]"
        >
          <div className="border-b border-line px-3.5 py-2">
            <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
            <p className="truncate text-[11px] text-slate-500">{user.email || `${role} account`}</p>
          </div>
          <Link
            href={dashboardHref}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-slate-50 hover:text-brand"
          >
            <LayoutDashboard className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            Dashboard
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={logout}
            disabled={busy}
            className="flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2 text-left text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {busy ? "Signing out…" : "Sign out"}
          </button>
        </div>
      ) : null}
    </div>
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

const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
const LAST_ACTIVE_KEY = "meridian_last_active";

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
  const navigate = useNavigate();
  const { catalog, refresh } = useCatalog();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadNotifIds(user.id));

  useEffect(() => {
    const syncRead = () => setReadIds(loadReadNotifIds(user.id));
    syncRead();
    window.addEventListener("meridian:notifications-updated", syncRead);
    window.addEventListener("storage", syncRead);
    return () => {
      window.removeEventListener("meridian:notifications-updated", syncRead);
      window.removeEventListener("storage", syncRead);
    };
  }, [user.id]);

  const unreadNotifCount = buildPanelNotifications(role, catalog, user).filter(
    (item) => !readIds.has(item.id),
  ).length;
  const notifHref = role === "admin" ? "/admin/notifications" : "/writer/notifications";

  useEffect(() => {
    const touch = () => {
      try {
        window.localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
      } catch {}
    };
    const existing = Number(window.localStorage.getItem(LAST_ACTIVE_KEY) || "0");
    if (!existing) touch();

    const events = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "click"];
    events.forEach((evt) => window.addEventListener(evt, touch, { passive: true }));

    let expiring = false;
    const interval = window.setInterval(async () => {
      if (expiring) return;
      const last = Number(window.localStorage.getItem(LAST_ACTIVE_KEY) || String(Date.now()));
      if (Date.now() - last >= IDLE_TIMEOUT_MS) {
        expiring = true;
        try {
          await apiFetch("/api/auth/logout", { method: "POST" });
          window.localStorage.removeItem(LAST_ACTIVE_KEY);
          await refresh();
        } finally {
          navigate(role === "admin" ? "/admin/login" : "/writer/login", {
            replace: true,
            state: {
              notice: "Your session expired after 30 minutes of inactivity. Please sign in again.",
            },
          });
        }
      }
    }, 15_000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, touch));
      window.clearInterval(interval);
    };
  }, [navigate, refresh, role]);
  const nav = NAV[role];
  const current = pathname.startsWith(notifHref)
    ? "Notifications"
    : (nav.find((item) => pathname.startsWith(item.href))?.label ?? "Overview");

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
            src={user.avatar || "/images/author-elena.webp"}
            alt=""
            onError={(e) => {
              e.currentTarget.src = "/images/author-elena.webp";
            }}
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
            target="_blank"
            rel="noopener noreferrer"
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
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary hidden h-9 text-xs sm:inline-flex"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                View site
              </Link>
              <Link
                href={notifHref}
                className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-line text-slate-500 transition hover:bg-slate-50 hover:text-ink"
                aria-label={unreadNotifCount > 0 ? `Notifications (${unreadNotifCount} unread)` : "Notifications"}
                title="Notifications"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadNotifCount > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-brand px-1 text-[9px] font-bold text-white">
                    {unreadNotifCount > 9 ? "9+" : unreadNotifCount}
                  </span>
                ) : null}
              </Link>
              <ProfileMenu role={role} user={user} />
            </div>
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
