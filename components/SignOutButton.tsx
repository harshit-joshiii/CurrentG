"use client";

import { Loader2, LogOut } from "lucide-react";
import { useLogoutTransition } from "@/components/LogoutTransitionContext";

type SignOutButtonProps = {
  className?: string;
  label?: string;
  onSignedOut?: () => void;
};

export function SignOutButton({
  className = "",
  label = "Sign Out",
  onSignedOut,
}: SignOutButtonProps) {
  const { triggerLogout, isLoggingOut } = useLogoutTransition();

  function handleSignOut() {
    triggerLogout(onSignedOut);
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={isLoggingOut}
      className={`inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] dark:bg-[var(--surface-subtle)] px-3.5 py-2 text-sm font-medium text-[var(--fg)] hover:border-red-500/40 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/5 transition-colors disabled:opacity-60 disabled:pointer-events-none cursor-pointer ${className}`}
    >
      {isLoggingOut ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <LogOut className="w-4 h-4" />
      )}
      <span>{isLoggingOut ? "Signing out…" : label}</span>
    </button>
  );
}
