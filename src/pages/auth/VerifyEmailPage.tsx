import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { LoaderCircle, MailCheck, RefreshCw } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import { apiFetch } from "@/lib/api";
import { Link } from "@/lib/next-compat";

export function VerifyEmailPage() {
  const { user, loading, refresh } = useCatalog();
  const navigate = useNavigate();
  const location = useLocation();
  const stateObj = location.state as {
    email?: string;
    notice?: string;
    error?: string;
    pending?: boolean;
  } | null;
  const stateEmail = stateObj?.email ?? "";
  const stateNotice = stateObj?.notice ?? "";
  const stateError = stateObj?.error ?? "";
  const [storedPendingEmail] = useState(() => {
    try {
      return window.sessionStorage.getItem("meridian_pending_signup_email") ?? "";
    } catch {
      return "";
    }
  });
  const isPendingCreation = Boolean(stateObj?.pending) || !user;
  const hasKnownEmail = Boolean(stateEmail || user?.email || storedPendingEmail);

  const [email, setEmail] = useState(stateEmail || user?.email || storedPendingEmail || "");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(stateEmail ? 60 : 0);
  const [error, setError] = useState(stateError);
  const [notice, setNotice] = useState(stateNotice);

  useEffect(() => {
    if (!email && user?.email) setEmail(user.email);
  }, [user, email]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => setCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  if (loading) return <div className="p-10 text-center text-sm text-muted">Loading…</div>;
  if (user?.role === "admin") return <Navigate to="/admin/dashboard" replace />;
  if (user?.role === "writer" && user.emailVerified !== false) {
    return <Navigate to="/writer/dashboard" replace />;
  }

  async function verify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const code = otp.replace(/\D/g, "").slice(0, 6);
    if (code.length !== 6) {
      setError("Enter the 6-digit verification code sent to your email.");
      return;
    }
    setBusy(true);
    try {
      const response = await apiFetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), otp: code }),
      });
      const data = (await response.json()) as {
        message?: string;
        error?: string;
        retryAfter?: number;
        pendingCreated?: boolean;
        email?: string;
      };
      if (!response.ok) {
        if (data.retryAfter) setCooldown(data.retryAfter);
        setError(data.error ?? "Verification failed.");
        return;
      }
      try {
        window.sessionStorage.removeItem("meridian_pending_signup_email");
      } catch {}
      const verifiedEmail = (data.email || email).trim();
      setNotice(data.message ?? "Account created and email verified!");
      await refresh();
      if (data.pendingCreated || isPendingCreation) {
        navigate("/writer/login", {
          replace: true,
          state: {
            email: verifiedEmail,
            notice: data.message ?? "Account created and email verified! Please sign in to continue.",
          },
        });
      } else {
        navigate("/writer/dashboard", { replace: true });
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError("");
    setNotice("");
    if (!email.trim()) {
      setError("Enter your registered email address first.");
      return;
    }
    setResending(true);
    try {
      const response = await apiFetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await response.json()) as {
        message?: string;
        error?: string;
        emailSent?: boolean;
        retryAfter?: number;
        cooldownSeconds?: number;
      };
      if (!response.ok) {
        if (data.retryAfter) setCooldown(data.retryAfter);
        setError(data.error ?? "Could not resend verification code.");
        return;
      }
      setCooldown(data.cooldownSeconds ?? 60);
      if (data.emailSent === false) {
        setError(data.message ?? "Could not deliver the verification email.");
      } else {
        setNotice(data.message ?? "A new verification code has been sent.");
      }
      setOtp("");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setResending(false);
    }
  }

  async function signOut() {
    await apiFetch("/api/auth/logout", { method: "POST" });
    await refresh();
    navigate("/writer/login", { replace: true });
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
          <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <MailCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="eyebrow">Email verification</p>
          <h1 className="mt-1 font-serif text-2xl text-ink">
            {isPendingCreation ? "Verify OTP to create account" : "Verify your email address"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {isPendingCreation ? (
              <>
                Your account will only be created after you enter the 6-digit OTP sent to{" "}
                <span className="font-semibold text-ink">{email || "your email"}</span>. Codes expire in 10 minutes.
              </>
            ) : (
              <>
                Enter the 6-digit OTP sent to{" "}
                <span className="font-semibold text-ink">{email || "your email"}</span>. Codes expire in 10 minutes.
              </>
            )}
          </p>
          <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Didn&apos;t see the email in your inbox? Please check your <strong>Spam</strong> or <strong>Junk</strong> folder.
          </p>

          <form onSubmit={verify} className="mt-5 space-y-4">
            {!hasKnownEmail ? (
              <div>
                <label htmlFor="otp-email" className="mb-1.5 block text-xs font-semibold text-ink">
                  Email address
                </label>
                <input
                  id="otp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="field"
                  placeholder="you@example.com"
                />
              </div>
            ) : null}

            <div>
              <label htmlFor="otp-code" className="mb-1.5 block text-xs font-semibold text-ink">
                6-digit verification code
              </label>
              <input
                id="otp-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="123456"
                className="field text-center font-mono text-2xl tracking-[0.4em]"
              />
            </div>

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

            <button type="submit" disabled={busy || otp.length !== 6} className="btn btn-primary w-full cursor-pointer disabled:opacity-60">
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
              {isPendingCreation ? "Verify OTP & create account" : "Verify email"}
            </button>
          </form>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-4 text-xs">
            <button
              type="button"
              onClick={resend}
              disabled={resending || cooldown > 0}
              className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline disabled:cursor-not-allowed disabled:text-slate-400"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} aria-hidden="true" />
              {cooldown > 60
                ? `Resend blocked (${Math.floor(cooldown / 60)}:${String(cooldown % 60).padStart(2, "0")})`
                : cooldown > 0
                  ? `Resend code in ${cooldown}s`
                  : "Resend OTP"}
            </button>
            {user ? (
              <button type="button" onClick={signOut} className="cursor-pointer text-muted hover:text-ink hover:underline">
                Sign out
              </button>
            ) : (
              <Link
                href="/writer/signup"
                onClick={() => {
                  try {
                    window.sessionStorage.removeItem("meridian_pending_signup_email");
                  } catch {}
                }}
                className="cursor-pointer text-muted hover:text-ink hover:underline"
              >
                Back to sign up
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
