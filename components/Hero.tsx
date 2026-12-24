"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { ArrowRight, MapPin, ShieldCheck, Sparkles, Zap } from "lucide-react";

const connectorPills = [
  { icon: Zap, label: "15A · Type-2 · CCS2" },
  { icon: ShieldCheck, label: "Host-Approved Slots" },
  { icon: MapPin, label: "Live Map Discovery" },
];

export function Hero() {
  return (
    <section className="relative overflow-x-clip pt-24 pb-8 px-4 sm:px-6 bg-[var(--bg)]">
      {/* Subtle architectural grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:40px_40px] opacity-55 dark:opacity-40 [mask-image:radial-gradient(ellipse_75%_80%_at_50%_40%,#000_35%,transparent_100%)]"
      />
      {/* Dual-tone studio radial glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/4 w-[24rem] sm:w-[36rem] h-[20rem] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, var(--glow-1) 0%, transparent 72%)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 right-1/4 w-[22rem] sm:w-[32rem] h-[18rem] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, var(--glow-2) 0%, transparent 72%)" }}
      />

      <div className="relative z-10 max-w-4xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="accent-chip inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-3.5"
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Peer-to-Peer EV Charging Network</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.06, ease: "easeOut" }}
          className="text-3xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight text-[var(--fg)] leading-[1.06] mb-3"
        >
          Charge smarter with{" "}
          <span className="text-accent-gradient pb-[0.06em]">CurrentG</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.12, ease: "easeOut" }}
          className="text-sm sm:text-base text-[var(--fg-muted)] max-w-2xl mx-auto leading-relaxed mb-5"
        >
          Book verified neighborhood EV chargers on demand or share your home socket for effortless passive income.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.18, ease: "easeOut" }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 mb-5"
        >
          <Link
            href="/map"
            className="btn-primary-gradient inline-flex items-center justify-center gap-2 font-semibold text-sm px-5 py-2.5 rounded-xl"
          >
            <span>Find a Charger</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/signup"
            className="surface-card inline-flex items-center justify-center gap-2 text-[var(--fg)] hover:bg-[var(--surface-subtle)] font-medium text-sm px-5 py-2.5 rounded-xl"
          >
            <span>List Your Charger</span>
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.24, ease: "easeOut" }}
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {connectorPills.map((pill) => {
            const Icon = pill.icon;
            return (
              <span
                key={pill.label}
                className="surface-card inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-medium text-[var(--fg-muted)]"
              >
                <Icon className="w-3.5 h-3.5 accent-label shrink-0" />
                <span>{pill.label}</span>
              </span>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
