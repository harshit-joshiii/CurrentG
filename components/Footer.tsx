"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Zap } from "lucide-react";

const emptySubscribe = () => () => {};

export function Footer() {
  const year = useSyncExternalStore(
    emptySubscribe,
    () => new Date().getFullYear(),
    () => 2026
  );

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 py-10 lg:border-x lg:border-[var(--border)]/40 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-lg accent-chip flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 fill-current" />
          </div>
          <span className="font-display font-bold text-base text-[var(--fg)]">
            Current<span className="text-accent-gradient">G</span>
          </span>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm font-medium text-[var(--fg-muted)]">
          <Link href="/map" className="hover-accent-label transition-colors">
            Find Chargers
          </Link>
          <Link
            href="#how-it-works"
            className="hover-accent-label transition-colors"
          >
            How it Works
          </Link>
          <Link
            href="#estimator"
            className="hover-accent-label transition-colors"
          >
            Estimator
          </Link>
          <Link href="/login" className="hover-accent-label transition-colors">
            Log in
          </Link>
        </nav>

        <p className="text-xs font-mono text-[var(--fg-muted)] text-center sm:text-right">
          &copy; {year} CurrentG. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
