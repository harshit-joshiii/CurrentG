"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Zap } from "lucide-react";

export function Footer() {
  const [year, setYear] = useState(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-lg accent-chip flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 fill-current" />
          </div>
          <span className="font-semibold text-base text-[var(--fg)]">
            Current<span className="text-accent-gradient font-bold">G</span>
          </span>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-medium text-[var(--fg-muted)]">
          <Link href="/map" className="hover-accent-label transition-colors">
            Find Chargers
          </Link>
          <Link href="#how-it-works" className="hover-accent-label transition-colors">
            How it Works
          </Link>
          <Link href="#estimator" className="hover-accent-label transition-colors">
            Estimator
          </Link>
          <Link href="/login" className="hover-accent-label transition-colors">
            Log in
          </Link>
        </nav>

        <p className="text-xs text-[var(--fg-muted)] text-center sm:text-right">
          &copy; {year} CurrentG. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
