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
      className="relative overflow-hidden py-12 md:py-16 px-4 sm:px-6 bg-[var(--surface-subtle)] border-b border-[var(--border)]"
    >
      {/* Subtle dual-tone radial studio lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-1/4 w-[28rem] h-[22rem] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, var(--glow-1) 0%, transparent 72%)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 right-1/4 w-[26rem] h-[20rem] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, var(--glow-2) 0%, transparent 72%)" }}
      />

      <div className="relative z-10 max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-xs sm:text-sm font-semibold uppercase tracking-wider accent-label mb-2">
            Simple Process
          </h2>
          <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--fg)]">
            How VoltShare works
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: idx * 0.12, ease: "easeOut" }}
                className="surface-card group p-6 rounded-2xl flex flex-col items-start hover:-translate-y-0.5"
              >
                <div className="w-11 h-11 rounded-xl accent-chip flex items-center justify-center mb-4 transition-transform group-hover:scale-105">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold text-[var(--fg)] mb-2">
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
