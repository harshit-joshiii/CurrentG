"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  BellRing,
  Car,
  CheckCircle2,
  MapPin,
  PlugZap,
  SlidersHorizontal,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useAuthRole } from "@/lib/useAuthRole";

type Audience = "drivers" | "hosts";

interface FlowStep {
  icon: LucideIcon;
  step: string;
  title: string;
  description: string;
}

const FLOWS: Record<Audience, FlowStep[]> = {
  drivers: [
    {
      icon: MapPin,
      step: "STEP 01",
      title: "1. Discover Nearby",
      description:
        "Browse live neighborhood chargers on the interactive map, filter by 15A, Type-2, or CCS2, and sort nearest-first.",
    },
    {
      icon: CheckCircle2,
      step: "STEP 02",
      title: "2. Request a Slot",
      description:
        "Review hourly pricing and charger power, choose your charging duration, and send a booking request directly to the host.",
    },
    {
      icon: Zap,
      step: "STEP 03",
      title: "3. Get Approved & Charge",
      description:
        "Receive real-time approval notifications, follow every booking status in your dashboard, and plug in with confidence.",
    },
  ],
  hosts: [
    {
      icon: PlugZap,
      step: "STEP 01",
      title: "1. List Your Charger",
      description:
        "Add your parking bay location, connector type, power rating, and hourly rate right from your Host Control Center.",
    },
    {
      icon: BellRing,
      step: "STEP 02",
      title: "2. Approve Requests",
      description:
        "Get instant alerts when nearby EV drivers request your bay and approve or decline upcoming slots with a single tap.",
    },
    {
      icon: SlidersHorizontal,
      step: "STEP 03",
      title: "3. Track & Manage",
      description:
        "Toggle live availability on the map anytime, keep your schedule under control, and review your full booking history.",
    },
  ],
};

export function HowItWorks() {
  const { isHost, authChecked } = useAuthRole();
  const [selectedAudience, setSelectedAudience] = useState<Audience | null>(
    null
  );

  const isSignedInHost = authChecked && isHost;
  const audience: Audience =
    selectedAudience ?? (isSignedInHost ? "hosts" : "drivers");
  const steps = FLOWS[audience];

  const cta =
    audience === "drivers"
      ? { href: "/map", label: "Explore Live Charger Map" }
      : isSignedInHost
        ? { href: "/dashboard?tab=chargers", label: "Manage Your Chargers" }
        : { href: "/signup?role=host", label: "Become a Charger Host" };

  return (
    <section
      id="how-it-works"
      className="relative scroll-mt-16 overflow-hidden bg-[var(--surface-subtle)] border-b border-[var(--border)]"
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

        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-xs sm:text-sm font-mono font-semibold uppercase tracking-widest accent-label mb-2">
            Simple Process
          </h2>
          <p className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[var(--fg)] mb-6">
            How CurrentG works
          </p>

          {/* Interactive Role Toggle Tabs */}
          <div
            role="tablist"
            aria-label="How CurrentG works flow selector"
            className="inline-flex items-center gap-1 p-1 rounded-full bg-[var(--surface)]/90 border border-[var(--border)] shadow-[inset_0_1px_0_0_rgba(241,245,255,0.06)]"
          >
            {(
              [
                { id: "drivers", label: "For Drivers", Icon: Car },
                { id: "hosts", label: "For Hosts", Icon: PlugZap },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = audience === id;
              return (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setSelectedAudience(id)}
                  className={`relative inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? "text-[var(--accent-2)]"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="how-it-works-tab-indicator"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-full bg-[var(--accent-2)]/14 border border-[var(--accent-2)]/45 shadow-[0_0_16px_-4px_rgba(34,211,238,0.35)]"
                    />
                  )}
                  <Icon className="relative z-10 w-3.5 h-3.5 shrink-0" />
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={audience}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8"
          >
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.35,
                    delay: idx * 0.06,
                    ease: "easeOut",
                  }}
                  className="surface-card group p-7 rounded-2xl flex flex-col items-start hover:-translate-y-0.5"
                >
                  <div className="w-full flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-xl accent-chip flex items-center justify-center transition-transform group-hover:scale-105">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-mono text-[10px] tracking-[0.18em] text-[var(--fg-muted)]/70">
                      {step.step}
                    </span>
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
          </motion.div>
        </AnimatePresence>

        <div className="mt-10 flex justify-center">
          <Link
            href={cta.href}
            className="btn-primary-gradient inline-flex items-center justify-center gap-2 font-semibold text-sm px-6 py-3 rounded-xl"
          >
            <span>{cta.label}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
