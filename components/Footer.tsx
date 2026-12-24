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
    <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-12 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <Zap className="w-3.5 h-3.5 fill-current" />
          </div>
          <span className="font-semibold text-base text-zinc-900 dark:text-zinc-100">
            CurrentG
          </span>
        </div>

        <div className="flex items-center gap-6 text-sm text-zinc-600 dark:text-zinc-400">
          <Link href="/map" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
            Find Chargers
          </Link>
          <Link href="#how-it-works" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
            How it Works
          </Link>
          <Link href="#estimator" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
            Estimator
          </Link>
          <Link href="/login" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
            Log in
          </Link>
        </div>

        <p className="text-xs text-zinc-500 dark:text-zinc-500">
          &copy; {year} CurrentG. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
