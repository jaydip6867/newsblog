import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { CatalogProvider } from "@/context/CatalogContext";
import { LanguageProvider } from "@/context/LanguageContext";
import {
  AdminActivityPage,
  AdminCategoriesPage,
  AdminCurationPage,
  AdminDashboardPage,
  AdminLayout,
  AdminLoginPage,
  AdminMediaPage,
  AdminMessagesPage,
  AdminNotificationsPage,
  AdminPagesPage,
  AdminPostsPage,
  AdminSettingsPage,
  AdminSubscribersPage,
  AdminUsersPage,
} from "@/pages/AdminPages";
import { AuthorPage } from "@/pages/AuthorPage";
import { BlogDetailPage } from "@/pages/BlogDetailPage";
import { CategoryPage } from "@/pages/CategoryPage";
import { HomePage } from "@/pages/HomePage";
import { ForgotPasswordPage, ResetPasswordPage } from "@/pages/PasswordResetPages";
import { SearchPage } from "@/pages/SearchPage";
import { SiteLayout } from "@/pages/SiteLayout";
import { VerifyEmailPage } from "@/pages/VerifyEmailPage";
import { AboutPage, ContactPage, LegalRoutePage, NotFoundPage, NotificationsPage } from "@/pages/StaticPages";
import {
  WriterDashboardPage,
  WriterEditorPage,
  WriterLayout,
  WriterLoginPage,
  WriterMediaPage,
  WriterNotificationsPage,
  WriterPostsPage,
  WriterProfilePage,
  WriterSignupPage,
} from "@/pages/WriterPages";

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
        </CatalogProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
