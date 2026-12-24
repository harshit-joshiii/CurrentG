"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Zap } from "lucide-react";

const emptySubscribe = () => () => {};

const FOOTER_LINKS = [
  { label: "Find Chargers", href: "/map" },
  { label: "How it Works", href: "/#how-it-works" },
  { label: "Estimator", href: "/#estimator" },
  { label: "Dashboard", href: "/dashboard" },
  { label: "Log in", href: "/login" },
  { label: "Sign up", href: "/signup" },
] as const;

export function Footer() {
  const year = useSyncExternalStore(
    emptySubscribe,
    () => new Date().getFullYear(),
    () => 2026
  );

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 py-10 lg:border-x lg:border-[var(--border)]/40 flex flex-col sm:flex-row items-center justify-between gap-6">
        <Link href="/" className="flex items-center gap-2 shrink-0 group">
          <div className="w-7 h-7 rounded-lg accent-chip flex items-center justify-center group-hover:scale-105 transition-transform">
            <Zap className="w-3.5 h-3.5 fill-current" />
          </div>
          <span className="font-display font-bold text-base text-[var(--fg)]">
            Current<span className="text-accent-gradient">G</span>
          </span>
        </Link>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-6 sm:gap-x-7 gap-y-2 text-sm font-medium text-[var(--fg-muted)]"
        >
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hover-accent-label transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <p className="text-xs font-mono text-[var(--fg-muted)] text-center sm:text-right">
          &copy; {year} CurrentG. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
