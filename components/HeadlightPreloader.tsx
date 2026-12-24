"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { Volume2, Zap } from "lucide-react";
import { playIgnitionSound } from "@/components/IgnitionSound";

const TOTAL_MS = 2200;
const SKIP_MS = 350;
// 0-0.8s ignite/flare -> 0.8-1.6s dim as wordmark lights -> 1.6-2.2s slide up
const HEADLIGHT_TIMES = [0, 0.06, 0.11, 0.24, 0.364, 0.727, 1];

function HeadlightAssembly({ side }: { side: "left" | "right" }) {
  return (
    <g transform={side === "right" ? "translate(1200 0) scale(-1 1)" : undefined}>
      <path
        d="M42 74 L218 118 L430 162 L404 188 L178 196 L38 232 Z"
        stroke="#27272a"
        strokeWidth="2"
        fill="#09090b"
        fillOpacity="0.45"
      />
      <g filter="url(#headlight-glow-wide)">
        <path
          d="M72 86 L246 156 L402 162"
          stroke="url(#beam-grad)"
          strokeWidth="12"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path
          d="M78 228 L246 156"
          stroke="url(#beam-grad)"
          strokeWidth="11"
          strokeLinecap="square"
        />
        <path d="M128 156 L220 156" stroke="#d1fae5" strokeWidth="6" strokeLinecap="square" />
      </g>
      <g filter="url(#headlight-glow-tight)">
        <path
          d="M66 84 L246 156 L408 162"
          stroke="#ffffff"
          strokeWidth="5"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path d="M72 230 L246 156" stroke="#ffffff" strokeWidth="4.5" strokeLinecap="square" />
        <circle cx="246" cy="156" r="24" fill="url(#projector-flare)" />
        <line x1="194" y1="156" x2="298" y2="156" stroke="#ffffff" strokeWidth="2" strokeOpacity="0.85" />
      </g>
    </g>
  );
}

export function HeadlightPreloader() {
  const [skipped, setSkipped] = useState(false);
  const [done, setDone] = useState(false);
  const [soundTriggered, setSoundTriggered] = useState(false);

  const handleSkip = useCallback(() => setSkipped(true), []);
  const handlePlaySound = useCallback(() => {
    playIgnitionSound();
    setSoundTriggered(true);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDone(true),
      skipped ? SKIP_MS + 60 : TOTAL_MS + 100
    );
    return () => window.clearTimeout(timer);
  }, [skipped]);

  if (done) return null;

  return (
    <motion.div
      role="status"
      aria-label="CurrentG ignition sequence"
      initial={{ y: "0%" }}
      animate={{ y: "-100%" }}
      transition={
        skipped
          ? { duration: SKIP_MS / 1000, ease: [0.76, 0, 0.24, 1] }
          : { delay: 1.6, duration: 0.6, ease: [0.76, 0, 0.24, 1] }
      }
      onAnimationComplete={() => {
        if (skipped) setDone(true);
      }}
      className="fixed inset-0 z-[100] bg-zinc-950 dark:bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center overflow-hidden select-none"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(24,24,27,0.7)_0%,rgba(9,9,11,0.96)_60%,rgba(0,0,0,1)_100%)]"
      />

      <button
        type="button"
        onClick={handleSkip}
        className="absolute top-5 right-5 z-30 px-3 py-1.5 rounded-full text-xs font-medium tracking-wide uppercase text-zinc-300 bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-700/70 hover:border-zinc-500 transition-colors cursor-pointer"
      >
        Skip
      </button>

      <div className="relative w-full max-w-5xl px-3 sm:px-6 flex items-center justify-center">
        {/* Volumetric white light bloom (GPU opacity + scale only) */}
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{
            opacity: [0, 0.55, 0.22, 0.9, 1, 0.18, 0.12],
            scale: [0.85, 1.0, 0.94, 1.1, 1.16, 0.96, 0.92],
          }}
          transition={{ duration: TOTAL_MS / 1000, times: HEADLIGHT_TIMES, ease: "easeOut" }}
          className="pointer-events-none absolute inset-0 flex items-center justify-between px-4 sm:px-10"
        >
          <div className="w-[42%] h-28 sm:h-44 rounded-full bg-white/30 blur-3xl -rotate-6" />
          <div className="w-[42%] h-28 sm:h-44 rounded-full bg-white/30 blur-3xl rotate-6" />
        </motion.div>

        {/* Secondary emerald volumetric halo */}
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{
            opacity: [0, 0.4, 0.15, 0.72, 0.82, 0.24, 0.16],
            scale: [0.9, 1.02, 0.96, 1.08, 1.14, 1.0, 0.96],
          }}
          transition={{ duration: TOTAL_MS / 1000, times: HEADLIGHT_TIMES, ease: "easeOut" }}
          className="pointer-events-none absolute inset-0 flex items-center justify-between px-2 sm:px-6"
        >
          <div className="w-[44%] h-20 sm:h-32 rounded-full bg-emerald-400/20 blur-2xl" />
          <div className="w-[44%] h-20 sm:h-32 rounded-full bg-emerald-400/20 blur-2xl" />
        </motion.div>

        {/* Symmetrical Y-shaped LED headlights SVG */}
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{
            opacity: [0, 0.9, 0.35, 1, 1, 0.22, 0.16],
            scale: [0.96, 1.0, 0.99, 1.02, 1.03, 0.99, 0.98],
          }}
          transition={{ duration: TOTAL_MS / 1000, times: HEADLIGHT_TIMES, ease: "easeOut" }}
          className="relative z-10 w-full"
        >
          <svg
            viewBox="0 0 1200 320"
            className="w-full h-auto overflow-visible"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <filter id="headlight-glow-wide" x="-30%" y="-60%" width="160%" height="220%">
                <feGaussianBlur stdDeviation="16" result="blurWide" />
                <feMerge>
                  <feMergeNode in="blurWide" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="headlight-glow-tight" x="-20%" y="-40%" width="140%" height="180%">
                <feGaussianBlur stdDeviation="4.5" result="blurTight" />
                <feMerge>
                  <feMergeNode in="blurTight" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <linearGradient id="beam-grad" x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                <stop offset="55%" stopColor="#ecfdf5" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#34d399" stopOpacity="0.7" />
              </linearGradient>
              <radialGradient id="projector-flare" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                <stop offset="40%" stopColor="#e2e8f0" stopOpacity="0.75" />
                <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
              </radialGradient>
            </defs>
            <HeadlightAssembly side="left" />
            <HeadlightAssembly side="right" />
            <line
              x1="440"
              y1="212"
              x2="760"
              y2="212"
              stroke="#10b981"
              strokeOpacity="0.32"
              strokeWidth="1.5"
            />
          </svg>
        </motion.div>

        {/* Center CurrentG wordmark + emerald lightning accent (0.8-1.6s) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: [0, 0, 1, 1], scale: [0.92, 0.92, 1, 1] }}
          transition={{ duration: TOTAL_MS / 1000, times: [0, 0.364, 0.62, 1], ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
        >
          <div className="relative flex items-center gap-2.5 sm:gap-3.5 px-4">
            <div
              aria-hidden="true"
              className="absolute -inset-x-6 -inset-y-4 rounded-full bg-emerald-500/20 blur-2xl"
            />
            <span className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.45)]">
              <Zap className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
            </span>
            <span className="relative text-3xl sm:text-5xl font-extrabold tracking-tight text-white drop-shadow-[0_0_20px_rgba(16,185,129,0.3)]">
              Current<span className="text-emerald-400">G</span>
            </span>
          </div>
        </motion.div>
      </div>

      <button
        type="button"
        onClick={handlePlaySound}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-medium text-zinc-200 bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-700/80 hover:border-emerald-500/60 transition-colors whitespace-nowrap cursor-pointer"
      >
        <Volume2
          className={`w-4 h-4 ${soundTriggered ? "text-emerald-400" : "text-emerald-500"}`}
        />
        <span>Play Ignition Sound</span>
      </button>
    </motion.div>
  );
}
