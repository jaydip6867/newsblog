# Meridian Press Frontend

React 19 + Vite 8 + Tailwind CSS v4 SPA deployed on Vercel.

## Structure (`src/`)
- `pages/public/` — Public site layout, homepage, article, category, author, search, legal, contact, and notifications pages.
- `pages/auth/` — Password reset and email OTP verification pages.
- `pages/writer/` — Writer workspace routes.
- `pages/admin/` — Admin panel routes.
- `components/layout/` — Header, footer, sidebar, breadcrumbs.
- `components/blog/` — Blog cards, article body, author box, comments, rich text, share buttons, TOC.
- `components/forms/` — Contact, newsletter, and search forms.
- `components/ui/` — Shared UI primitives and static/legal templates.
- `components/panel/` — Shared Admin/Writer panel shell, auth form, modals, KPIs, data table, profile, notifications, media library.
- `components/writer/` — Article editor, rich-text toolbar, SEO checker, table builder, image picker, writer posts table.
- `components/admin/` — Posts moderation, curation, users, categories/tags, pages, settings, messages, subscribers, activity log.
- `context/` — `CatalogContext`, `LanguageContext`.
- `lib/` — API client, search engine, SEO helpers, curation logic, content parsing, types.

## Scripts
- `npm run dev` — Start Vite dev server
- `npm run typecheck` — Run TypeScript type check (`tsc --noEmit`)
- `npm run build` — Build production bundle (`dist/`)
