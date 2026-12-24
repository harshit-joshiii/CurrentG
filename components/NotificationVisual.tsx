"use client";

import {
  BadgeCheck,
  Ban,
  Bell,
  CheckCircle2,
  XCircle,
  Zap,
} from "lucide-react";

export function getNotificationVisual(title: string) {
  const lower = title.toLowerCase();

  if (lower.includes("accept")) {
    return {
      Icon: CheckCircle2,
      containerClassName:
        "bg-[var(--volt)]/14 border-[var(--volt)]/35 text-[var(--volt)]",
    };
  }

  if (lower.includes("declin")) {
    return {
      Icon: XCircle,
      containerClassName: "bg-rose-500/14 border-rose-400/35 text-rose-300",
    };
  }

  if (lower.includes("complet")) {
    return {
      Icon: BadgeCheck,
      containerClassName:
        "bg-[var(--accent-2)]/14 border-[var(--accent-2)]/35 text-[var(--accent-2)]",
    };
  }

  if (lower.includes("cancel")) {
    return {
      Icon: Ban,
      containerClassName: "bg-slate-500/18 border-slate-400/30 text-slate-300",
    };
  }

  if (lower.includes("charging started") || lower.includes("started")) {
    return {
      Icon: Zap,
      containerClassName:
        "bg-[var(--volt)]/16 border-[var(--volt)]/45 text-[var(--volt)]",
    };
  }

  if (lower.includes("request") || lower.includes("charge")) {
    return {
      Icon: Zap,
      containerClassName:
        "bg-[var(--accent)]/16 border-[var(--accent)]/40 text-[var(--accent-2)]",
    };
  }

  return {
    Icon: Bell,
    containerClassName:
      "bg-[var(--surface-subtle)] border-[var(--border)] text-[var(--fg-muted)]",
  };
}
