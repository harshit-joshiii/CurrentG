"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { createClient } from "@/lib/supabase/client";

function ForgotPasswordForm() {
  const searchParams = useSearchParams();
  const expiredLink = searchParams.get("error") === "link_expired";

  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(
    expiredLink
      ? "That reset link is invalid or has expired. Request a fresh link below."
      : null
  );
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/reset-password`;

      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        trimmedEmail,
        { redirectTo }
      );

      if (resetError) {
        const msg = resetError.message.toLowerCase();
        if (
          resetError.status === 429 ||
          msg.includes("rate limit") ||
          msg.includes("too many requests") ||
          msg.includes("for security purposes") ||
          msg.includes("only request this after")
        ) {
          setError(
            "Too many reset requests. Please wait a minute before trying again."
          );
        } else {
          setError(resetError.message);
        }
        return;
      }

      setSubmittedEmail(trimmedEmail);
    } catch {
      setError(
        "Something went wrong while sending the reset link. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="relative w-full max-w-md"
    >
      <div className="surface-card rounded-2xl p-6 sm:p-8">
        <div className="text-center mb-6">
          <div className="w-11 h-11 rounded-xl accent-chip flex items-center justify-center mx-auto mb-4">
            <KeyRound className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">
            Reset your <span className="text-accent-gradient">password</span>
          </h1>
          <p className="mt-1.5 text-sm text-[var(--fg-muted)]">
            Enter the email linked to your CurrentG account and we&apos;ll send
            you a secure reset link.
          </p>
        </div>

        {submittedEmail ? (
          <div className="space-y-5">
            <div
              role="status"
              className="rounded-xl border border-[var(--volt)]/40 bg-[var(--volt)]/10 p-4 text-center space-y-2.5"
            >
              <div className="w-10 h-10 mx-auto rounded-xl bg-[var(--volt)]/15 border border-[var(--volt)]/40 flex items-center justify-center text-[var(--volt)]">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-[var(--fg)]">
                Check your inbox for your password reset link
              </p>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                We sent reset instructions to{" "}
                <span className="font-mono text-[var(--fg)]">
                  {submittedEmail}
                </span>
                . If you don&apos;t see it in a minute, check your spam folder.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <Link
                href="/login"
                className="btn-primary-gradient w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold"
              >
                Back to Log in
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSubmittedEmail(null);
                  setError(null);
                }}
                className="w-full py-2.5 px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent-2)]/50 transition-colors cursor-pointer"
              >
                Use a different email
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="reset-email"
                className="block text-sm font-medium text-[var(--fg)]"
              >
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none w-4 h-4 text-[var(--fg-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reset-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] dark:bg-[var(--surface-subtle)]/60 pl-10 pr-3.5 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-[var(--accent)] transition-colors"
                />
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
                  Sending link…
                </>
              ) : (
                <>
                  Send reset link
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-[var(--fg-muted)]">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 font-semibold accent-label hover:underline underline-offset-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to log in
          </Link>
        </p>
      </div>
    </motion.div>
  );
}

export default function ForgotPasswordPage() {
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

        <Suspense
          fallback={
            <div className="surface-card rounded-2xl p-8 w-full max-w-md h-80 animate-pulse" />
          }
        >
          <ForgotPasswordForm />
        </Suspense>
      </main>
    </div>
  );
}
