"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowRight,
  Car,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  PlugZap,
  Zap,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { createClient } from "@/lib/supabase/client";

type Role = "driver" | "host";

function parseInitialRole(value: string | null): Role {
  return value?.trim().toLowerCase() === "host" ? "host" : "driver";
}

function SignupFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlRoleParam = searchParams.get("role");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<Role>(() => parseInitialRole(urlRoleParam));
  const [error, setError] = useState<string | null>(null);
  const [isExistingEmail, setIsExistingEmail] = useState(false);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(
    null
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const normalized = urlRoleParam?.trim().toLowerCase();
    if (normalized !== "host" && normalized !== "driver") return;
    const timer = window.setTimeout(() => {
      setRole(normalized);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [urlRoleParam]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setFullName("");
      setEmail("");
      setPassword("");
      setShowPassword(false);
      setError(null);
      setIsExistingEmail(false);
      setConfirmationMessage(null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setIsExistingEmail(false);
    setConfirmationMessage(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) {
      setError("Please enter your full name.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
            role,
          },
        },
      });

      if (signUpError) {
        const msg = signUpError.message.toLowerCase();
        if (
          msg.includes("already registered") ||
          msg.includes("already exists") ||
          msg.includes("user already")
        ) {
          setIsExistingEmail(true);
          setError("This email is already registered.");
        } else {
          setError(signUpError.message);
        }
        return;
      }

      // When email confirmation is enabled, Supabase returns an empty identities array for existing emails.
      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setIsExistingEmail(true);
        setError("This email is already registered.");
        return;
      }

      setFullName("");
      setEmail("");
      setPassword("");
      setShowPassword(false);

      if (data.session) {
        router.push("/dashboard");
        router.refresh();
        return;
      }

      // If Supabase requires email confirmation before creating a session
      setConfirmationMessage(
        "Account created! Please check your email to confirm your address, then log in."
      );
    } catch {
      setError("Something went wrong while creating your account. Please try again.");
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
            {/* Header */}
            <div className="text-center mb-6">
              <div className="w-11 h-11 rounded-xl accent-chip flex items-center justify-center mx-auto mb-4">
                <Zap className="w-5 h-5 fill-current" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">
                Create your{" "}
                <span className="text-accent-gradient">CurrentG</span> account
              </h1>
              <p className="mt-1.5 text-sm text-[var(--fg-muted)]">
                Choose how you want to power up your journey.
              </p>
            </div>

            {confirmationMessage ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-800 dark:text-emerald-200 space-y-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                  <p>{confirmationMessage}</p>
                </div>
                <Link
                  href="/login"
                  className="btn-primary-gradient w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold"
                >
                  Go to Log in
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                autoComplete="off"
                className="space-y-4"
                noValidate
              >
                {/* Role Selector */}
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium text-[var(--fg)]">
                    I am signing up as
                  </legend>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setRole("driver")}
                      aria-pressed={role === "driver"}
                      className={`group text-left rounded-xl p-3.5 border transition-colors cursor-pointer ${
                        role === "driver"
                          ? "border-[var(--accent)] bg-[var(--glow-1)] dark:bg-[var(--surface-subtle)] ring-1 ring-[var(--accent)]/40"
                          : "border-[var(--border)] bg-[var(--bg)] dark:bg-[var(--surface-subtle)]/50 hover:border-[var(--accent)]/50"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                            role === "driver"
                              ? "bg-[var(--accent)] text-white"
                              : "bg-[var(--surface-subtle)] dark:bg-[var(--surface)] text-[var(--fg-muted)]"
                          }`}
                        >
                          <Car className="w-4 h-4" />
                        </div>
                        <span
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                            role === "driver"
                              ? "border-[var(--accent)]"
                              : "border-[var(--border)]"
                          }`}
                        >
                          {role === "driver" && (
                            <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
                          )}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-[var(--fg)]">
                        EV Driver
                      </div>
                      <div className="text-xs text-[var(--fg-muted)] mt-0.5 leading-snug">
                        Find & book nearby chargers
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRole("host")}
                      aria-pressed={role === "host"}
                      className={`group text-left rounded-xl p-3.5 border transition-colors cursor-pointer ${
                        role === "host"
                          ? "border-[var(--accent)] bg-[var(--glow-1)] dark:bg-[var(--surface-subtle)] ring-1 ring-[var(--accent)]/40"
                          : "border-[var(--border)] bg-[var(--bg)] dark:bg-[var(--surface-subtle)]/50 hover:border-[var(--accent)]/50"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                            role === "host"
                              ? "bg-[var(--accent)] text-white"
                              : "bg-[var(--surface-subtle)] dark:bg-[var(--surface)] text-[var(--fg-muted)]"
                          }`}
                        >
                          <PlugZap className="w-4 h-4" />
                        </div>
                        <span
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                            role === "host"
                              ? "border-[var(--accent)]"
                              : "border-[var(--border)]"
                          }`}
                        >
                          {role === "host" && (
                            <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
                          )}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-[var(--fg)]">
                        Charger Host
                      </div>
                      <div className="text-xs text-[var(--fg-muted)] mt-0.5 leading-snug">
                        List your charger & earn
                      </div>
                    </button>
                  </div>
                </fieldset>

                {/* Full Name */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="full-name"
                    className="block text-sm font-medium text-[var(--fg)]"
                  >
                    Full name
                  </label>
                  <input
                    id="full-name"
                    name="currentg_full_name"
                    type="text"
                    required
                    autoComplete="off"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] dark:bg-[var(--surface-subtle)]/60 px-3.5 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-[var(--accent)] transition-colors"
                  />
                </div>

                {/* Email */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-[var(--fg)]"
                  >
                    Email address
                  </label>
                  <input
                    id="email"
                    name="currentg_email"
                    type="email"
                    required
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] dark:bg-[var(--surface-subtle)]/60 px-3.5 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-[var(--accent)] transition-colors"
                  />
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-[var(--fg)]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      name="currentg_pass"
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

                {/* Inline Error */}
                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <p>
                      {error}{" "}
                      {isExistingEmail && (
                        <Link
                          href="/login"
                          className="font-semibold underline underline-offset-2 hover:opacity-80"
                        >
                          Log in instead
                        </Link>
                      )}
                    </p>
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
                      Creating account…
                    </>
                  ) : (
                    <>
                      Create {role === "host" ? "Host" : "Driver"} Account
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            <p className="mt-6 text-center text-sm text-[var(--fg-muted)]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold accent-label hover:underline underline-offset-2"
              >
                Log in
              </Link>
            </p>
          </div>
        </motion.div>
  );
}

function SignupFormFallback() {
  return (
    <div className="relative w-full max-w-md surface-card rounded-2xl p-6 sm:p-8 flex items-center justify-center min-h-[28rem]">
      <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-2)]" />
    </div>
  );
}

export default function SignupPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <Navbar />

      <main className="relative flex-1 flex items-center justify-center px-4 py-10 sm:py-16 overflow-hidden">
        {/* Subtle ambient theme glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[36rem] h-[24rem] rounded-full blur-3xl opacity-70"
          style={{
            background:
              "radial-gradient(circle, var(--glow-1) 0%, var(--glow-2) 45%, transparent 72%)",
          }}
        />

        <Suspense fallback={<SignupFormFallback />}>
          <SignupFormContent />
        </Suspense>
      </main>
    </div>
  );
}
