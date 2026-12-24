"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Home,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  X,
  Zap,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useAuthRole } from "@/lib/useAuthRole";
import { useLogoutTransition } from "@/components/LogoutTransitionContext";
import { NotificationBell } from "@/components/NotificationBell";

export function Navbar() {
  const pathname = usePathname();
  const { isAuthenticated, isHost, authChecked } = useAuthRole();
  const { triggerLogout, isLoggingOut } = useLogoutTransition();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const showHostNav = authChecked && isHost;
  const isHomeActive = pathname === "/";
  const isMapActive = pathname === "/map" || pathname.startsWith("/map/");
  const isDashboardActive =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");

  const primaryTab = showHostNav
    ? {
        label: "Requests",
        href: "/dashboard?tab=requests",
        active: isDashboardActive,
      }
    : {
        label: "Find Chargers",
        href: "/map",
        active: isMapActive,
      };

  const centerLinks = [
    primaryTab,
    { label: "How it Works", href: "/#how-it-works", active: false },
    { label: "Host Estimator", href: "/#estimator", active: false },
  ];

  function handleLogout() {
    triggerLogout(() => setMobileMenuOpen(false));
  }

  return (
    <header className="sticky top-0 z-40 bg-[var(--surface)]/85 backdrop-blur-md border-b border-[var(--border)] shadow-[inset_0_-1px_0_0_var(--border)]">
      <div className="max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 lg:border-x lg:border-[var(--border)]/40 h-16 flex items-center justify-between lg:grid lg:grid-cols-3 gap-4">
        {/* Left: Brand logo + crisp Home icon button */}
        <div className="flex items-center gap-2.5 sm:gap-3 justify-self-start shrink-0">
          <Link href="/" className="flex items-center gap-2 group shrink-0">
            <div className="w-8 h-8 rounded-lg accent-chip flex items-center justify-center group-hover:scale-105 transition-transform">
              <Zap className="w-4 h-4 fill-current" />
            </div>
            <span className="font-display font-bold text-lg tracking-tight text-[var(--fg)]">
              Current<span className="text-accent-gradient">G</span>
            </span>
          </Link>

          <Link
            href="/"
            aria-label="Home"
            aria-current={isHomeActive ? "page" : undefined}
            title="Home"
            className={`inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg border text-xs font-medium transition-colors shrink-0 ${
              isHomeActive
                ? "border-[var(--accent-2)]/55 bg-[var(--accent-2)]/12 text-[var(--accent-2)] shadow-[0_0_14px_-4px_rgba(34,211,238,0.4)]"
                : "border-[var(--border)] bg-[var(--bg)]/60 text-[var(--fg-muted)] hover:text-[var(--accent-2)] hover:border-[var(--accent-2)]/50 hover:bg-[var(--surface-subtle)]"
            }`}
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>Home</span>
          </Link>
        </div>

        {/* Center: 3 equally spaced navigation tabs */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center justify-center gap-8 text-sm font-medium whitespace-nowrap"
        >
          {centerLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              aria-current={link.active ? "page" : undefined}
              className={`relative px-2 py-1.5 transition-colors ${
                link.active
                  ? "text-[var(--accent-2)]"
                  : "text-[var(--fg-muted)] hover-accent-label"
              }`}
            >
              <span>{link.label}</span>
              {link.active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2 -bottom-0.5 h-0.5 rounded-full bg-[var(--accent-2)] shadow-[0_0_10px_var(--accent-2)]"
                />
              )}
            </Link>
          ))}
        </nav>

        {/* Right: Auth actions aligned cleanly to the right */}
        <div className="hidden lg:flex items-center justify-end gap-2.5 justify-self-end whitespace-nowrap">
          {authChecked && isAuthenticated ? (
            <>
              <NotificationBell />
              <Link
                href="/dashboard"
                aria-current={isDashboardActive ? "page" : undefined}
                className={`btn-primary-gradient inline-flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-lg ${
                  isDashboardActive
                    ? "ring-2 ring-[var(--accent-2)]/70 shadow-[0_0_22px_-4px_rgba(34,211,238,0.5),0_8px_24px_-6px_rgba(59,130,246,0.45)]"
                    : isHost
                      ? "ring-1 ring-[var(--volt)]/60 shadow-[0_0_22px_-4px_rgba(163,230,53,0.45),0_8px_24px_-6px_rgba(59,130,246,0.45)]"
                      : ""
                }`}
              >
                {isHost && (
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[var(--volt)] shadow-[0_0_8px_var(--volt)]"
                  />
                )}
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--fg-muted)] hover:text-red-400 transition-colors px-3 py-2 rounded-lg hover:bg-red-500/5 border border-transparent hover:border-red-500/25 disabled:opacity-60 cursor-pointer"
              >
                {isLoggingOut ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LogOut className="w-4 h-4" />
                )}
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                aria-current={pathname === "/login" ? "page" : undefined}
                className={`text-sm font-medium transition-colors px-3 py-2 rounded-lg hover:bg-[var(--surface-subtle)] ${
                  pathname === "/login"
                    ? "text-[var(--accent-2)] bg-[var(--surface-subtle)]"
                    : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="btn-primary-gradient text-sm font-semibold px-4 py-2 rounded-lg"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile / Tablet Actions + Hamburger */}
        <div className="flex lg:hidden items-center gap-2 shrink-0">
          {authChecked && isAuthenticated && <NotificationBell />}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle Menu"
            className="p-2 rounded-lg border border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="lg:hidden border-b border-[var(--border)] bg-[var(--surface)] px-5 sm:px-8 py-6 space-y-2"
          >
            {centerLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                aria-current={link.active ? "page" : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className={`block rounded-xl px-3 py-2 text-base font-medium transition-colors ${
                  link.active
                    ? "bg-[var(--accent-2)]/12 text-[var(--accent-2)] border border-[var(--accent-2)]/30"
                    : "text-[var(--fg)] hover-accent-label hover:bg-[var(--surface-subtle)]/60"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-4 mt-2 border-t border-[var(--border)] flex flex-col gap-3">
              {authChecked && isAuthenticated ? (
                <>
                  <Link
                    href="/dashboard"
                    aria-current={isDashboardActive ? "page" : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`btn-primary-gradient inline-flex items-center justify-center gap-2 text-center py-2.5 text-sm font-semibold rounded-lg ${
                      isDashboardActive
                        ? "ring-2 ring-[var(--accent-2)]/70"
                        : isHost
                          ? "ring-1 ring-[var(--volt)]/60"
                          : ""
                    }`}
                  >
                    {isHost && (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[var(--volt)] shadow-[0_0_8px_var(--volt)]"
                      />
                    )}
                    <LayoutDashboard className="w-4 h-4" />
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="inline-flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-[var(--fg)] hover:text-red-400 hover:bg-red-500/5 rounded-lg border border-[var(--border)] hover:border-red-500/30 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {isLoggingOut ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <LogOut className="w-4 h-4" />
                    )}
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center py-2.5 text-sm font-medium text-[var(--fg)] hover:bg-[var(--surface-subtle)] rounded-lg border border-[var(--border)] transition-colors"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-primary-gradient text-center py-2.5 text-sm font-semibold rounded-lg"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
