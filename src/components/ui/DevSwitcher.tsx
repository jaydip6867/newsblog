"use client";

import { Link } from "@/lib/next-compat";
import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Layers } from "lucide-react";

type Tab = "public" | "writer" | "admin";

const SECTIONS: Record<Tab, { label: string; items: { label: string; href: string }[] }> = {
  public: {
    label: "Public",
    items: [
      { label: "Home", href: "/" },
      { label: "Search", href: "/search" },
      { label: "Blog detail", href: "/blog/the-quiet-power-of-slow-mornings" },
      { label: "Category", href: "/category/technology" },
      { label: "Author", href: "/author/elena" },
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Privacy", href: "/privacy-policy" },
    ],
  },
  writer: {
    label: "Writer",
    items: [
      { label: "Dashboard", href: "/writer/dashboard" },
      { label: "New post", href: "/writer/editor" },
      { label: "My posts", href: "/writer/posts" },
      { label: "Profile", href: "/writer/profile" },
      { label: "Login / sign up", href: "/writer/login" },
    ],
  },
  admin: {
    label: "Admin",
    items: [
      { label: "Dashboard", href: "/admin/dashboard" },
      { label: "Posts & approval", href: "/admin/posts" },
      { label: "Writers", href: "/admin/users" },
      { label: "Categories & tags", href: "/admin/categories" },
      { label: "Pages CMS", href: "/admin/pages" },
      { label: "SEO & AdSense", href: "/admin/settings" },
      { label: "Media library", href: "/admin/media" },
      { label: "Messages", href: "/admin/messages" },
    ],
  },
};

export function DevSwitcher() {
  const [open, setOpen] = useState(true);
  const [tab, setTab] = useState<Tab>("public");

  useEffect(() => {
    if (window.matchMedia("(max-width: 640px)").matches) setOpen(false);
  }, []);

  return (
    <div className="fixed bottom-4 right-4 z-[100] w-[300px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-white shadow-2xl">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
        aria-expanded={open}
      >
        <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide">
          <Layers className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          Preview switcher
        </span>
        {open ? <ChevronDown className="h-4 w-4 text-slate-400" /> : <ChevronUp className="h-4 w-4 text-slate-400" />}
      </button>

      {open ? (
        <div className="border-t border-slate-700/70 px-3 pb-3 pt-2.5">
          <div className="mb-2.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-800 p-1">
            {(["public", "writer", "admin"] as Tab[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`rounded-md px-2 py-1.5 text-[11px] font-semibold capitalize transition ${
                  tab === key ? "bg-white text-slate-900" : "text-slate-300 hover:text-white"
                }`}
              >
                {SECTIONS[key].label}
              </button>
            ))}
          </div>
          <div className="thin-scroll max-h-[38vh] overflow-y-auto">
            <ul className="space-y-0.5">
              {SECTIONS[tab].items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="block rounded-md px-2 py-1.5 text-xs text-slate-300 transition hover:bg-slate-800 hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-2 border-t border-slate-700/70 pt-2 text-[10px] leading-relaxed text-slate-400">
            Demo login: <span className="font-mono text-slate-300">elena@meridian.press</span> /{" "}
            <span className="font-mono text-slate-300">demo1234</span>
          </p>
        </div>
      ) : null}
    </div>
  );
}
