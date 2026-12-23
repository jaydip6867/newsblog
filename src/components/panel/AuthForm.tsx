"use client";

import { useLocation, useNavigate } from "react-router-dom";
import { apiFetch } from "@/lib/api";
import { useCatalog } from "@/context/CatalogContext";
import { Link } from "@/lib/next-compat";
import { useRouter } from "@/lib/next-compat";
import { useCallback, useEffect, useState } from "react";
import { ImagePlus, LoaderCircle, Lock, Mail, RefreshCw, UserRound, X } from "lucide-react";

export function AuthForm({
  mode,
  panel = "writer",
}: {
  mode: "login" | "signup";
  panel?: "writer" | "admin";
}) {
  const router = useRouter();
  const navigate = useNavigate();
  const location = useLocation();
  const { user: currentUser, refresh } = useCatalog();
  const isLogin = mode === "login";
  const isAdminPanel = panel === "admin" && isLogin;
  const routeState = location.state as { notice?: string; email?: string } | null;
  const routeNotice = routeState?.notice ?? "";
  const routeEmail = routeState?.email ?? "";
  const [email, setEmail] = useState(routeEmail);
  const [password, setPassword] = useState("");
  const [avatarDataUrl, setAvatarDataUrl] = useState<string>("");
  const [captcha, setCaptcha] = useState<{ captchaId: string; image: string } | null>(null);
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(routeNotice);

  const loadCaptcha = useCallback(async () => {
    setCaptchaLoading(true);
    try {
      const response = await apiFetch("/api/auth/captcha", { cache: "no-store" });
      if (!response.ok) return;
      const data = (await response.json()) as { captchaId?: string; image?: string };
      if (data.captchaId && data.image) {
        setCaptcha({ captchaId: data.captchaId, image: data.image });
      }
    } catch {
      // Ignore transient network error; user can click Refresh
    } finally {
      setCaptchaLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isLogin) {
      void loadCaptcha();
    }
  }, [isLogin, loadCaptcha]);

  useEffect(() => {
    if (routeNotice) setNotice(routeNotice);
    if (routeEmail) setEmail(routeEmail);
  }, [routeNotice, routeEmail]);

  function handleAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Profile image must be under 10 MB.");
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await apiFetch(`/api/auth/${isLogin ? "login" : "signup"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email,
          password,
          ...(isLogin
            ? { panel }
            : {
                avatarDataUrl,
                bio: data.get("bio"),
                instagram: data.get("instagram"),
                facebook: data.get("facebook"),
                linkedin: data.get("linkedin"),
                twitter: data.get("twitter"),
                website: data.get("website"),
                captchaId: captcha?.captchaId ?? "",
                captchaAnswer: captchaAnswer.trim(),
              }),
        }),
      });
      const payload = (await response.json()) as {
        error?: string;
        message?: string;
        requiresVerification?: boolean;
        emailSent?: boolean;
        email?: string;
        captchaInvalid?: boolean;
        user?: { role: string; emailVerified?: boolean; email?: string };
      };
      if (!response.ok) {
        setError(payload.error ?? "Something went wrong. Please try again.");
        if (!isLogin) {
          setCaptchaAnswer("");
          void loadCaptcha();
        }
        return;
      }
      if (isLogin) {
        if (isAdminPanel && payload.user?.role !== "admin") {
          setError("This account does not have admin access. Please sign in with an administrator account.");
          return;
        }
        if (!isAdminPanel && payload.user?.role !== "writer") {
          setError("This is an administrator account. Please sign in through Admin Login.");
          return;
        }
        setNotice(payload.message ?? "Signed in.");
        try {
          window.localStorage.setItem("meridian_last_active", String(Date.now()));
        } catch {}
        await refresh();
        if (!isAdminPanel && payload.user?.emailVerified === false) {
          router.push("/writer/verify-email");
          return;
        }
        router.push(isAdminPanel ? "/admin/dashboard" : "/writer/dashboard");
      } else {
        const pendingEmail = (payload.email || email).trim();
        setNotice(payload.message ?? "Verification code sent.");
        form.reset();
        setPassword("");
        setAvatarDataUrl("");
        setCaptchaAnswer("");
        if (payload.requiresVerification) {
          try {
            window.sessionStorage.setItem("meridian_pending_signup_email", pendingEmail);
          } catch {}
          navigate("/writer/verify-email", {
            replace: true,
            state: {
              email: pendingEmail,
              pending: true,
              notice: payload.emailSent === false ? undefined : payload.message,
              error: payload.emailSent === false ? "Could not send verification email right now. Please click Resend OTP in a minute." : undefined,
            },
          });
        } else {
          await refresh();
          window.setTimeout(() => router.push("/writer/login"), 900);
        }
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-md">
        <Link href="/" className="flex items-center justify-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand font-display text-sm font-bold tracking-tight text-white">
            MP
          </span>
          <span className="font-serif text-xl font-semibold tracking-tight text-ink">Meridian Press</span>
        </Link>

        <div className="card mt-6 p-6 sm:p-7">
          <p className="eyebrow">{isAdminPanel ? "Admin panel" : "Writer panel"}</p>
          <h1 className="mt-1 font-serif text-2xl text-ink">
            {isAdminPanel ? "Admin sign in" : isLogin ? "Welcome back" : "Join the writers"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {isAdminPanel
              ? "Sign in with an administrator account to manage posts, writers and settings."
              : isLogin
                ? "Sign in to write, edit and submit your articles for review."
                : "Create a contributor account. Every submission is reviewed by an editor."}
          </p>

          {isLogin && currentUser && ((isAdminPanel && currentUser.role !== "admin") || (!isAdminPanel && currentUser.role !== "writer")) ? (
            <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs text-blue-900">
              Currently signed in as{" "}
              <span className="font-semibold">
                {currentUser.name} ({currentUser.role})
              </span>
              . Sign in with {isAdminPanel ? "an administrator" : "a writer"} account to open this
              panel, or{" "}
              <Link
                href={currentUser.role === "admin" ? "/admin/dashboard" : "/writer/dashboard"}
                className="font-semibold underline"
              >
                return to your {currentUser.role} dashboard
              </Link>
              .
            </div>
          ) : null}

          <form onSubmit={submit} className="mt-5 space-y-4">
            {!isLogin ? (
              <>
                <div>
                  <span className="mb-1.5 block text-xs font-semibold text-ink">
                    Profile photo <span className="font-normal text-muted">(optional)</span>
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-slate-100">
                      {avatarDataUrl ? (
                        <img
                          src={avatarDataUrl}
                          alt="Profile preview"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <UserRound className="h-6 w-6 text-slate-400" aria-hidden="true" />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="btn btn-secondary cursor-pointer py-1.5 text-xs">
                        <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                        {avatarDataUrl ? "Change photo" : "Upload photo"}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarChange}
                          className="sr-only"
                        />
                      </label>
                      {avatarDataUrl ? (
                        <button
                          type="button"
                          onClick={() => setAvatarDataUrl("")}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-muted hover:bg-slate-100 hover:text-ink"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Remove
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
                <div>
                  <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold text-ink">
                    Full name
                  </label>
                  <div className="relative">
                    <UserRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                    <input
                      id="auth-name"
                      name="name"
                      required
                      className="field pl-9"
                      placeholder="Jane Doe"
                      autoComplete="name"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="auth-bio" className="mb-1.5 block text-xs font-semibold text-ink">
                    Bio <span className="font-normal text-muted">(short author bio)</span>
                  </label>
                  <textarea
                    id="auth-bio"
                    name="bio"
                    rows={3}
                    className="field resize-y"
                    placeholder="Tell readers what you write about."
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="auth-instagram" className="mb-1 block text-xs font-semibold text-ink">
                      Instagram <span className="font-normal text-muted">(optional)</span>
                    </label>
                    <input id="auth-instagram" name="instagram" type="url" className="field" placeholder="instagram.com/you" />
                  </div>
                  <div>
                    <label htmlFor="auth-facebook" className="mb-1 block text-xs font-semibold text-ink">
                      Facebook <span className="font-normal text-muted">(optional)</span>
                    </label>
                    <input id="auth-facebook" name="facebook" type="url" className="field" placeholder="facebook.com/you" />
                  </div>
                  <div>
                    <label htmlFor="auth-linkedin" className="mb-1 block text-xs font-semibold text-ink">
                      LinkedIn <span className="font-normal text-muted">(optional)</span>
                    </label>
                    <input id="auth-linkedin" name="linkedin" type="url" className="field" placeholder="linkedin.com/in/you" />
                  </div>
                  <div>
                    <label htmlFor="auth-twitter" className="mb-1 block text-xs font-semibold text-ink">
                      X (Twitter) <span className="font-normal text-muted">(optional)</span>
                    </label>
                    <input id="auth-twitter" name="twitter" type="url" className="field" placeholder="x.com/you" />
                  </div>
                </div>
                <div>
                  <label htmlFor="auth-website" className="mb-1 block text-xs font-semibold text-ink">
                    Personal website <span className="font-normal text-muted">(optional)</span>
                  </label>
                  <input id="auth-website" name="website" type="url" className="field" placeholder="https://yourwebsite.com" />
                </div>
              </>
            ) : null}
            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-ink">
                Email address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="field pl-9"
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label htmlFor="auth-password" className="block text-xs font-semibold text-ink">
                  Password
                </label>
                {isLogin ? (
                  <Link href="/forgot-password" className="text-[11px] font-semibold text-brand hover:underline">
                    Forgot password?
                  </Link>
                ) : null}
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="field pl-9"
                  placeholder={isLogin ? "Your password" : "At least 8 characters"}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                />
              </div>
            </div>

            {!isLogin ? (
              <div>
                <label htmlFor="auth-captcha" className="mb-1.5 block text-xs font-semibold text-ink">
                  Security verification (CAPTCHA)
                </label>
                <div className="mb-2 flex items-center gap-2">
                  <div className="flex h-12 w-[168px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-slate-50">
                    {captcha?.image ? (
                      <img
                        src={captcha.image}
                        alt="CAPTCHA verification code"
                        className="h-full w-full object-contain select-none"
                        draggable={false}
                      />
                    ) : (
                      <LoaderCircle className="h-4 w-4 animate-spin text-slate-400" aria-hidden="true" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCaptchaAnswer("");
                      void loadCaptcha();
                    }}
                    disabled={captchaLoading}
                    aria-label="Refresh CAPTCHA"
                    title="Get a new code"
                    className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line bg-white text-slate-600 transition hover:border-brand hover:bg-slate-50 hover:text-brand disabled:opacity-50"
                  >
                    <RefreshCw className={`h-4 w-4 ${captchaLoading ? "animate-spin" : ""}`} aria-hidden="true" />
                  </button>
                </div>
                <input
                  id="auth-captcha"
                  name="captchaAnswer"
                  type="text"
                  required
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={6}
                  value={captchaAnswer}
                  onChange={(event) => setCaptchaAnswer(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                  className="field font-mono uppercase tracking-[0.2em]"
                  placeholder="Enter the 5 characters above"
                />
              </div>
            ) : null}

            {error ? (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
                {error}
              </p>
            ) : null}
            {notice ? (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700" role="status">
                {notice}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={busy || (!isLogin && (!captcha?.captchaId || captchaAnswer.trim().length < 5))}
              className="btn btn-primary w-full cursor-pointer disabled:opacity-60"
            >
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
              {isLogin ? "Sign in" : "Create account"}
            </button>
          </form>

          {!isLogin ? (
            <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
              Email verification: after submitting, we send a 6-digit OTP to your email (check
              Spam/Junk too). Your account is created only after verifying the OTP, then you&apos;ll
              be redirected to sign in.
            </p>
          ) : null}

          <div className="mt-5 border-t border-line pt-4 text-center text-xs text-muted">
            {isAdminPanel ? (
              <>
                Writing an article instead?{" "}
                <Link href="/writer/login" className="font-semibold text-brand hover:underline">
                  Go to writer login
                </Link>
              </>
            ) : isLogin ? (
              <>
                New to Meridian Press?{" "}
                <Link href="/writer/signup" className="font-semibold text-brand hover:underline">
                  Create an account
                </Link>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <Link href="/writer/login" className="font-semibold text-brand hover:underline">
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] text-slate-500">
          <Link href="/" className="hover:text-brand">
            Back to the site
          </Link>
          {isAdminPanel ? (
            <Link href="/writer/login" className="hover:text-brand">
              Writer login
            </Link>
          ) : (
            <Link href="/admin/login" className="hover:text-brand">
              Admin login
            </Link>
          )}
          <Link href="/privacy-policy" className="hover:text-brand">
            Privacy
          </Link>
        </div>
      </div>
    </div>
  );
}
