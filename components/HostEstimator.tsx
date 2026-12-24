"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Sliders, Zap } from "lucide-react";

type ConnectorType = "15A Socket" | "Type-2 AC" | "CCS2 Fast";

const connectorRates: Record<ConnectorType, { kw: number; ratePerKwh: number; label: string }> = {
  "15A Socket": { kw: 3.3, ratePerKwh: 12, label: "15A Home Socket (3.3 kW)" },
  "Type-2 AC": { kw: 7.4, ratePerKwh: 15, label: "Type-2 AC Wallbox (7.4 kW)" },
  "CCS2 Fast": { kw: 22, ratePerKwh: 20, label: "CCS2 Fast Charger (22 kW)" },
};

export function HostEstimator() {
  const [connector, setConnector] = useState<ConnectorType>("Type-2 AC");
  const [hoursPerDay, setHoursPerDay] = useState<number>(4);

  const config = connectorRates[connector];
  // Monthly calculation: kW * hoursPerDay * 30 days * ratePerKwh * host share (~75%)
  const monthlyEarnings = Math.round(config.kw * hoursPerDay * 30 * config.ratePerKwh * 0.75);

  return (
    <section id="estimator" className="py-12 md:py-16 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs sm:text-sm font-medium mb-2.5">
            <Sliders className="w-3.5 h-3.5" />
            <span>Earnings Calculator</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 mb-3">
            Estimate your host earnings
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 text-sm sm:text-base">
            See how much monthly passive income you can generate by sharing your home EV charger on VoltShare.
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 sm:p-8 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-center">
            {/* Controls */}
            <div className="space-y-6">
              {/* Connector selection */}
              <div>
                <label className="block text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-3">
                  Select Charger / Connector Type
                </label>
                <div className="grid grid-cols-1 gap-2.5">
                  {(Object.keys(connectorRates) as ConnectorType[]).map((type) => (
                    <button
                      key={type}
                      onClick={() => setConnector(type)}
                      className={`w-full text-left px-4 py-3 rounded-xl border transition-all flex items-center justify-between text-sm font-medium ${
                        connector === type
                          ? "border-emerald-600 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300 dark:border-emerald-500"
                          : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                      }`}
                    >
                      <span>{connectorRates[type].label}</span>
                      <Zap className={`w-4 h-4 ${connector === type ? "text-emerald-600 dark:text-emerald-400" : "text-zinc-400"}`} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Slider for hours */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    Daily Charging Hours Shared
                  </label>
                  <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                    {hoursPerDay} hrs / day
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="12"
                  step="1"
                  value={hoursPerDay}
                  onChange={(e) => setHoursPerDay(Number(e.target.value))}
                  className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />
                <div className="flex justify-between text-xs text-zinc-400 mt-1.5">
                  <span>1 hr</span>
                  <span>6 hrs</span>
                  <span>12 hrs</span>
                </div>
              </div>
            </div>

            {/* Results Display */}
            <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 flex flex-col items-center justify-center text-center">
              <span className="text-xs uppercase tracking-wider font-semibold text-zinc-500 dark:text-zinc-400 mb-2">
                Estimated Monthly Earnings
              </span>
              <motion.div
                key={monthlyEarnings}
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="text-4xl sm:text-5xl font-extrabold text-zinc-900 dark:text-zinc-100 mb-3"
              >
                ₹{monthlyEarnings.toLocaleString("en-IN")}
              </motion.div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-xs leading-relaxed mb-5">
                Based on average utilization of {hoursPerDay} hours daily with {connector} at standard regional rates.
              </p>
              <a
                href="/signup"
                className="w-full inline-flex items-center justify-center bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-3 px-6 rounded-xl transition-colors text-sm shadow-sm"
              >
                Start Earning as a Host
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
