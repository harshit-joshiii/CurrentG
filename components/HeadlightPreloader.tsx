"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { Volume2, Zap } from "lucide-react";
import { playIgnitionSound } from "@/components/IgnitionSound";

const TOTAL_MS = 2200;
const SKIP_MS = 350;
// 0-0.8s ignite/flare -> 0.8-1.6s dim as wordmark lights -> 1.6-2.2s slide up
const HEADLIGHT_TIMES = [0, 0.06, 0.11, 0.24, 0.364, 0.727, 1];

function DarkHeadlightAssembly({ side }: { side: "left" | "right" }) {
  return (
    <g transform={side === "right" ? "translate(1200 0) scale(-1 1)" : undefined}>
      <path
        d="M42 74 L218 118 L430 162 L404 188 L178 196 L38 232 Z"
        stroke="#1F2D4A"
        strokeWidth="2"
        fill="#060A14"
        fillOpacity="0.62"
      />
      <g filter="url(#dark-headlight-glow-wide)">
        <path
          d="M72 86 L246 156 L402 162"
          stroke="url(#dark-beam-grad)"
          strokeWidth="12"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path
          d="M78 228 L246 156"
          stroke="url(#dark-beam-grad)"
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
      <g filter="url(#dark-headlight-glow-tight)">
        <motion.path
          d="M66 84 L246 156 L408 162"
          stroke="url(#dark-cyan-sweep)"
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
        <circle cx="246" cy="156" r="24" fill="url(#dark-projector-flare)" />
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

function LightDrlAssembly({ side }: { side: "left" | "right" }) {
  return (
    <g transform={side === "right" ? "translate(1200 0) scale(-1 1)" : undefined}>
      {/* Subtle ice-studio housing outline */}
      <motion.path
        d="M42 74 L218 118 L430 162 L404 188 L178 196 L38 232 Z"
        stroke="#D5E0F0"
        strokeWidth="2"
        fill="#E6EEF9"
        fillOpacity="0.65"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.9, 0.9, 0.45] }}
        transition={{
          duration: TOTAL_MS / 1000,
          times: [0, 0.14, 0.45, 1],
          ease: "easeOut",
        }}
      />

      {/* Crisp #0B1220 angular Y-shaped DRL strokes drawing onto Ice Studio canvas */}
      <motion.path
        d="M66 84 L246 156 L408 162"
        stroke="#0B1220"
        strokeWidth="5"
        strokeLinecap="square"
        strokeLinejoin="miter"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: [0, 1, 1], opacity: [0, 1, 1] }}
        transition={{
          duration: 0.72,
          times: [0, 0.85, 1],
          ease: [0.22, 1, 0.36, 1],
        }}
      />
      <motion.path
        d="M72 230 L246 156"
        stroke="#0B1220"
        strokeWidth="4.5"
        strokeLinecap="square"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: [0, 1, 1], opacity: [0, 1, 1] }}
        transition={{
          duration: 0.68,
          delay: 0.05,
          times: [0, 0.85, 1],
          ease: [0.22, 1, 0.36, 1],
        }}
      />
      <motion.path
        d="M128 156 L220 156"
        stroke="#0B1220"
        strokeWidth="3.5"
        strokeLinecap="square"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.42, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* Smooth Cobalt-to-Cyan (#2563EB -> #06B6D4) energy sweep along the DRL paths */}
      <g filter="url(#light-cobalt-glow)">
        <motion.path
          d="M66 84 L246 156 L408 162"
          stroke="url(#light-cobalt-cyan-sweep)"
          strokeWidth="6"
          strokeLinecap="square"
          strokeLinejoin="miter"
          initial={{ pathLength: 0.28, pathOffset: 0, opacity: 0 }}
          animate={{
            pathLength: [0.28, 0.44, 0.3],
            pathOffset: [0, 0.38, 0.72],
            opacity: [0, 0.98, 0],
          }}
          transition={{
            duration: 0.68,
            delay: 0.28,
            times: [0, 0.52, 1],
            ease: [0.4, 0, 0.2, 1],
          }}
        />
        <motion.path
          d="M72 230 L246 156"
          stroke="url(#light-cobalt-cyan-sweep)"
          strokeWidth="5"
          strokeLinecap="square"
          initial={{ pathLength: 0.3, pathOffset: 0, opacity: 0 }}
          animate={{
            pathLength: [0.3, 0.48, 0.3],
            pathOffset: [0, 0.35, 0.7],
            opacity: [0, 0.92, 0],
          }}
          transition={{
            duration: 0.6,
            delay: 0.32,
            times: [0, 0.5, 1],
            ease: [0.4, 0, 0.2, 1],
          }}
        />
      </g>

      {/* Precision projector node */}
      <motion.circle
        cx="246"
        cy="156"
        r="10"
        fill="url(#light-cobalt-cyan-sweep)"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 1.15, 0.85], opacity: [0, 0.95, 0.45] }}
        transition={{
          duration: 0.8,
          delay: 0.28,
          times: [0, 0.45, 1],
          ease: [0.22, 1, 0.36, 1],
        }}
      />
      <motion.circle
        cx="246"
        cy="156"
        r="18"
        stroke="#0B1220"
        strokeWidth="1.5"
        strokeOpacity="0.4"
        fill="none"
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: [0.4, 1, 1.1], opacity: [0, 0.7, 0.3] }}
        transition={{
          duration: 0.9,
          delay: 0.24,
          times: [0, 0.5, 1],
          ease: "easeOut",
        }}
      />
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
      className="fixed inset-0 z-[100] bg-[var(--bg)] text-[var(--fg)] flex flex-col items-center justify-center overflow-hidden select-none"
    >
      {/* Dual-tone studio backdrop matching active theme */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 55% at 28% 46%, var(--glow-1) 0%, transparent 72%), radial-gradient(ellipse 60% 55% at 72% 54%, var(--glow-2) 0%, transparent 72%)",
        }}
      />

      <button
        type="button"
        onClick={handleSkip}
        className="absolute top-5 right-5 z-30 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide uppercase text-[var(--fg)] bg-[var(--surface)]/90 hover:bg-[var(--surface-subtle)] border border-[var(--border)] hover:border-[var(--accent)]/60 backdrop-blur-sm transition-colors cursor-pointer"
      >
        Skip
      </button>

      <div className="relative w-full max-w-5xl px-3 sm:px-6 flex items-center justify-center">
        {/* DARK MODE: Icy blue-white Y-shaped headlights with cyan sweep */}
        <div aria-hidden="true" className="hidden dark:block relative w-full">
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
                  id="dark-headlight-glow-wide"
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
                  id="dark-headlight-glow-tight"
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
                  id="dark-beam-grad"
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
                  id="dark-cyan-sweep"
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
                  id="dark-projector-flare"
                  cx="50%"
                  cy="50%"
                  r="50%"
                >
                  <stop offset="0%" stopColor="#F1F5FF" stopOpacity="1" />
                  <stop offset="42%" stopColor="#67E8F9" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
                </radialGradient>
              </defs>
              <DarkHeadlightAssembly side="left" />
              <DarkHeadlightAssembly side="right" />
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

        {/* LIGHT MODE: Crisp #0B1220 DRL strokes + cobalt-to-cyan sweep on #F2F6FC */}
        <div aria-hidden="true" className="block dark:hidden relative w-full">
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{
              opacity: [0, 0.78, 0.95, 0.25],
              scale: [0.94, 1.0, 1.06, 0.98],
            }}
            transition={{
              duration: TOTAL_MS / 1000,
              times: [0, 0.28, 0.48, 1],
              ease: "easeOut",
            }}
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div
              className="w-[74%] h-24 sm:h-36 rounded-full blur-3xl"
              style={{
                background:
                  "linear-gradient(90deg, var(--glow-1), var(--glow-2))",
              }}
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 1, scale: 0.98 }}
            animate={{
              opacity: [1, 1, 0.26, 0.2],
              scale: [0.98, 1.0, 0.99, 0.98],
            }}
            transition={{
              duration: TOTAL_MS / 1000,
              times: [0, 0.42, 0.72, 1],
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
                  id="light-cobalt-glow"
                  x="-25%"
                  y="-50%"
                  width="150%"
                  height="200%"
                >
                  <feGaussianBlur stdDeviation="5" result="blurSweep" />
                  <feMerge>
                    <feMergeNode in="blurSweep" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <linearGradient
                  id="light-cobalt-cyan-sweep"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.95" />
                  <stop offset="55%" stopColor="#06B6D4" stopOpacity="1" />
                  <stop offset="100%" stopColor="#0B1220" stopOpacity="0.88" />
                </linearGradient>
              </defs>
              <LightDrlAssembly side="left" />
              <LightDrlAssembly side="right" />
              {/* Center bridge hairline + cobalt-to-cyan pulse */}
              <motion.line
                x1="440"
                y1="212"
                x2="760"
                y2="212"
                stroke="#D5E0F0"
                strokeWidth="1.5"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.45, delay: 0.25, ease: "easeOut" }}
              />
              <motion.line
                x1="440"
                y1="212"
                x2="760"
                y2="212"
                stroke="url(#light-cobalt-cyan-sweep)"
                strokeWidth="2.5"
                strokeLinecap="round"
                initial={{ pathLength: 0.2, pathOffset: 0, opacity: 0 }}
                animate={{
                  pathLength: [0.2, 0.55, 0.2],
                  pathOffset: [0, 0.25, 0.8],
                  opacity: [0, 1, 0],
                }}
                transition={{
                  duration: 0.55,
                  delay: 0.45,
                  times: [0, 0.5, 1],
                  ease: [0.4, 0, 0.2, 1],
                }}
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
                  "linear-gradient(90deg, var(--glow-1), var(--glow-2))",
              }}
            />
            <span className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-xl accent-chip flex items-center justify-center shadow-[0_0_24px_var(--glow-1)]">
              <Zap className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
            </span>
            <span className="relative text-3xl sm:text-5xl font-extrabold tracking-tight text-[var(--fg)] dark:drop-shadow-[0_0_24px_rgba(34,211,238,0.3)]">
              Current<span className="text-accent-gradient">G</span>
            </span>
          </div>
        </motion.div>
      </div>

      <button
        type="button"
        onClick={handlePlaySound}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-medium text-[var(--fg)] bg-[var(--surface)]/92 hover:bg-[var(--surface-subtle)] border border-[var(--border)] hover:border-[var(--accent)]/60 backdrop-blur-sm transition-colors whitespace-nowrap cursor-pointer shadow-sm"
      >
        <Volume2
          className={`w-4 h-4 accent-label ${soundTriggered ? "opacity-100" : "opacity-85"}`}
        />
        <span>Play Ignition Sound</span>
      </button>
    </motion.div>
  );
}
