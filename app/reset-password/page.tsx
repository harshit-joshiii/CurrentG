"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    async function verifySession() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!active) return;
        setHasRecoverySession(Boolean(user));
      } catch {
        if (!active) return;
        setHasRecoverySession(false);
      } finally {
        if (active) setCheckingSession(false);
      }
    }

    void verifySession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session?.user) {
        setHasRecoverySession(true);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => {
      router.push("/dashboard");
      router.refresh();
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [router, success]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please re-enter them.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        const msg = updateError.message.toLowerCase();
        if (
          updateError.status === 429 ||
          msg.includes("rate limit") ||
          msg.includes("too many requests")
        ) {
          setError("Too many attempts. Please wait a moment and try again.");
        } else if (
          msg.includes("session missing") ||
          msg.includes("auth session")
        ) {
          setError(
            "Your reset session has expired. Please request a new password reset link."
          );
          setHasRecoverySession(false);
        } else {
          setError(updateError.message);
        }
        return;
      }

      setPassword("");
      setConfirmPassword("");
      setSuccess(true);
    } catch {
      setError(
        "Something went wrong while updating your password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <Navbar />

      <main className="relative flex-1 flex items-center justify-center px-4 py-10 sm:py-16 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[36rem] h-[24rem] rounded-full blur-3xl opacity-70"
          style={{
            background:
              "radial-gradient(circle, var(--glow-1) 0%, var(--glow-2) 45%, transparent 72%)",
          }}
        />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full max-w-md"
        >
          <div className="surface-card rounded-2xl p-6 sm:p-8">
            <div className="text-center mb-6">
              <div className="w-11 h-11 rounded-xl accent-chip flex items-center justify-center mx-auto mb-4">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">
                Set a new <span className="text-accent-gradient">password</span>
              </h1>
              <p className="mt-1.5 text-sm text-[var(--fg-muted)]">
                Choose a strong password of at least 6 characters for your
                account.
              </p>
            </div>

            {success ? (
              <div className="space-y-5">
                <div
                  role="status"
                  className="rounded-xl border border-[var(--volt)]/40 bg-[var(--volt)]/10 p-4 text-center space-y-2.5"
                >
                  <div className="w-10 h-10 mx-auto rounded-xl bg-[var(--volt)]/15 border border-[var(--volt)]/40 flex items-center justify-center text-[var(--volt)]">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-[var(--fg)]">
                    Password updated successfully
                  </p>
                  <p className="text-xs text-[var(--fg-muted)]">
                    Redirecting you to your CurrentG dashboard…
                  </p>
                </div>

                <Link
                  href="/dashboard"
                  className="btn-primary-gradient w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold"
                >
                  Go to Dashboard
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : checkingSession ? (
              <div className="py-10 flex flex-col items-center justify-center gap-3 text-sm text-[var(--fg-muted)]">
                <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-2)]" />
                <span>Verifying your reset session…</span>
              </div>
            ) : !hasRecoverySession ? (
              <div className="space-y-4">
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-100"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
                  <p>
                    Open the password reset link from your email to continue, or
                    request a fresh link below.
                  </p>
                </div>

                <Link
                  href="/forgot-password"
                  className="btn-primary-gradient w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold"
                >
                  Request a new reset link
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <label
                    htmlFor="new-password"
                    className="block text-sm font-medium text-[var(--fg)]"
                  >
                    New password
                  </label>
                  <div className="relative">
                    <input
                      id="new-password"
                      name="new_password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] dark:bg-[var(--surface-subtle)]/60 pl-3.5 pr-10 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-[var(--accent)] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="confirm-password"
                    className="block text-sm font-medium text-[var(--fg)]"
                  >
                    Confirm password
                  </label>
                  <div className="relative">
                    <input
                      id="confirm-password"
                      name="confirm_password"
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your new password"
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] dark:bg-[var(--surface-subtle)]/60 pl-3.5 pr-10 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-[var(--accent)] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                    <p>{error}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary-gradient w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Updating password…
                    </>
                  ) : (
                    <>
                      Update password
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </motion.div>
      </main>
    </div>
  );
}
