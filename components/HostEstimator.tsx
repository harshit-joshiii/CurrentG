"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Sliders, Zap } from "lucide-react";
import { useAuthRole } from "@/lib/useAuthRole";

type ConnectorType = "15A Socket" | "Type-2 AC" | "CCS2 Fast";

const connectorRates: Record<
  ConnectorType,
  { kw: number; ratePerKwh: number; label: string }
> = {
  "15A Socket": { kw: 3.3, ratePerKwh: 12, label: "15A Home Socket (3.3 kW)" },
  "Type-2 AC": {
    kw: 7.4,
    ratePerKwh: 15,
    label: "Type-2 AC Wallbox (7.4 kW)",
  },
  "CCS2 Fast": { kw: 22, ratePerKwh: 20, label: "CCS2 Fast Charger (22 kW)" },
};

export function HostEstimator() {
  const { isHost, authChecked } = useAuthRole();
  const isSignedInHost = authChecked && isHost;
  const [connector, setConnector] = useState<ConnectorType>("Type-2 AC");
  const [hoursPerDay, setHoursPerDay] = useState<number>(4);

  const config = connectorRates[connector];
  // Monthly calculation: kW * hoursPerDay * 30 days * ratePerKwh * host share (~75%)
  const monthlyEarnings = Math.round(
    config.kw * hoursPerDay * 30 * config.ratePerKwh * 0.75
  );
  const sliderPercent = ((hoursPerDay - 1) / (12 - 1)) * 100;

  return (
    <section
      id="estimator"
      className="relative scroll-mt-16 overflow-hidden bg-[var(--bg)]"
    >
      {/* Dual-tone studio radial glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 left-0 w-[26rem] h-[24rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, var(--glow-1) 0%, transparent 72%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 w-[26rem] h-[24rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, var(--glow-2) 0%, transparent 72%)",
        }}
      />

      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 py-14 md:py-20 lg:border-x lg:border-[var(--border)]/40">
        {/* Side telemetry ticks */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden xl:flex flex-col items-start gap-2 absolute left-3 top-1/2 -translate-y-1/2 font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--fg-muted)]/40 select-none"
        >
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-px bg-[var(--accent)]/55" />
            ROI·SIM
          </span>
          <span className="w-4 h-px bg-[var(--border)]" />
          <span className="pl-1 text-[var(--volt)]/50">75% NET</span>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none hidden xl:flex flex-col items-end gap-2 absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--fg-muted)]/40 select-none"
        >
          <span className="flex items-center gap-1.5">
            EST·INR
            <span className="w-2.5 h-px bg-[var(--accent-2)]/55" />
          </span>
          <span className="w-4 h-px bg-[var(--border)]" />
        </div>

        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <div className="accent-chip inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs sm:text-sm font-semibold mb-2.5">
              <Sliders className="w-3.5 h-3.5" />
              <span>Earnings Calculator</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[var(--fg)] mb-3">
              Estimate your host earnings
            </h2>
            <p className="text-[var(--fg-muted)] text-sm sm:text-base">
              See how much monthly passive income you can generate by sharing
              your home EV charger on CurrentG.
            </p>
          </div>

          <div className="surface-card rounded-3xl p-5 sm:p-8 lg:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10 items-center">
              {/* Controls */}
              <div className="space-y-6">
                {/* Connector selection */}
                <div>
                  <label className="block text-sm font-medium text-[var(--fg)] mb-3">
                    Select Charger / Connector Type
                  </label>
                  <div className="grid grid-cols-1 gap-2.5">
                    {(Object.keys(connectorRates) as ConnectorType[]).map(
                      (type) => {
                        const active = connector === type;
                        return (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setConnector(type)}
                            aria-pressed={active}
                            className={`w-full text-left px-4 py-3 rounded-xl border transition-all flex items-center justify-between gap-2 text-sm font-medium cursor-pointer ${
                              active
                                ? "border-[var(--accent)] bg-[var(--glow-1)] accent-label shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]"
                                : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] hover:border-[var(--accent)]/45"
                            }`}
                          >
                            <span className="truncate">
                              {connectorRates[type].label}
                            </span>
                            <Zap
                              className={`w-4 h-4 shrink-0 ${
                                active
                                  ? "accent-label"
                                  : "text-[var(--fg-muted)]"
                              }`}
                            />
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Slider for hours */}
                <div>
                  <div className="flex justify-between items-center gap-2 mb-3">
                    <label
                      htmlFor="daily-hours-slider"
                      className="text-sm font-medium text-[var(--fg)]"
                    >
                      Daily Charging Hours Shared
                    </label>
                    <span className="text-sm font-mono font-semibold accent-label tabular-nums shrink-0">
                      {hoursPerDay} hrs / day
                    </span>
                  </div>
                  <input
                    id="daily-hours-slider"
                    type="range"
                    min="1"
                    max="12"
                    step="1"
                    value={hoursPerDay}
                    onChange={(e) => setHoursPerDay(Number(e.target.value))}
                    aria-label="Daily charging hours shared"
                    className="volt-slider w-full"
                    style={{
                      background: `linear-gradient(to right, var(--accent) 0%, var(--accent-2) ${Math.max(
                        sliderPercent * 0.72,
                        0
                      )}%, var(--volt) ${sliderPercent}%, var(--surface-subtle) ${sliderPercent}%, var(--surface-subtle) 100%)`,
                    }}
                  />
                  <div className="flex justify-between text-xs font-mono text-[var(--fg-muted)] mt-2 tabular-nums">
                    <span>1 hr</span>
                    <span>6 hrs</span>
                    <span>12 hrs</span>
                  </div>
                </div>
              </div>

              {/* Results Display */}
              <div className="bg-[var(--surface-subtle)] border border-[var(--border)] shadow-[inset_0_1px_0_0_rgba(241,245,255,0.06)] rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center text-center">
                <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider font-semibold text-[var(--fg-muted)] mb-2">
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-[var(--volt)] opacity-55 animate-ping" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-gradient-to-tr from-[var(--accent-2)] to-[var(--volt)]" />
                  </span>
                  <span>Estimated Monthly Earnings</span>
                </div>
                <motion.div
                  key={monthlyEarnings}
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.2 }}
                  className="font-display text-4xl sm:text-5xl font-bold text-[var(--fg)] mb-3 tabular-nums"
                >
                  ₹{monthlyEarnings.toLocaleString("en-IN")}
                </motion.div>

                {/* Compact utilization energy bar */}
                <div className="w-full max-w-[240px] h-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] overflow-hidden mb-3">
                  <div
                    className="h-full rounded-full live-energy-gradient transition-all duration-300"
                    style={{ width: `${Math.max(sliderPercent, 8)}%` }}
                  />
                </div>

                <p className="text-xs text-[var(--fg-muted)] max-w-xs leading-relaxed mb-5">
                  Based on average utilization of {hoursPerDay} hours daily with{" "}
                  {connector} at standard regional rates.
                </p>
                <Link
                  href={isSignedInHost ? "/dashboard?tab=chargers" : "/signup?role=host"}
                  className="btn-primary-gradient w-full inline-flex items-center justify-center gap-2 font-semibold py-3 px-6 rounded-xl text-sm"
                >
                  <span>
                    {isSignedInHost
                      ? "Manage Your Chargers"
                      : "Start Earning as a Host"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
