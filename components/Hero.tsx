"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { ArrowRight, MapPin, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { ElectricCore3D } from "@/components/ElectricCore3D";

const capabilityPills = [
  { icon: Zap, label: "15A · Type-2 · CCS2" },
  { icon: ShieldCheck, label: "Host-Approved Slots" },
  { icon: MapPin, label: "Live Map Discovery" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-24 pb-12 lg:py-16 px-4 sm:px-6 border-b border-zinc-200/70 dark:border-zinc-800/70">
      {/* Faint engineering grid background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(113,113,122,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(113,113,122,0.12)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(161,161,170,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(161,161,170,0.08)_1px,transparent_1px)] bg-[size:36px_36px] [mask-image:radial-gradient(ellipse_80%_75%_at_50%_50%,#000_55%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 w-[340px] h-[340px] lg:w-[520px] lg:h-[520px] rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 blur-3xl"
      />

      <div className="relative z-10 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 text-left">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-medium mb-4"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Peer-to-Peer EV Charging Network</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: "easeOut" }}
              className="text-3xl sm:text-5xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100 leading-[1.08] mb-4"
            >
              Share your charger.{" "}
              <span className="text-emerald-600 dark:text-emerald-400">
                Power your neighborhood.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.16, ease: "easeOut" }}
              className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-xl leading-relaxed mb-6"
            >
              Book verified neighborhood chargers on demand or list your home socket to earn steady income while you&apos;re parked away.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.24, ease: "easeOut" }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6"
            >
              <Link
                href="/map"
                className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm sm:text-base px-5 py-3 rounded-xl shadow-sm transition-colors"
              >
                <span>Find a Charger</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="#estimator"
                className="inline-flex items-center justify-center gap-2 bg-white/90 hover:bg-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-medium text-sm sm:text-base px-5 py-3 rounded-xl transition-colors border border-zinc-200 dark:border-zinc-800"
              >
                <span>List Your Charger</span>
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.32, ease: "easeOut" }}
              className="flex flex-wrap items-center gap-2"
            >
              {capabilityPills.map((pill) => {
                const Icon = pill.icon;
                return (
                  <span
                    key={pill.label}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100/90 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    <Icon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{pill.label}</span>
                  </span>
                );
              })}
            </motion.div>
          </div>

          {/* Right Column */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.14, ease: "easeOut" }}
            className="lg:col-span-6"
          >
            <div className="relative h-[340px] sm:h-[420px] lg:h-[460px] rounded-2xl border border-zinc-300/70 dark:border-zinc-800 bg-zinc-950/95 backdrop-blur-xl shadow-2xl overflow-hidden">
              {/* Internal radial glow + framing grid */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(16,185,129,0.16),rgba(6,182,212,0.06)_42%,rgba(9,9,11,0.92)_80%)]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:28px_28px] [mask-image:radial-gradient(circle_at_50%_50%,#000_40%,transparent_90%)]"
              />

              <ElectricCore3D className="z-10" />

              {/* Corner Telemetry Badges */}
              <div className="pointer-events-none absolute top-3.5 left-3.5 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-emerald-500/30 bg-zinc-950/75 backdrop-blur-md text-[11px] font-mono font-medium tracking-wider text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>LIVE GRID</span>
              </div>

              <div className="pointer-events-none absolute top-3.5 right-3.5 z-20 inline-flex items-center px-2.5 py-1 rounded-md border border-zinc-700/80 bg-zinc-950/75 backdrop-blur-md text-[11px] font-mono font-medium tracking-wider text-cyan-300">
                22 kW AC
              </div>

              <div className="pointer-events-none absolute bottom-3.5 left-3.5 z-20 inline-flex items-center px-2.5 py-1 rounded-md border border-zinc-700/80 bg-zinc-950/75 backdrop-blur-md text-[11px] font-mono font-medium tracking-wider text-zinc-200">
                400V FAST
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
