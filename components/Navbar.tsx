"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Sun, Moon, Zap, Menu, X, Volume2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { playIgnitionSound } from "@/components/IgnitionSound";

export function Navbar() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-[var(--surface)]/85 backdrop-blur-md border-b border-[var(--border)] shadow-[inset_0_-1px_0_0_var(--border)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2 group shrink-0">
          <div className="w-8 h-8 rounded-lg accent-chip flex items-center justify-center group-hover:scale-105 transition-transform">
            <Zap className="w-4 h-4 fill-current" />
          </div>
          <span className="font-semibold text-lg tracking-tight text-[var(--fg)]">
            Current<span className="text-accent-gradient font-bold">G</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[var(--fg-muted)]">
          <Link href="/map" className="hover-accent-label transition-colors">
            Find Chargers
          </Link>
          <Link href="#how-it-works" className="hover-accent-label transition-colors">
            How it Works
          </Link>
          <Link href="#estimator" className="hover-accent-label transition-colors">
            Host Estimator
          </Link>
        </nav>

        {/* Right Actions */}
        <div className="hidden md:flex items-center gap-3">
          <button
            type="button"
            onClick={playIgnitionSound}
            aria-label="Play ignition sound"
            title="Play ignition sound"
            className="p-2 rounded-lg text-[var(--fg-muted)] hover-accent-label hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
          </button>
          {mounted && (
            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              aria-label="Toggle Theme"
              className="p-2 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
            >
              {resolvedTheme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}
          <Link
            href="/login"
            className="text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors px-3 py-2 rounded-lg hover:bg-[var(--surface-subtle)]"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="btn-primary-gradient text-sm font-semibold px-4 py-2 rounded-lg"
          >
            Get Started
          </Link>
        </div>

        {/* Mobile Actions */}
        <div className="flex md:hidden items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={playIgnitionSound}
            aria-label="Play ignition sound"
            title="Play ignition sound"
            className="p-2 rounded-lg text-[var(--fg-muted)] hover-accent-label hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
          </button>
          {mounted && (
            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              aria-label="Toggle Theme"
              className="p-2 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
            >
              {resolvedTheme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle Menu"
            className="p-2 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="md:hidden border-b border-[var(--border)] bg-[var(--surface)] px-4 py-6 space-y-4"
          >
            <Link
              href="/map"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-base font-medium text-[var(--fg)] hover-accent-label transition-colors"
            >
              Find Chargers
            </Link>
            <Link
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-base font-medium text-[var(--fg)] hover-accent-label transition-colors"
            >
              How it Works
            </Link>
            <Link
              href="#estimator"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-base font-medium text-[var(--fg)] hover-accent-label transition-colors"
            >
              Host Estimator
            </Link>
            <div className="pt-4 border-t border-[var(--border)] flex flex-col gap-3">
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
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
