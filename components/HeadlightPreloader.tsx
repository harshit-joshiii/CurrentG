"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Zap } from "lucide-react";

const TOTAL_MS = 2200;
const SKIP_MS = 350;
// 0-0.8s ignite/flare -> 0.8-1.6s dim as wordmark lights -> 1.6-2.2s slide up
const HEADLIGHT_TIMES = [0, 0.06, 0.11, 0.24, 0.364, 0.727, 1];

function ObsidianHeadlightAssembly({ side }: { side: "left" | "right" }) {
  return (
    <g transform={side === "right" ? "translate(1200 0) scale(-1 1)" : undefined}>
      <path
        d="M42 74 L218 118 L430 162 L404 188 L178 196 L38 232 Z"
        stroke="#1F2D4A"
        strokeWidth="2"
        fill="#060A14"
        fillOpacity="0.62"
      />
      <g filter="url(#obsidian-headlight-glow-wide)">
        <path
          d="M72 86 L246 156 L402 162"
          stroke="url(#obsidian-beam-grad)"
          strokeWidth="12"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path
          d="M78 228 L246 156"
          stroke="url(#obsidian-beam-grad)"
          strokeWidth="11"
          strokeLinecap="square"
        />
        <path
          d="M128 156 L220 156"
          stroke="#cffafe"
          strokeWidth="6"
          strokeLinecap="square"
        />
      </g>
      {/* Animated icy cyan sweep across Y-shaped headlight */}
      <g filter="url(#obsidian-headlight-glow-tight)">
        <motion.path
          d="M66 84 L246 156 L408 162"
          stroke="url(#obsidian-cyan-sweep)"
          strokeWidth="7"
          strokeLinecap="square"
          strokeLinejoin="miter"
          initial={{ pathLength: 0.26, pathOffset: 0, opacity: 0 }}
          animate={{
            pathLength: [0.26, 0.45, 0.3],
            pathOffset: [0, 0.35, 0.72],
            opacity: [0, 1, 0],
          }}
          transition={{
            duration: 0.65,
            delay: 0.16,
            times: [0, 0.5, 1],
            ease: [0.4, 0, 0.2, 1],
          }}
        />
        <path
          d="M66 84 L246 156 L408 162"
          stroke="#F1F5FF"
          strokeWidth="5"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path
          d="M72 230 L246 156"
          stroke="#F1F5FF"
          strokeWidth="4.5"
          strokeLinecap="square"
        />
        <circle cx="246" cy="156" r="24" fill="url(#obsidian-projector-flare)" />
        <line
          x1="194"
          y1="156"
          x2="298"
          y2="156"
          stroke="#F1F5FF"
          strokeWidth="2"
          strokeOpacity="0.9"
        />
      </g>
    </g>
  );
}

export function HeadlightPreloader() {
  const [skipped, setSkipped] = useState(false);
  const [done, setDone] = useState(false);
  const skipOnceRef = useRef(false);

  const handleSkip = useCallback(() => setSkipped(true), []);

  useEffect(() => {
    if (!skipOnceRef.current) {
      try {
        if (window.sessionStorage.getItem("skipPreloaderOnce")) {
          window.sessionStorage.removeItem("skipPreloaderOnce");
          skipOnceRef.current = true;
        }
      } catch {
        // Ignore storage access errors and play preloader normally
      }
    }

    if (skipOnceRef.current) {
      const immediateTimer = window.setTimeout(() => setDone(true), 0);
      return () => window.clearTimeout(immediateTimer);
    }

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
      className="fixed inset-0 z-[100] bg-[#060A14] text-[#F1F5FF] flex flex-col items-center justify-center overflow-hidden select-none"
    >
      {/* Dual-tone Midnight Carbon obsidian backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 55% at 28% 46%, rgba(59, 130, 246, 0.22) 0%, transparent 72%), radial-gradient(ellipse 60% 55% at 72% 54%, rgba(34, 211, 238, 0.16) 0%, transparent 72%)",
        }}
      />

      <button
        type="button"
        onClick={handleSkip}
        className="absolute top-5 right-5 z-30 px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold tracking-wide uppercase text-[#F1F5FF] bg-[#0E1526]/90 hover:bg-[#152038] border border-[#1F2D4A] hover:border-[#22D3EE]/60 backdrop-blur-sm transition-colors cursor-pointer"
      >
        Skip
      </button>

      <div className="relative w-full max-w-5xl px-3 sm:px-6 flex items-center justify-center">
        {/* Permanently obsidian glowing Y-shaped headlights */}
        <div aria-hidden="true" className="relative w-full">
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{
              opacity: [0, 0.55, 0.22, 0.9, 1, 0.18, 0.12],
              scale: [0.85, 1.0, 0.94, 1.1, 1.16, 0.96, 0.92],
            }}
            transition={{
              duration: TOTAL_MS / 1000,
              times: HEADLIGHT_TIMES,
              ease: "easeOut",
            }}
            className="pointer-events-none absolute inset-0 flex items-center justify-between px-4 sm:px-10"
          >
            <div className="w-[42%] h-28 sm:h-44 rounded-full bg-[#E0F2FE]/30 blur-3xl -rotate-6" />
            <div className="w-[42%] h-28 sm:h-44 rounded-full bg-[#E0F2FE]/30 blur-3xl rotate-6" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{
              opacity: [0, 0.45, 0.18, 0.78, 0.9, 0.26, 0.18],
              scale: [0.9, 1.02, 0.96, 1.08, 1.14, 1.0, 0.96],
            }}
            transition={{
              duration: TOTAL_MS / 1000,
              times: HEADLIGHT_TIMES,
              ease: "easeOut",
            }}
            className="pointer-events-none absolute inset-0 flex items-center justify-between px-2 sm:px-6"
          >
            <div className="w-[44%] h-20 sm:h-32 rounded-full bg-[#22D3EE]/25 blur-2xl" />
            <div className="w-[44%] h-20 sm:h-32 rounded-full bg-[#3B82F6]/28 blur-2xl" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{
              opacity: [0, 0.9, 0.35, 1, 1, 0.24, 0.16],
              scale: [0.96, 1.0, 0.99, 1.02, 1.03, 0.99, 0.98],
            }}
            transition={{
              duration: TOTAL_MS / 1000,
              times: HEADLIGHT_TIMES,
              ease: "easeOut",
            }}
            className="relative z-10 w-full"
          >
            <svg
              viewBox="0 0 1200 320"
              className="w-full h-auto overflow-visible"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <filter
                  id="obsidian-headlight-glow-wide"
                  x="-30%"
                  y="-60%"
                  width="160%"
                  height="220%"
                >
                  <feGaussianBlur stdDeviation="16" result="blurWide" />
                  <feMerge>
                    <feMergeNode in="blurWide" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter
                  id="obsidian-headlight-glow-tight"
                  x="-20%"
                  y="-40%"
                  width="140%"
                  height="180%"
                >
                  <feGaussianBlur stdDeviation="4.5" result="blurTight" />
                  <feMerge>
                    <feMergeNode in="blurTight" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <linearGradient
                  id="obsidian-beam-grad"
                  x1="0%"
                  y1="50%"
                  x2="100%"
                  y2="50%"
                >
                  <stop offset="0%" stopColor="#F1F5FF" stopOpacity="0.98" />
                  <stop offset="52%" stopColor="#67E8F9" stopOpacity="0.92" />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.78" />
                </linearGradient>
                <linearGradient
                  id="obsidian-cyan-sweep"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.4" />
                  <stop offset="50%" stopColor="#22D3EE" stopOpacity="1" />
                  <stop offset="100%" stopColor="#F1F5FF" stopOpacity="1" />
                </linearGradient>
                <radialGradient
                  id="obsidian-projector-flare"
                  cx="50%"
                  cy="50%"
                  r="50%"
                >
                  <stop offset="0%" stopColor="#F1F5FF" stopOpacity="1" />
                  <stop offset="42%" stopColor="#67E8F9" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
                </radialGradient>
              </defs>
              <ObsidianHeadlightAssembly side="left" />
              <ObsidianHeadlightAssembly side="right" />
              <line
                x1="440"
                y1="212"
                x2="760"
                y2="212"
                stroke="#22D3EE"
                strokeOpacity="0.38"
                strokeWidth="1.5"
              />
            </svg>
          </motion.div>
        </div>

        {/* Center CurrentG wordmark reveal (0.8-1.6s) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: [0, 0, 1, 1], scale: [0.92, 0.92, 1, 1] }}
          transition={{
            duration: TOTAL_MS / 1000,
            times: [0, 0.364, 0.62, 1],
            ease: [0.16, 1, 0.3, 1],
          }}
          className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
        >
          <div className="relative flex items-center gap-2.5 sm:gap-3.5 px-4">
            <div
              aria-hidden="true"
              className="absolute -inset-x-6 -inset-y-4 rounded-full blur-2xl"
              style={{
                background:
                  "linear-gradient(90deg, rgba(59, 130, 246, 0.22), rgba(34, 211, 238, 0.16))",
              }}
            />
            <span className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-xl accent-chip flex items-center justify-center shadow-[0_0_24px_rgba(59,130,246,0.28)]">
              <Zap className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
            </span>
            <span className="relative font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F1F5FF] drop-shadow-[0_0_24px_rgba(34,211,238,0.32)]">
              Current<span className="text-accent-gradient">G</span>
            </span>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
