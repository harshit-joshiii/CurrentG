"use client";

import { motion } from "motion/react";
import { Search, CheckCircle2, Zap } from "lucide-react";

const steps = [
  {
    icon: Search,
    title: "1. Discover",
    description:
      "Search for available private and semi-public chargers nearby on our real-time interactive map with transparent pricing.",
  },
  {
    icon: CheckCircle2,
    title: "2. Request & Approve",
    description:
      "Select your preferred slot, submit a charging request, and get instant approval from verified neighborhood hosts.",
  },
  {
    icon: Zap,
    title: "3. Charge",
    description:
      "Plug in, track your charging progress seamlessly from your phone, and complete secure digital payments.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="relative overflow-hidden bg-[var(--surface-subtle)] border-b border-[var(--border)]"
    >
      {/* Subtle dual-tone radial studio lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-1/4 w-[28rem] h-[22rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, var(--glow-1) 0%, transparent 72%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 right-1/4 w-[26rem] h-[20rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, var(--glow-2) 0%, transparent 72%)",
        }}
      />

      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 py-14 md:py-20 lg:border-x lg:border-[var(--border)]/40">
        {/* Side telemetry ticks */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden xl:flex flex-col items-start gap-2 absolute left-3 top-14 font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--fg-muted)]/40 select-none"
        >
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-px bg-[var(--accent-2)]/50" />
            FLOW·03
          </span>
          <span className="w-3.5 h-px bg-[var(--border)]" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none hidden xl:flex flex-col items-end gap-2 absolute right-3 bottom-14 font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--fg-muted)]/40 select-none"
        >
          <span className="flex items-center gap-1.5">
            SYNC·99.9
            <span className="w-2.5 h-px bg-[var(--volt)]/55" />
          </span>
          <span className="w-3.5 h-px bg-[var(--border)]" />
        </div>

        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-xs sm:text-sm font-mono font-semibold uppercase tracking-widest accent-label mb-2">
            Simple Process
          </h2>
          <p className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[var(--fg)]">
            How VoltShare works
          </p>
        </div>

        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: 0.5,
                  delay: idx * 0.12,
                  ease: "easeOut",
                }}
                className="surface-card group p-7 rounded-2xl flex flex-col items-start hover:-translate-y-0.5"
              >
                <div className="w-11 h-11 rounded-xl accent-chip flex items-center justify-center mb-4 transition-transform group-hover:scale-105">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-semibold text-[var(--fg)] mb-2">
                  {step.title}
                </h3>
                <p className="text-[var(--fg-muted)] text-sm leading-relaxed">
                  {step.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
