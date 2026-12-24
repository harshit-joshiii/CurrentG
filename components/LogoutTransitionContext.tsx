"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Zap } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type LogoutTransitionContextValue = {
  triggerLogout: (onBeforeRedirect?: () => void) => void;
  isLoggingOut: boolean;
};

const LogoutTransitionContext =
  createContext<LogoutTransitionContextValue | null>(null);

// Total active ignition-off sequence before signOut + redirect (~1.3s)
const SEQUENCE_MS = 1300;
// Short cushion after router.push("/") so homepage mounts underneath before fade-out
const ROUTE_SETTLE_MS = 220;
const FADE_OUT_MS = 420;

// Sharp, forward-slanted Mustang GT-inspired tri-bar LED blades (left cluster; right is mirrored)
// Ordered outer -> inner so index 0 powers down first, index 2 last.
const TRI_BAR_BLADES = [
  {
    id: "outer",
    d: "M104 92 L152 92 L198 228 L150 228 Z",
    coreD: "M118 106 L142 106 L184 214 L160 214 Z",
    slash: "M128 104 L172 216",
    // Outer bar: ignites bright -> flickers & drops voltage first
    times: [0, 0.14, 0.28, 0.34, 0.39, 0.44, 0.54, 1],
    opacity: [0.05, 1, 1, 0.35, 0.85, 0.12, 0, 0],
    scaleY: [0.96, 1.03, 1.02, 0.98, 1.0, 0.96, 0.92, 0.92],
  },
  {
    id: "middle",
    d: "M198 84 L248 84 L294 228 L244 228 Z",
    coreD: "M212 98 L238 98 L280 214 L254 214 Z",
    slash: "M222 96 L268 216",
    // Middle bar: flickers & drops voltage second
    times: [0, 0.15, 0.46, 0.52, 0.57, 0.62, 0.72, 1],
    opacity: [0.05, 1, 1, 0.32, 0.82, 0.12, 0, 0],
    scaleY: [0.96, 1.04, 1.02, 0.98, 1.0, 0.96, 0.92, 0.92],
  },
  {
    id: "inner",
    d: "M292 78 L342 78 L388 228 L338 228 Z",
    coreD: "M306 92 L332 92 L374 214 L348 214 Z",
    slash: "M316 90 L362 216",
    // Inner bar: holds strongest, flickers & powers down last
    times: [0, 0.16, 0.64, 0.70, 0.75, 0.80, 0.90, 1],
    opacity: [0.05, 1, 1, 0.3, 0.78, 0.1, 0, 0],
    scaleY: [0.96, 1.04, 1.03, 0.98, 1.0, 0.95, 0.92, 0.92],
  },
] as const;

function MustangTriBarCluster({ side }: { side: "left" | "right" }) {
  const isRight = side === "right";
  const prefix = isRight ? "logout-r" : "logout-l";

  return (
    <g transform={isRight ? "translate(1200 0) scale(-1 1)" : undefined}>
      {/* Sharp recessed Mustang GT lamp housing */}
      <path
        d="M52 68 L368 58 L414 242 L96 250 Z"
        fill="#080D1A"
        fillOpacity="0.82"
        stroke="#1F2D4A"
        strokeWidth="2"
        strokeLinejoin="miter"
      />
      <path
        d="M70 78 L358 69 L396 232 L108 240 Z"
        fill="none"
        stroke="#334155"
        strokeOpacity="0.45"
        strokeWidth="1"
      />

      {/* Horizontal lower DRL eyebrow accent */}
      <motion.line
        x1="108"
        y1="242"
        x2="394"
        y2="233"
        stroke="url(#logout-drl-line)"
        strokeWidth="2.5"
        initial={{ opacity: 0.1 }}
        animate={{ opacity: [0.1, 0.95, 0.85, 0.3, 0] }}
        transition={{
          duration: SEQUENCE_MS / 1000,
          times: [0, 0.16, 0.55, 0.82, 0.96],
          ease: "easeOut",
        }}
      />

      {/* Tri-bar LED blades (outer -> middle -> inner power-down) */}
      {TRI_BAR_BLADES.map((blade) => (
        <motion.g
          key={`${prefix}-${blade.id}`}
          style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
          initial={{ opacity: 0.05, scaleY: 0.96 }}
          animate={{
            opacity: [...blade.opacity],
            scaleY: [...blade.scaleY],
          }}
          transition={{
            duration: SEQUENCE_MS / 1000,
            times: [...blade.times],
            ease: "easeInOut",
          }}
        >
          {/* Wide icy cyan / crimson-white bloom */}
          <path
            d={blade.d}
            fill="url(#logout-tribar-bloom)"
            filter="url(#logout-glow-wide)"
          />
          {/* Sharp illuminated blade body */}
          <path
            d={blade.d}
            fill="url(#logout-tribar-grad)"
            filter="url(#logout-glow-tight)"
          />
          {/* Hot white-icy inner filament core */}
          <path d={blade.coreD} fill="url(#logout-tribar-core)" />
          {/* Crisp razor highlight slash */}
          <path
            d={blade.slash}
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="square"
            strokeOpacity="0.92"
          />
        </motion.g>
      ))}
    </g>
  );
}

export function LogoutTransitionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<"idle" | "sequence" | "fading">("idle");
  const [runId, setRunId] = useState(0);
  const inFlightRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const wait = useCallback((ms: number) => {
    return new Promise<void>((resolve) => {
      const id = window.setTimeout(resolve, ms);
      timersRef.current.push(id);
    });
  }, []);

  const triggerLogout = useCallback(
    (onBeforeRedirect?: () => void) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      clearTimers();

      setRunId((n) => n + 1);
      setPhase("sequence");

      void (async () => {
        try {
          // 1. Run ~1.3s Mustang GT tri-bar ignition-off animation
          await wait(SEQUENCE_MS);

          // 2. Sign out from Supabase after the lights extinguish into darkness
          try {
            const supabase = createClient();
            await supabase.auth.signOut();
          } catch {
            // Continue navigating home cleanly even if signOut encounters a transient error
          }

          // 3. Prevent homepage startup preloader from double-flashing once
          try {
            window.sessionStorage.setItem("skipPreloaderOnce", "1");
          } catch {
            // Ignore storage access errors
          }

          onBeforeRedirect?.();

          // 4. Navigate to homepage and refresh server session state
          router.push("/");
          router.refresh();

          // 5. Give the homepage a brief moment to mount beneath the curtain, then fade out
          await wait(ROUTE_SETTLE_MS);
          setPhase("fading");

          await wait(FADE_OUT_MS + 30);
        } finally {
          setPhase("idle");
          inFlightRef.current = false;
        }
      })();
    },
    [clearTimers, router, wait]
  );

  const isLoggingOut = phase !== "idle";

  const value = useMemo(
    () => ({
      triggerLogout,
      isLoggingOut,
    }),
    [triggerLogout, isLoggingOut]
  );

  return (
    <LogoutTransitionContext.Provider value={value}>
      {children}

      <AnimatePresence>
        {phase !== "idle" && (
          <motion.div
            key={`logout-overlay-${runId}`}
            role="status"
            aria-live="polite"
            aria-label="Signing out of CurrentG"
            initial={{ opacity: 0 }}
            animate={{ opacity: phase === "fading" ? 0 : 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: phase === "fading" ? FADE_OUT_MS / 1000 : 0.14,
              ease: [0.4, 0, 0.2, 1],
            }}
            className="fixed inset-0 z-[120] bg-[#060A14] text-[#F1F5FF] flex flex-col items-center justify-center overflow-hidden select-none"
          >
            {/* Dark carbon ambient wash synced to voltage drops */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              initial={{ opacity: 0.2 }}
              animate={{ opacity: [0.2, 1, 0.72, 0.85, 0.42, 0.52, 0.14, 0] }}
              transition={{
                duration: SEQUENCE_MS / 1000,
                times: [0, 0.16, 0.42, 0.48, 0.62, 0.68, 0.84, 0.98],
                ease: "easeOut",
              }}
              style={{
                background:
                  "radial-gradient(ellipse 48% 44% at 22% 50%, rgba(34, 211, 238, 0.26) 0%, rgba(255, 77, 109, 0.14) 38%, transparent 74%), radial-gradient(ellipse 48% 44% at 78% 50%, rgba(34, 211, 238, 0.26) 0%, rgba(255, 77, 109, 0.14) 38%, transparent 74%)",
              }}
            />

            {/* Subtle horizontal carbon scanline vignette */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 4px)",
              }}
            />

            <div className="relative w-full max-w-5xl px-3 sm:px-6 flex items-center justify-center">
              {/* Symmetrical Mustang GT tri-bar LED clusters */}
              <div aria-hidden="true" className="relative w-full">
                {/* Wide bloom pools behind left & right clusters */}
                <motion.div
                  initial={{ opacity: 0.1, scale: 0.92 }}
                  animate={{
                    opacity: [0.1, 0.95, 0.68, 0.8, 0.36, 0.46, 0.1, 0],
                    scale: [0.92, 1.06, 1.0, 1.02, 0.96, 0.98, 0.92, 0.9],
                  }}
                  transition={{
                    duration: SEQUENCE_MS / 1000,
                    times: [0, 0.16, 0.42, 0.48, 0.62, 0.68, 0.84, 0.98],
                    ease: "easeOut",
                  }}
                  className="pointer-events-none absolute inset-0 flex items-center justify-between px-4 sm:px-10"
                >
                  <div className="w-[34%] h-24 sm:h-40 rounded-full bg-gradient-to-r from-[#22D3EE]/35 via-[#F1F5FF]/25 to-[#FF4D6D]/30 blur-3xl" />
                  <div className="w-[34%] h-24 sm:h-40 rounded-full bg-gradient-to-l from-[#22D3EE]/35 via-[#F1F5FF]/25 to-[#FF4D6D]/30 blur-3xl" />
                </motion.div>

                <svg
                  viewBox="0 0 1200 320"
                  className="relative z-10 w-full h-auto overflow-visible"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <filter
                      id="logout-glow-wide"
                      x="-45%"
                      y="-45%"
                      width="190%"
                      height="190%"
                    >
                      <feGaussianBlur stdDeviation="16" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                    <filter
                      id="logout-glow-tight"
                      x="-25%"
                      y="-25%"
                      width="150%"
                      height="150%"
                    >
                      <feGaussianBlur stdDeviation="4" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>

                    <linearGradient
                      id="logout-tribar-bloom"
                      x1="0%"
                      y1="0%"
                      x2="0%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.95" />
                      <stop offset="52%" stopColor="#F8FAFF" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="#FF4D6D" stopOpacity="0.9" />
                    </linearGradient>

                    <linearGradient
                      id="logout-tribar-grad"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor="#E0F2FE" stopOpacity="1" />
                      <stop offset="45%" stopColor="#22D3EE" stopOpacity="0.95" />
                      <stop offset="78%" stopColor="#FFF1F2" stopOpacity="0.98" />
                      <stop offset="100%" stopColor="#FB7185" stopOpacity="0.92" />
                    </linearGradient>

                    <linearGradient
                      id="logout-tribar-core"
                      x1="0%"
                      y1="0%"
                      x2="0%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                      <stop offset="65%" stopColor="#ECFEFF" stopOpacity="0.98" />
                      <stop offset="100%" stopColor="#FFE4E6" stopOpacity="0.95" />
                    </linearGradient>

                    <linearGradient
                      id="logout-drl-line"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="0%"
                    >
                      <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.9" />
                      <stop offset="55%" stopColor="#F1F5FF" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="#FB7185" stopOpacity="0.7" />
                    </linearGradient>
                  </defs>

                  <MustangTriBarCluster side="left" />
                  <MustangTriBarCluster side="right" />

                  {/* Center subtle connector line dimming out */}
                  <motion.line
                    x1="440"
                    y1="212"
                    x2="760"
                    y2="212"
                    stroke="#22D3EE"
                    strokeWidth="1.5"
                    initial={{ opacity: 0.1 }}
                    animate={{ opacity: [0.1, 0.55, 0.45, 0.18, 0] }}
                    transition={{
                      duration: SEQUENCE_MS / 1000,
                      times: [0, 0.16, 0.6, 0.85, 0.98],
                      ease: "easeOut",
                    }}
                  />
                </svg>
              </div>

              {/* Center CurrentG wordmark softly dimming into darkness */}
              <motion.div
                initial={{ opacity: 0.15, scale: 0.96 }}
                animate={{
                  opacity: [0.15, 1, 1, 0.48, 0],
                  scale: [0.96, 1, 1, 0.985, 0.94],
                }}
                transition={{
                  duration: SEQUENCE_MS / 1000,
                  times: [0, 0.16, 0.68, 0.86, 1],
                  ease: [0.4, 0, 0.2, 1],
                }}
                className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 pointer-events-none"
              >
                <div className="relative flex items-center gap-2.5 sm:gap-3.5 px-4">
                  <div
                    aria-hidden="true"
                    className="absolute -inset-x-6 -inset-y-4 rounded-full blur-2xl"
                    style={{
                      background:
                        "linear-gradient(90deg, rgba(34, 211, 238, 0.24), rgba(255, 77, 109, 0.14))",
                    }}
                  />
                  <span className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-xl accent-chip flex items-center justify-center shadow-[0_0_24px_rgba(34,211,238,0.3)]">
                    <Zap className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
                  </span>
                  <span className="relative font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F1F5FF] drop-shadow-[0_0_24px_rgba(34,211,238,0.34)]">
                    Current<span className="text-accent-gradient">G</span>
                  </span>
                </div>
                <span className="font-mono text-[10px] sm:text-xs tracking-[0.26em] uppercase text-[#93A5C6]/85">
                  Powering Down
                </span>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </LogoutTransitionContext.Provider>
  );
}

export function useLogoutTransition(): LogoutTransitionContextValue {
  const ctx = useContext(LogoutTransitionContext);
  if (!ctx) {
    throw new Error(
      "useLogoutTransition must be used within a LogoutTransitionProvider"
    );
  }
  return ctx;
}
