"use client";

import { Link } from "@/lib/next-compat";
import { usePathname } from "@/lib/next-compat";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Check, ChevronDown, FileText, Globe, LayoutDashboard, LogOut, Menu, PenLine, Search, ShieldCheck, X, Zap } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import { LANGUAGES, useLanguage } from "@/context/LanguageContext";
import { apiFetch } from "@/lib/api";
import { getPublishedPostsFromCatalog } from "@/lib/catalog-helpers";
import { buildPanelNotifications, loadReadNotifIds } from "@/lib/notifications";
import { getSearchSuggestions } from "@/lib/search";
import type { CategoryItem, UserListItem } from "@/lib/types";

type HeaderProps = {
  parents: CategoryItem[];
  childrenByParent: Record<string, CategoryItem[]>;
  user: UserListItem | null;
  latestBrief?: { title: string; slug: string } | null;
};

export function SiteHeader({ parents, childrenByParent, user, latestBrief }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState<number | null>(null);
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const { catalog, refresh } = useCatalog();
  const { lang, setLang, t, tx, translating } = useLanguage();
  const publishedPosts = useMemo(
    () => (catalog ? getPublishedPostsFromCatalog(catalog) : []),
    [catalog],
  );
  const searchSuggestions = useMemo(
    () => getSearchSuggestions(catalog, publishedPosts, query),
    [catalog, publishedPosts, query],
  );
  const [readNotifIds, setReadNotifIds] = useState<Set<string>>(() =>
    user ? loadReadNotifIds(user.id) : new Set(),
  );

  useEffect(() => {
    if (!user) return;
    const syncRead = () => setReadNotifIds(loadReadNotifIds(user.id));
    syncRead();
    window.addEventListener("meridian:notifications-updated", syncRead);
    window.addEventListener("storage", syncRead);
    return () => {
      window.removeEventListener("meridian:notifications-updated", syncRead);
      window.removeEventListener("storage", syncRead);
    };
  }, [user]);

  const unreadNotifCount = user
    ? buildPanelNotifications(user.role === "admin" ? "admin" : "writer", catalog, user).filter(
        (item) => !readNotifIds.has(item.id),
      ).length
    : 0;
  const notifHref =
    user?.role === "admin"
      ? "/admin/notifications"
      : user?.role === "writer"
        ? "/writer/notifications"
        : "/notifications";
  const pathname = usePathname();
  const navigate = useNavigate();

  useEffect(() => {
    if (!langOpen) return;
    function onDocClick(event: MouseEvent) {
      if (langRef.current && !langRef.current.contains(event.target as Node)) {
        setLangOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setLangOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [langOpen]);

  const currentLang = LANGUAGES.find((item) => item.code === lang) ?? LANGUAGES[0];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
      await refresh();
      navigate(user?.role === "admin" ? "/admin/login" : "/writer/login");
    } finally {
      setLoggingOut(false);
    }
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    setSearchOpen(false);
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
    setMobileOpen(false);
  }

  useEffect(() => {
    setMobileOpen(false);
    setCategoriesOpen(null);
    setProfileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!searchOpen) return;
    function onDocClick(event: MouseEvent) {
      if (desktopSearchRef.current && !desktopSearchRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setSearchOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [searchOpen]);

  useEffect(() => {
    if (!profileOpen) return;
    function onDocClick(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setProfileOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [profileOpen]);

  const isWriter = user?.role === "writer";
  const isAdmin = user?.role === "admin";
  const writerHref = isWriter ? "/writer/dashboard" : "/writer/login";
  const adminHref = isAdmin ? "/admin/dashboard" : "/admin/login";

  return (
    <>
      <div className="hidden border-b border-slate-800 bg-ink text-[0.8rem] text-slate-200 xl:block">
        <div className="mx-auto flex min-h-9 w-full max-w-[1240px] items-center justify-between gap-4 px-5 py-1.5 sm:px-6 2xl:max-w-[1440px]">
          <div className="flex min-w-0 items-center gap-2.5 overflow-hidden">
            <span className="inline-flex shrink-0 items-center gap-1 rounded bg-accent px-2 py-0.5 text-[0.7rem] font-bold uppercase tracking-[0.05em] text-white">
              <Zap className="h-3 w-3" aria-hidden="true" />
              {t.latestBrief}
            </span>
            {latestBrief ? (
              <Link
                href={`/blog/${latestBrief.slug}`}
                className="truncate text-slate-50 transition-colors hover:text-blue-300"
              >
                {tx(latestBrief.title)}
              </Link>
            ) : (
              <span className="truncate text-slate-300">Meridian Press</span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-4 text-slate-400">
            <Link href="/about" className="transition-colors hover:text-white">
              {t.editorialPolicy}
            </Link>
            <Link href="/writer/signup" className="transition-colors hover:text-white">
              {t.contribute}
            </Link>
          </div>
        </div>
      </div>

      <div className="h-[60px] sm:h-[68px] xl:hidden" aria-hidden="true" />
      <header className="fixed inset-x-0 top-0 z-40 border-b border-line bg-white/95 shadow-[0_2px_12px_rgba(15,23,42,0.04)] backdrop-blur-md xl:sticky">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-ink focus:px-3 focus:py-2 focus:text-sm focus:text-white"
        >
          Skip to content
        </a>
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-6 2xl:max-w-[1440px]">
          <div className="flex min-w-0 items-center justify-between gap-2 py-0 h-[60px] sm:h-[68px] sm:gap-3">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 font-display text-lg font-bold tracking-tight text-ink sm:gap-2.5 sm:text-[1.25rem]"
              aria-label="Meridian Press home"
            >
              <span className="brand-badge-gradient grid h-[34px] w-[34px] shrink-0 place-items-center rounded-lg font-display text-[1.05rem] font-bold text-white">
                MP
              </span>
              <span className="hidden sm:inline">Meridian Press</span>
            </Link>

            <nav aria-label="Primary" className="hidden min-w-0 shrink-0 items-center gap-0.5 xl:flex 2xl:gap-1">
              {parents.map((parent) => {
                const children = childrenByParent[parent.slug] ?? [];
                const isOpen = categoriesOpen === parent.id;
                const isActive = pathname.startsWith(`/category/${parent.slug}`);
                return (
                  <div
                    key={parent.id}
                    className="relative"
                    onMouseEnter={() => setCategoriesOpen(parent.id)}
                    onMouseLeave={() => setCategoriesOpen(null)}
                  >
                    <Link
                      href={`/category/${parent.slug}`}
                      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-[7px] px-1.5 py-1.5 text-[0.78rem] font-semibold transition-colors 2xl:px-2 2xl:text-[0.84rem] ${
                        isActive
                          ? "bg-brand-soft text-brand"
                          : "text-muted hover:bg-brand-soft hover:text-brand"
                      }`}
                    >
                      {tx(parent.name)}
                      {children.length > 0 ? (
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
                          aria-hidden="true"
                        />
                      ) : null}
                    </Link>
                    {children.length > 0 && isOpen ? (
                      <div className="absolute left-0 top-full z-50 min-w-[215px] pt-1.5">
                        <div className="rounded-[12px] border border-line bg-white p-1.5 shadow-[0_8px_24px_rgba(15,23,42,0.08)]">
                          <Link
                            href={`/category/${parent.slug}`}
                            className="block rounded-md px-3 py-1.5 text-[0.87rem] font-semibold text-ink hover:bg-surface-muted hover:text-brand"
                          >
                            {t.all} {tx(parent.name)}
                          </Link>
                          {children.map((child) => (
                            <Link
                              key={child.id}
                              href={`/category/${child.slug}`}
                              className="block rounded-md px-3 py-1.5 text-[0.87rem] text-muted hover:bg-surface-muted hover:text-brand"
                            >
                              {tx(child.name)}
                            </Link>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })}
              <Link
                href="/about"
                className={`whitespace-nowrap rounded-[7px] px-1.5 py-1.5 text-[0.78rem] font-semibold transition-colors 2xl:px-2 2xl:text-[0.84rem] ${
                  pathname === "/about"
                    ? "bg-brand-soft text-brand"
                    : "text-muted hover:bg-brand-soft hover:text-brand"
                }`}
              >
                {t.about}
              </Link>
              <Link
                href="/contact"
                className={`whitespace-nowrap rounded-[7px] px-1.5 py-1.5 text-[0.78rem] font-semibold transition-colors 2xl:px-2 2xl:text-[0.84rem] ${
                  pathname === "/contact"
                    ? "bg-brand-soft text-brand"
                    : "text-muted hover:bg-brand-soft hover:text-brand"
                }`}
              >
                {t.contact}
              </Link>
            </nav>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <div ref={langRef} className="relative">
                <button
                  type="button"
                  onClick={() => setLangOpen((v) => !v)}
                  aria-haspopup="listbox"
                  aria-expanded={langOpen}
                  aria-label="Select language"
                  className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 text-xs font-semibold text-ink shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-brand hover:text-brand focus:border-brand focus:outline-none sm:h-9"
                >
                  <Globe className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  <span>{currentLang.label}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-slate-500 transition-transform ${langOpen ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>
                {langOpen ? (
                  <div
                    role="listbox"
                    aria-label="Language options"
                    className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-xl border border-line bg-white py-1.5 shadow-[0_12px_30px_rgba(15,23,42,0.12)]"
                  >
                    {LANGUAGES.map((item) => {
                      const active = lang === item.code;
                      return (
                        <button
                          key={item.code}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            setLang(item.code);
                            setLangOpen(false);
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between px-3.5 py-2 text-left text-xs transition ${
                            active
                              ? "bg-brand-soft font-semibold text-brand"
                              : "font-medium text-ink hover:bg-slate-50 hover:text-brand"
                          }`}
                        >
                          <span>
                            {item.title}{" "}
                            <span className="ml-1 text-[10px] font-semibold uppercase text-slate-400">
                              {item.label}
                            </span>
                          </span>
                          {active ? <Check className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" /> : null}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>

              <Link
                href="/search"
                aria-label={t.searchPlaceholder}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-muted text-muted transition-colors hover:text-brand sm:h-9 sm:w-9 2xl:hidden"
              >
                <Search className="h-[15px] w-[15px]" aria-hidden="true" />
              </Link>

              <div ref={desktopSearchRef} className="relative hidden 2xl:block">
                <form
                  onSubmit={handleSearchSubmit}
                  role="search"
                  className="flex items-center gap-1.5 rounded-lg border border-line bg-surface-muted px-3 py-[0.32rem] focus-within:border-brand focus-within:bg-white"
                >
                  <Search className="h-[15px] w-[15px] shrink-0 text-muted" aria-hidden="true" />
                  <label htmlFor="header-search" className="sr-only">
                    {t.searchPlaceholder}
                  </label>
                  <input
                    id="header-search"
                    name="q"
                    type="search"
                    autoComplete="off"
                    value={query}
                    onFocus={() => setSearchOpen(true)}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setSearchOpen(true);
                    }}
                    placeholder={t.searchPlaceholder}
                    className="w-[145px] bg-transparent text-[0.86rem] text-ink placeholder:text-slate-400 focus:outline-none"
                  />
                </form>
                {searchOpen && (searchSuggestions.keywords.length > 0 || searchSuggestions.articles.length > 0) ? (
                  <div
                    role="listbox"
                    aria-label="Search suggestions"
                    className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-line bg-white shadow-[0_14px_32px_rgba(15,23,42,0.14)]"
                  >
                    {searchSuggestions.keywords.length > 0 ? (
                      <div className="p-3">
                        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                          {query.trim() ? "Suggested keywords" : "Popular keywords"}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {searchSuggestions.keywords.map((word) => (
                            <button
                              key={word}
                              type="button"
                              onClick={() => {
                                setQuery(word);
                                setSearchOpen(false);
                                navigate(`/search?q=${encodeURIComponent(word)}`);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
                            >
                              <Search className="h-2.5 w-2.5 opacity-60" aria-hidden="true" />
                              {word}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                    {searchSuggestions.articles.length > 0 ? (
                      <div className="border-t border-line p-2">
                        <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                          Matching &amp; similar articles
                        </p>
                        {searchSuggestions.articles.map((article) => (
                          <Link
                            key={article.id}
                            href={`/blog/${article.slug}`}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-brand-soft"
                          >
                            <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-ink">{tx(article.title)}</p>
                              <p className="text-[10px] text-muted">{tx(article.category)}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>

              {user ? (
                <Link
                  href={notifHref}
                  className="relative inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line text-slate-600 transition hover:bg-slate-50 hover:text-brand sm:h-9 sm:w-9"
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
              ) : null}

              {!user ? (
                <>
                  <Link
                    href={writerHref}
                    className="btn btn-primary hidden h-9 whitespace-nowrap px-2.5 text-xs sm:inline-flex"
                  >
                    <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.writeLogin}
                  </Link>

                  <Link
                    href={adminHref}
                    className="btn btn-secondary hidden h-9 whitespace-nowrap px-2.5 text-xs sm:inline-flex"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.adminLogin}
                  </Link>
                </>
              ) : (
                <div ref={profileRef} className="relative hidden sm:block">
                  <button
                    type="button"
                    onClick={() => setProfileOpen((v) => !v)}
                    aria-haspopup="menu"
                    aria-expanded={profileOpen}
                    aria-label="Open profile menu"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-line transition hover:ring-2 hover:ring-brand/25 focus:outline-none focus:ring-2 focus:ring-brand/40"
                  >
                    <img
                      src={user.avatar ?? "/images/author-elena.webp"}
                      alt={user.name}
                      width={36}
                      height={36}
                      className="h-full w-full object-cover"
                    />
                  </button>
                  {profileOpen ? (
                    <div
                      role="menu"
                      className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl border border-line bg-white py-1.5 shadow-[0_12px_30px_rgba(15,23,42,0.12)]"
                    >
                      <div className="border-b border-line px-3.5 py-2">
                        <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                        <p className="truncate text-[11px] text-slate-500">
                          {user.email || (isAdmin ? t.admin : t.writer)}
                        </p>
                      </div>
                      <Link
                        href={isAdmin ? "/admin/dashboard" : "/writer/dashboard"}
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-slate-50 hover:text-brand"
                      >
                        <LayoutDashboard className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                        Dashboard
                      </Link>
                      {isAdmin ? (
                        <Link
                          href="/writer/login"
                          role="menuitem"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-slate-50 hover:text-brand"
                        >
                          <PenLine className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                          {t.writeLogin}
                        </Link>
                      ) : null}
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        className="flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2 text-left text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.logout}
                      </button>
                    </div>
                  ) : null}
                </div>
              )}

            <button
              type="button"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line text-ink transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand sm:h-9 sm:w-9 xl:hidden"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <div className="max-h-[calc(100dvh-60px)] overflow-y-auto overscroll-contain border-t border-line pb-6 pt-4 sm:max-h-[calc(100dvh-68px)] xl:hidden">
            <form onSubmit={handleSearchSubmit} role="search" className="mb-4">
              <label htmlFor="mobile-search" className="sr-only">
                Search articles
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  id="mobile-search"
                  name="q"
                  type="search"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="field pl-9"
                />
              </div>
              {query.trim() && (searchSuggestions.keywords.length > 0 || searchSuggestions.articles.length > 0) ? (
                <div className="mt-2 overflow-hidden rounded-xl border border-line bg-white shadow-sm">
                  {searchSuggestions.keywords.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 p-2.5">
                      {searchSuggestions.keywords.map((word) => (
                        <button
                          key={word}
                          type="button"
                          onClick={() => {
                            setQuery(word);
                            setMobileOpen(false);
                            navigate(`/search?q=${encodeURIComponent(word)}`);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] font-medium text-ink hover:border-ink hover:bg-ink hover:text-white"
                        >
                          {word}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {searchSuggestions.articles.length > 0 ? (
                    <div className="border-t border-line p-1.5">
                      {searchSuggestions.articles.map((article) => (
                        <Link
                          key={article.id}
                          href={`/blog/${article.slug}`}
                          onClick={() => setMobileOpen(false)}
                          className="block rounded-lg px-2.5 py-2 text-xs font-semibold text-ink hover:bg-brand-soft"
                        >
                          <p className="truncate">{tx(article.title)}</p>
                          <p className="text-[10px] font-normal text-muted">{tx(article.category)}</p>
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </form>
            <nav aria-label="Mobile" className="space-y-1">
              <Link
                href="/"
                className={`flex min-h-[44px] items-center rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                  pathname === "/"
                    ? "bg-brand-soft text-brand"
                    : "text-ink hover:bg-brand-soft hover:text-brand"
                }`}
              >
                {t.home}
              </Link>
              <details className="group rounded-lg" open={pathname.startsWith("/category/")}>
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-brand-soft hover:text-brand [&::-webkit-details-marker]:hidden">
                  <span>{t.categories}</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 group-open:rotate-180 group-hover:text-brand"
                    aria-hidden="true"
                  />
                </summary>
                <div className="mb-2 ml-3 mt-1 space-y-1.5 border-l-2 border-line pl-3">
                  {parents.map((parent) => {
                    const children = childrenByParent[parent.slug] ?? [];
                    const parentActive = pathname === `/category/${parent.slug}`;
                    return (
                      <div key={parent.id} className="space-y-1">
                        <Link
                          href={`/category/${parent.slug}`}
                          className={`flex min-h-[40px] items-center rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                            parentActive
                              ? "bg-brand-soft text-brand"
                              : "text-ink hover:bg-brand-soft hover:text-brand"
                          }`}
                        >
                          {tx(parent.name)}
                        </Link>
                        {children.length > 0 ? (
                          <div className="ml-3 space-y-0.5 border-l border-line pl-3">
                            {children.map((child) => {
                              const childActive = pathname === `/category/${child.slug}`;
                              return (
                                <Link
                                  key={child.id}
                                  href={`/category/${child.slug}`}
                                  className={`flex min-h-[38px] items-center rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                                    childActive
                                      ? "bg-brand-soft font-semibold text-brand"
                                      : "text-muted hover:bg-surface-muted hover:text-brand"
                                  }`}
                                >
                                  {tx(child.name)}
                                </Link>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </details>
              <Link
                href="/about"
                className={`flex min-h-[44px] items-center rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                  pathname === "/about"
                    ? "bg-brand-soft text-brand"
                    : "text-ink hover:bg-brand-soft hover:text-brand"
                }`}
              >
                {t.about}
              </Link>
              <Link
                href="/contact"
                className={`flex min-h-[44px] items-center rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                  pathname === "/contact"
                    ? "bg-brand-soft text-brand"
                    : "text-ink hover:bg-brand-soft hover:text-brand"
                }`}
              >
                {t.contact}
              </Link>
            </nav>
            <div className="mt-4 flex flex-col gap-2">
              <Link href={writerHref} className="btn btn-primary w-full">
                <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                {isWriter ? t.writer : t.writeLogin}
              </Link>
              {!isWriter ? (
                <Link href={adminHref} className="btn btn-secondary w-full">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {isAdmin ? t.admin : t.adminLogin}
                </Link>
              ) : null}
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="btn btn-secondary w-full cursor-pointer text-red-600 hover:bg-red-50 disabled:cursor-not-allowed"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.logout}
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
      {translating && lang !== "en" ? (
        <div
          role="status"
          aria-live="polite"
          className="border-t border-blue-100 bg-brand-soft/90 px-4 py-1 text-center text-[11px] font-medium text-brand"
        >
          {t.translating}
        </div>
      ) : null}
    </header>
    </>
  );
}
