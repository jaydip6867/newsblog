import { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { CatalogProvider } from "@/context/CatalogContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { HomePage } from "@/pages/public/HomePage";
import { SiteLayout } from "@/pages/public/SiteLayout";

// Code-split every secondary, auth, writer, and admin route so initial homepage JS stays minimal
const BlogDetailPage = lazy(() =>
  import("@/pages/public/BlogDetailPage").then((m) => ({ default: m.BlogDetailPage })),
);
const CategoryPage = lazy(() =>
  import("@/pages/public/CategoryPage").then((m) => ({ default: m.CategoryPage })),
);
const AuthorPage = lazy(() =>
  import("@/pages/public/AuthorPage").then((m) => ({ default: m.AuthorPage })),
);
const SearchPage = lazy(() =>
  import("@/pages/public/SearchPage").then((m) => ({ default: m.SearchPage })),
);
const AboutPage = lazy(() =>
  import("@/pages/public/StaticPages").then((m) => ({ default: m.AboutPage })),
);
const ContactPage = lazy(() =>
  import("@/pages/public/StaticPages").then((m) => ({ default: m.ContactPage })),
);
const LegalRoutePage = lazy(() =>
  import("@/pages/public/StaticPages").then((m) => ({ default: m.LegalRoutePage })),
);
const NotificationsPage = lazy(() =>
  import("@/pages/public/StaticPages").then((m) => ({ default: m.NotificationsPage })),
);
const NotFoundPage = lazy(() =>
  import("@/pages/public/StaticPages").then((m) => ({ default: m.NotFoundPage })),
);

const ForgotPasswordPage = lazy(() =>
  import("@/pages/auth/PasswordResetPages").then((m) => ({ default: m.ForgotPasswordPage })),
);
const ResetPasswordPage = lazy(() =>
  import("@/pages/auth/PasswordResetPages").then((m) => ({ default: m.ResetPasswordPage })),
);
const VerifyEmailPage = lazy(() =>
  import("@/pages/auth/VerifyEmailPage").then((m) => ({ default: m.VerifyEmailPage })),
);

const WriterLoginPage = lazy(() =>
  import("@/pages/writer/WriterPages").then((m) => ({ default: m.WriterLoginPage })),
);
const WriterSignupPage = lazy(() =>
  import("@/pages/writer/WriterPages").then((m) => ({ default: m.WriterSignupPage })),
);
const WriterLayout = lazy(() =>
  import("@/pages/writer/WriterPages").then((m) => ({ default: m.WriterLayout })),
);
const WriterDashboardPage = lazy(() =>
  import("@/pages/writer/WriterPages").then((m) => ({ default: m.WriterDashboardPage })),
);
const WriterPostsPage = lazy(() =>
  import("@/pages/writer/WriterPages").then((m) => ({ default: m.WriterPostsPage })),
);
const WriterEditorPage = lazy(() =>
  import("@/pages/writer/WriterPages").then((m) => ({ default: m.WriterEditorPage })),
);
const WriterMediaPage = lazy(() =>
  import("@/pages/writer/WriterPages").then((m) => ({ default: m.WriterMediaPage })),
);
const WriterNotificationsPage = lazy(() =>
  import("@/pages/writer/WriterPages").then((m) => ({ default: m.WriterNotificationsPage })),
);
const WriterProfilePage = lazy(() =>
  import("@/pages/writer/WriterPages").then((m) => ({ default: m.WriterProfilePage })),
);

const AdminLoginPage = lazy(() =>
  import("@/pages/admin/AdminPages").then((m) => ({ default: m.AdminLoginPage })),
);
const AdminLayout = lazy(() =>
  import("@/pages/admin/AdminPages").then((m) => ({ default: m.AdminLayout })),
);
const AdminDashboardPage = lazy(() =>
  import("@/pages/admin/AdminPages").then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminPostsPage = lazy(() =>
  import("@/pages/admin/AdminPages").then((m) => ({ default: m.AdminPostsPage })),
);
const AdminCurationPage = lazy(() =>
  import("@/pages/admin/AdminPages").then((m) => ({ default: m.AdminCurationPage })),
);
const AdminCategoriesPage = lazy(() =>
  import("@/pages/admin/AdminPages").then((m) => ({ default: m.AdminCategoriesPage })),
);
const AdminUsersPage = lazy(() =>
  import("@/pages/admin/AdminPages").then((m) => ({ default: m.AdminUsersPage })),
);
const AdminMediaPage = lazy(() =>
  import("@/pages/admin/AdminPages").then((m) => ({ default: m.AdminMediaPage })),
);
const AdminMessagesPage = lazy(() =>
  import("@/pages/admin/AdminPages").then((m) => ({ default: m.AdminMessagesPage })),
);
const AdminSubscribersPage = lazy(() =>
  import("@/pages/admin/AdminPages").then((m) => ({ default: m.AdminSubscribersPage })),
);
const AdminActivityPage = lazy(() =>
  import("@/pages/admin/AdminPages").then((m) => ({ default: m.AdminActivityPage })),
);
const AdminNotificationsPage = lazy(() =>
  import("@/pages/admin/AdminPages").then((m) => ({ default: m.AdminNotificationsPage })),
);
const AdminPagesPage = lazy(() =>
  import("@/pages/admin/AdminPages").then((m) => ({ default: m.AdminPagesPage })),
);
const AdminSettingsPage = lazy(() =>
  import("@/pages/admin/AdminPages").then((m) => ({ default: m.AdminSettingsPage })),
);

function RouteFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center p-8 text-sm text-muted">
      Loading…
    </div>
  );
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: "auto" });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname, hash]);
  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <LanguageProvider>
        <CatalogProvider>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route element={<SiteLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/blog/:slug" element={<BlogDetailPage />} />
                <Route path="/category/:slug" element={<CategoryPage />} />
                <Route path="/author/:username" element={<AuthorPage />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route
                  path="/privacy-policy"
                  element={<LegalRoutePage slug="privacy-policy" eyebrow="Legal" />}
                />
                <Route path="/terms" element={<LegalRoutePage slug="terms" eyebrow="Legal" />} />
                <Route
                  path="/disclaimer"
                  element={<LegalRoutePage slug="disclaimer" eyebrow="Legal" />}
                />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              <Route path="/writer/login" element={<WriterLoginPage />} />
              <Route path="/writer/signup" element={<WriterSignupPage />} />
              <Route path="/writer/verify-email" element={<VerifyEmailPage />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              <Route path="/writer" element={<WriterLayout />}>
                <Route index element={<Navigate to="/writer/dashboard" replace />} />
                <Route path="dashboard" element={<WriterDashboardPage />} />
                <Route path="posts" element={<WriterPostsPage />} />
                <Route path="editor" element={<WriterEditorPage />} />
                <Route path="media" element={<WriterMediaPage />} />
                <Route path="notifications" element={<WriterNotificationsPage />} />
                <Route path="profile" element={<WriterProfilePage />} />
              </Route>

              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="posts" element={<AdminPostsPage />} />
                <Route path="featured" element={<AdminCurationPage />} />
                <Route path="editor" element={<WriterEditorPage />} />
                <Route path="categories" element={<AdminCategoriesPage />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="media" element={<AdminMediaPage />} />
                <Route path="messages" element={<AdminMessagesPage />} />
                <Route path="subscribers" element={<AdminSubscribersPage />} />
                <Route path="activity" element={<AdminActivityPage />} />
                <Route path="notifications" element={<AdminNotificationsPage />} />
                <Route path="pages" element={<AdminPagesPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
              </Route>
            </Routes>
          </Suspense>
        </CatalogProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
