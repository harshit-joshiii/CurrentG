"use client";

import { motion } from "motion/react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Inbox,
  LayoutDashboard,
  MapPin,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useAuthRole } from "@/lib/useAuthRole";

type HeroPill = {
  label: string;
  href: string;
  Icon: LucideIcon;
};

const DRIVER_PILLS: HeroPill[] = [
  {
    label: "Chargers near me",
    href: "/map?locate=1",
    Icon: MapPin,
  },
  {
    label: "15A · Type-2 · CCS2",
    href: "/map#filters",
    Icon: Zap,
  },
  {
    label: "Host-Approved Slots",
    href: "/#how-it-works",
    Icon: ShieldCheck,
  },
];

const HOST_PILLS: HeroPill[] = [
  {
    label: "Incoming Requests",
    href: "/dashboard?tab=requests",
    Icon: Inbox,
  },
  {
    label: "Manage Chargers",
    href: "/dashboard?tab=chargers",
    Icon: LayoutDashboard,
  },
  {
    label: "Earnings Estimator",
    href: "/#estimator",
    Icon: TrendingUp,
  },
];

const HERO_PILL_CLASS =
  "group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-medium text-[var(--fg)]/90 bg-[var(--surface)]/75 border border-[var(--border)] backdrop-blur-md shadow-[inset_0_1px_0_0_rgba(241,245,255,0.06)] hover:text-[var(--accent-2)] hover:border-[var(--accent-2)]/60 hover:bg-[var(--surface-subtle)]/85 hover:shadow-[0_0_18px_-4px_rgba(34,211,238,0.38),inset_0_1px_0_0_rgba(241,245,255,0.1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-2)] transition-all duration-200";

export function Hero() {
  const { isHost, authChecked } = useAuthRole();
  const showHostCenter = authChecked && isHost;
  const pills = showHostCenter ? HOST_PILLS : DRIVER_PILLS;

  return (
    <section className="relative overflow-x-clip bg-[var(--bg)]">
      {/* Subtle architectural grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:40px_40px] opacity-35 [mask-image:radial-gradient(ellipse_78%_80%_at_50%_40%,#000_35%,transparent_100%)]"
      />
      {/* Dual-tone studio radial glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/4 w-[24rem] sm:w-[36rem] h-[20rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, var(--glow-1) 0%, transparent 72%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 right-1/4 w-[22rem] sm:w-[32rem] h-[18rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, var(--glow-2) 0%, transparent 72%)",
        }}
      />

      {/* Wide framed architectural container */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 pt-20 sm:pt-24 pb-8 lg:border-x lg:border-[var(--border)]/40">
        {/* Left & Right subtle telemetry ticks on large monitors */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden xl:flex flex-col items-start gap-2 absolute left-3 top-1/2 -translate-y-1/2 font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--fg-muted)]/45 select-none"
        >
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-px bg-[var(--accent-2)]/60" />
            GRID·01
          </span>
          <span className="flex items-center gap-1.5 pl-1">
            <span className="w-1 h-1 rounded-full bg-[var(--volt)]/75" />
            ONLINE
          </span>
          <span className="w-4 h-px bg-[var(--border)]" />
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none hidden xl:flex flex-col items-end gap-2 absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--fg-muted)]/45 select-none"
        >
          <span className="flex items-center gap-1.5">
            400V·EV
            <span className="w-2.5 h-px bg-[var(--accent-2)]/60" />
          </span>
          <span className="flex items-center gap-1.5 pr-1">
            AC/DC
            <span className="w-1 h-1 rounded-full bg-[var(--accent-2)]/75" />
          </span>
          <span className="w-4 h-px bg-[var(--border)]" />
        </div>

        <div className="max-w-4xl mx-auto text-center">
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
            className="text-4xl sm:text-5xl lg:text-[3.6rem] font-bold tracking-tight text-[var(--fg)] leading-[1.06] mb-3.5"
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
            Plug into private neighborhood chargers on demand—or open your
            parking bay to nearby EV drivers.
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
              href={showHostCenter ? "/dashboard?tab=chargers" : "/signup?role=host"}
              className="surface-card inline-flex items-center justify-center gap-2 text-[var(--fg)] hover:bg-[var(--surface-subtle)] font-medium text-sm px-5 py-2.5 rounded-xl"
            >
              <span>List Your Charger</span>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.24, ease: "easeOut" }}
            className="flex flex-wrap items-center justify-center gap-2.5"
          >
            {pills.map(({ label, href, Icon }) => (
              <Link key={label} href={href} className={HERO_PILL_CLASS}>
                <Icon className="w-3.5 h-3.5 text-[var(--accent-2)] shrink-0" />
                <span>{label}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--fg-muted)] group-hover:text-[var(--accent-2)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
              </Link>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
