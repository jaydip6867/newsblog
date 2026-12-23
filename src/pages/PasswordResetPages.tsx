import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { LoaderCircle, Lock, Mail, RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Link } from "@/lib/next-compat";

export function ForgotPasswordPage() {
  const [step, setStep] = useState<"email" | "otp" | "done">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => setCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  async function requestOtp(e?: React.FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await apiFetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await response.json()) as {
        message?: string;
        error?: string;
        emailSent?: boolean;
        cooldownSeconds?: number;
        retryAfter?: number;
      };
      if (!response.ok) {
        if (data.retryAfter) setCooldown(data.retryAfter);
        setError(data.error ?? "Could not send reset OTP.");
        return;
      }
      setCooldown(data.cooldownSeconds ?? 60);
      if (data.emailSent === false) {
        setError(data.message ?? "Could not send OTP email.");
      } else {
        setNotice(data.message ?? "If an active account matches that email, we sent a 6-digit password reset OTP.");
      }
      setStep("otp");
      setOtp("");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function submitNewPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const code = otp.replace(/\D/g, "").slice(0, 6);
    if (code.length !== 6) {
      setError("Enter the 6-digit OTP sent to your email.");
      return;
    }
    if (password.length < 8) {
      setError("Use at least 8 characters for your new password.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const response = await apiFetch("/api/auth/reset-password-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), otp: code, password }),
      });
      const data = (await response.json()) as {
        message?: string;
        error?: string;
        retryAfter?: number;
      };
      if (!response.ok) {
        if (data.retryAfter) setCooldown(data.retryAfter);
        setError(data.error ?? "Could not update password.");
        return;
      }
      setNotice(data.message ?? "Your password has been updated. You can now sign in.");
      setStep("done");
      setPassword("");
      setConfirm("");
      setOtp("");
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
          <p className="eyebrow">Account recovery</p>
          <h1 className="mt-1 font-serif text-2xl text-ink">
            {step === "otp"
              ? "Verify OTP & reset password"
              : step === "done"
                ? "Password updated"
                : "Forgot your password?"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {step === "otp"
              ? `Enter the 6-digit OTP sent to ${email} and choose a new password. Codes expire in 10 minutes.`
              : step === "done"
                ? "You can now sign in with your new password."
                : "Enter your account email and we will send a 6-digit OTP valid for 10 minutes."}
          </p>
          {step === "otp" ? (
            <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Didn&apos;t see the OTP in your inbox? Please check your <strong>Spam</strong> or <strong>Junk</strong> folder.
            </p>
          ) : null}

          {step === "email" ? (
            <form onSubmit={requestOtp} className="mt-5 space-y-4">
              <div>
                <label htmlFor="forgot-email" className="mb-1.5 block text-xs font-semibold text-ink">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="field pl-9"
                    placeholder="you@example.com"
                    autoComplete="email"
                  />
                </div>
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

              <button type="submit" disabled={busy} className="btn btn-primary w-full cursor-pointer">
                {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
                Send 6-digit OTP
              </button>
            </form>
          ) : null}

          {step === "otp" ? (
            <form onSubmit={submitNewPassword} className="mt-5 space-y-4">
              <div>
                <label htmlFor="forgot-otp" className="mb-1.5 block text-xs font-semibold text-ink">
                  6-digit OTP code
                </label>
                <input
                  id="forgot-otp"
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
              <div>
                <label htmlFor="forgot-new-password" className="mb-1.5 block text-xs font-semibold text-ink">
                  New password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="forgot-new-password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="field pl-9"
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="forgot-confirm-password" className="mb-1.5 block text-xs font-semibold text-ink">
                  Confirm new password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="forgot-confirm-password"
                    type="password"
                    required
                    minLength={8}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className="field pl-9"
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                  />
                </div>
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
                Verify OTP &amp; update password
              </button>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => requestOtp()}
                  disabled={busy || cooldown > 0}
                  className="inline-flex cursor-pointer items-center gap-1 font-semibold text-brand hover:underline disabled:cursor-not-allowed disabled:text-slate-400"
                >
                  <RefreshCw className={`h-3 w-3 ${busy ? "animate-spin" : ""}`} aria-hidden="true" />
                  {cooldown > 60
                    ? `Resend blocked (${Math.floor(cooldown / 60)}:${String(cooldown % 60).padStart(2, "0")})`
                    : cooldown > 0
                      ? `Resend OTP in ${cooldown}s`
                      : "Resend OTP"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setError("");
                    setNotice("");
                  }}
                  className="cursor-pointer text-muted hover:text-ink hover:underline"
                >
                  Change email
                </button>
              </div>
            </form>
          ) : null}

          {step === "done" && notice ? (
            <p className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-xs text-emerald-700" role="status">
              {notice}
            </p>
          ) : null}

          <div className="mt-5 flex items-center justify-center gap-4 border-t border-line pt-4 text-xs text-muted">
            <Link href="/writer/login" className="font-semibold text-brand hover:underline">
              Writer login
            </Link>
            <Link href="/admin/login" className="font-semibold text-brand hover:underline">
              Admin login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!token) {
      setError("Reset token is missing. Request a new password reset link.");
      return;
    }
    if (password.length < 8) {
      setError("Use at least 8 characters for your new password.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const response = await apiFetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not reset password.");
        return;
      }
      setNotice(data.message ?? "Your password has been updated. You can now sign in.");
      setPassword("");
      setConfirm("");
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
          <p className="eyebrow">Account recovery</p>
          <h1 className="mt-1 font-serif text-2xl text-ink">Set a new password</h1>
          <p className="mt-1 text-sm text-muted">
            Choose a strong password with at least 8 characters.
          </p>

          {!token ? (
            <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-xs text-amber-800">
              This reset link is missing a token.{" "}
              <Link href="/forgot-password" className="font-semibold underline">
                Request a new reset link
              </Link>
              .
            </div>
          ) : (
            <form onSubmit={submit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="reset-password" className="mb-1.5 block text-xs font-semibold text-ink">
                  New password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="reset-password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="field pl-9"
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="reset-confirm" className="mb-1.5 block text-xs font-semibold text-ink">
                  Confirm new password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="reset-confirm"
                    type="password"
                    required
                    minLength={8}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className="field pl-9"
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                  />
                </div>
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

              <button type="submit" disabled={busy} className="btn btn-primary w-full">
                {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
                Update password
              </button>
            </form>
          )}

          <div className="mt-5 flex items-center justify-center gap-4 border-t border-line pt-4 text-xs text-muted">
            <Link href="/writer/login" className="font-semibold text-brand hover:underline">
              Writer login
            </Link>
            <Link href="/admin/login" className="font-semibold text-brand hover:underline">
              Admin login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
