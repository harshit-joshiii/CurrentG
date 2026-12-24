"use client";

import { motion } from "motion/react";
import { Search, CheckCircle2, Zap } from "lucide-react";

const steps = [
  {
    icon: Search,
    title: "1. Discover",
    description: "Search for available private and semi-public chargers nearby on our real-time interactive map with transparent pricing.",
  },
  {
    icon: CheckCircle2,
    title: "2. Request & Approve",
    description: "Select your preferred slot, submit a charging request, and get instant approval from verified neighborhood hosts.",
  },
  {
    icon: Zap,
    title: "3. Charge",
    description: "Plug in, track your charging progress seamlessly from your phone, and complete secure digital payments.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-12 md:py-16 px-4 sm:px-6 bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800/80">
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-2">
            Simple Process
          </h2>
          <p className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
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
                className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col items-start"
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                  {step.title}
                </h3>
                <p className="text-zinc-600 dark:text-zinc-400 text-sm leading-relaxed">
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
