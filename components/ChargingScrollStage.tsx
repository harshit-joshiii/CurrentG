"use client";

import { useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { BatteryCharging, CheckCircle2, Radio, Unplug, Zap } from "lucide-react";

const CABLE_P0 = { x: 172, y: 214 };
const CABLE_P1 = { x: 198, y: 326 };
const CABLE_P2 = { x: 276, y: 232 };
const CABLE_P3 = { x: 322, y: 232 };
const CABLE_PATH = `M ${CABLE_P0.x} ${CABLE_P0.y} C ${CABLE_P1.x} ${CABLE_P1.y}, ${CABLE_P2.x} ${CABLE_P2.y}, ${CABLE_P3.x} ${CABLE_P3.y}`;

const REST_CABLE_FRACTION = 0.2;
const APPROACH_CABLE_FRACTION = 0.94;

interface CableSample {
  s: number;
  x: number;
  y: number;
  angle: number;
}

function evalCubic(t: number) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const t2 = t * t;
  const t3 = t2 * t;

  const x =
    mt3 * CABLE_P0.x +
    3 * mt2 * t * CABLE_P1.x +
    3 * mt * t2 * CABLE_P2.x +
    t3 * CABLE_P3.x;
  const y =
    mt3 * CABLE_P0.y +
    3 * mt2 * t * CABLE_P1.y +
    3 * mt * t2 * CABLE_P2.y +
    t3 * CABLE_P3.y;

  const dx =
    3 * mt2 * (CABLE_P1.x - CABLE_P0.x) +
    6 * mt * t * (CABLE_P2.x - CABLE_P1.x) +
    3 * t2 * (CABLE_P3.x - CABLE_P2.x);
  const dy =
    3 * mt2 * (CABLE_P1.y - CABLE_P0.y) +
    6 * mt * t * (CABLE_P2.y - CABLE_P1.y) +
    3 * t2 * (CABLE_P3.y - CABLE_P2.y);

  return { x, y, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
}

// Pre-compute normalized arc-length samples so the connector nozzle aligns precisely with SVG pathLength
const CABLE_SAMPLES: CableSample[] = (() => {
  const steps = 80;
  const raw: { x: number; y: number; angle: number; dist: number }[] = [];
  let total = 0;
  let prev = evalCubic(0);
  raw.push({ ...prev, dist: 0 });
  for (let i = 1; i <= steps; i++) {
    const cur = evalCubic(i / steps);
    total += Math.hypot(cur.x - prev.x, cur.y - prev.y);
    raw.push({ ...cur, dist: total });
    prev = cur;
  }
  return raw.map((pt) => ({
    s: total > 0 ? pt.dist / total : 0,
    x: pt.x,
    y: pt.y,
    angle: pt.angle,
  }));
})();

function sampleCableAtFraction(fraction: number): CableSample {
  const clamped = Math.max(0, Math.min(1, fraction));
  let low = 0;
  let high = CABLE_SAMPLES.length - 1;
  while (low < high - 1) {
    const mid = (low + high) >> 1;
    if (CABLE_SAMPLES[mid].s < clamped) low = mid;
    else high = mid;
  }
  const a = CABLE_SAMPLES[low];
  const b = CABLE_SAMPLES[high];
  const span = b.s - a.s || 1;
  const u = (clamped - a.s) / span;
  return {
    s: clamped,
    x: a.x + (b.x - a.x) * u,
    y: a.y + (b.y - a.y) * u,
    angle: a.angle + (b.angle - a.angle) * u,
  };
}

const PHASES = [
  {
    id: 0,
    shortLabel: "Parked",
    statusText: "Station Ready · 22 kW AC",
    range: [0, 0.2] as const,
    icon: Radio,
  },
  {
    id: 1,
    shortLabel: "Cable Arc",
    statusText: "Connecting Nozzle",
    range: [0.2, 0.55] as const,
    icon: Unplug,
  },
  {
    id: 2,
    shortLabel: "Dock & Lock",
    statusText: "Locked · Charging Active",
    range: [0.55, 0.75] as const,
    icon: CheckCircle2,
  },
  {
    id: 3,
    shortLabel: "Live Charge",
    statusText: "22 kW · ~28 min remaining",
    range: [0.75, 1] as const,
    icon: BatteryCharging,
  },
];

function getPhaseIndex(progress: number): number {
  if (progress < 0.2) return 0;
  if (progress < 0.55) return 1;
  if (progress < 0.75) return 2;
  return 3;
}

export function ChargingScrollStage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  const [activePhase, setActivePhase] = useState(0);
  const [batteryPct, setBatteryPct] = useState(24);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 80px", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.0005,
  });

  // Subtle 3D perspective tilt on desktop pointer move
  const tiltXRaw = useMotionValue(0);
  const tiltYRaw = useMotionValue(0);
  const tiltX = useSpring(tiltXRaw, { stiffness: 180, damping: 24 });
  const tiltY = useSpring(tiltYRaw, { stiffness: 180, damping: 24 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    tiltYRaw.set(px * 6);
    tiltXRaw.set(-py * 4.5);
  };

  const handlePointerLeave = () => {
    tiltXRaw.set(0);
    tiltYRaw.set(0);
  };

  // Update lightweight discrete UI labels only when phase or integer % changes
  useMotionValueEvent(smoothProgress, "change", (latest) => {
    const clamped = Math.max(0, Math.min(1, latest));
    const nextPhase = getPhaseIndex(clamped);
    setActivePhase((prev) => (prev === nextPhase ? prev : nextPhase));

    const pct =
      clamped <= 0.75
        ? 24
        : Math.round(24 + ((clamped - 0.75) / 0.25) * (80 - 24));
    const boundedPct = Math.max(24, Math.min(80, pct));
    setBatteryPct((prev) => (prev === boundedPct ? prev : boundedPct));
  });

  // Beat 1: Gentle ready pulse on the EV's charge port (0% to 20%)
  const readyRingGroupOpacity = useTransform(smoothProgress, [0, 0.22, 0.45], [1, 0.85, 0]);

  // Beat 2 & 3: Curved cable extends (20%-55% to approach, 55%-61% final snap into port)
  const cablePathLength = useTransform(
    smoothProgress,
    [0, 0.2, 0.55, 0.61, 1],
    [REST_CABLE_FRACTION, REST_CABLE_FRACTION, APPROACH_CABLE_FRACTION, 1, 1]
  );

  // Nozzle follows exact arc-length position & tangent as one physical assembly with the cable
  const nozzleTransform = useTransform(smoothProgress, (p) => {
    let s = REST_CABLE_FRACTION;
    let angleBlendToHorizontal = 0;

    if (p <= 0.2) {
      s = REST_CABLE_FRACTION;
    } else if (p < 0.55) {
      const u = (p - 0.2) / 0.35;
      s = REST_CABLE_FRACTION + u * (APPROACH_CABLE_FRACTION - REST_CABLE_FRACTION);
      angleBlendToHorizontal = Math.max(0, (u - 0.72) / 0.28);
    } else if (p < 0.61) {
      const snap = (p - 0.55) / 0.06;
      s = APPROACH_CABLE_FRACTION + snap * (1 - APPROACH_CABLE_FRACTION);
      angleBlendToHorizontal = 1;
    } else {
      s = 1;
      angleBlendToHorizontal = 1;
    }

    const sample = sampleCableAtFraction(s);
    const angle = sample.angle * (1 - angleBlendToHorizontal);
    return `translate(${sample.x.toFixed(2)} ${sample.y.toFixed(2)}) rotate(${angle.toFixed(2)})`;
  });

  // Beat 3: Dock & Lock — emerald lock-ring flash + continuous energy flow along cable (55% to 75%)
  const lockFlashScale = useTransform(smoothProgress, [0.54, 0.58, 0.72], [0.55, 1.15, 2.35]);
  const lockFlashOpacity = useTransform(smoothProgress, [0.54, 0.59, 0.73], [0, 0.95, 0]);
  const lockRingOpacity = useTransform(smoothProgress, [0.56, 0.62, 1], [0, 1, 1]);
  const energyFlowOpacity = useTransform(smoothProgress, [0.56, 0.64, 1], [0, 1, 1]);
  const pedestalReadyOpacity = useTransform(smoothProgress, [0.52, 0.6], [1, 0]);
  const pedestalActiveOpacity = useTransform(smoothProgress, [0.54, 0.62, 1], [0, 1, 1]);

  // Beat 4: Live Charge — emerald underbody/floor reflection & battery HUD (75% to 100%)
  const underbodyGlowOpacity = useTransform(smoothProgress, [0.56, 0.75, 1], [0, 0.42, 0.95]);
  const underbodyGlowScaleX = useTransform(smoothProgress, [0.56, 0.75, 1], [0.55, 0.85, 1.08]);
  const hudPanelOpacity = useTransform(smoothProgress, [0.68, 0.78, 1], [0, 1, 1]);
  const hudPanelY = useTransform(smoothProgress, [0.68, 0.78], [10, 0]);
  const batteryBarScaleX = useTransform(smoothProgress, [0, 0.75, 1], [0.24, 0.24, 0.8]);

  // Progress bar segment scaleX values
  const seg0Scale = useTransform(smoothProgress, [0, 0.2], [0, 1]);
  const seg1Scale = useTransform(smoothProgress, [0.2, 0.55], [0, 1]);
  const seg2Scale = useTransform(smoothProgress, [0.55, 0.75], [0, 1]);
  const seg3Scale = useTransform(smoothProgress, [0.75, 1], [0, 1]);
  const segmentScales = [seg0Scale, seg1Scale, seg2Scale, seg3Scale];

  const currentPhase = PHASES[activePhase];
  const PhaseIcon = currentPhase.icon;
  const isCharging = activePhase >= 2;

  return (
    <section
      ref={containerRef}
      aria-label="Interactive EV charging dock sequence"
      className="relative h-[220vh] bg-[var(--bg)] border-b border-[var(--border)]"
    >
      {/* Ambient backdrop glow matching active theme */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[46rem] overflow-x-clip"
      >
        <div
          className="absolute top-24 left-1/2 -translate-x-1/2 w-[min(90vw,64rem)] h-[28rem] rounded-full blur-3xl opacity-75"
          style={{
            background:
              "radial-gradient(ellipse at center, var(--glow-1) 0%, var(--glow-2) 45%, transparent 72%)",
          }}
        />
      </div>

      <div className="sticky top-20 z-10 px-4 sm:px-6 pt-2 pb-4 sm:pb-6">
        <div
          className="max-w-6xl mx-auto"
          style={{ perspective: "1400px" }}
        >
          {/* Architectural Studio Card with 3D desktop perspective tilt */}
          <motion.div
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            style={{
              rotateX: tiltX,
              rotateY: tiltY,
              transformStyle: "preserve-3d",
            }}
            className="relative bg-[var(--surface)] border border-[var(--border)] rounded-3xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.85),0_24px_60px_-28px_rgba(37,99,235,0.22)] dark:shadow-[inset_0_1px_0_0_rgba(241,245,255,0.1),0_32px_72px_-24px_rgba(0,0,0,0.8)] overflow-hidden"
          >
            {/* Subtle top architectural sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_50%_0%,var(--glow-1)_0%,transparent_72%)] opacity-60 dark:opacity-80"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:44px_44px] opacity-30 dark:opacity-25 [mask-image:radial-gradient(ellipse_80%_75%_at_50%_40%,#000_25%,transparent_100%)]"
            />

            {/* Top Minimal Telemetry Header */}
            <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 pt-4 sm:pt-5">
              {/* Live Phase Status Pill */}
              <div
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-[11px] sm:text-xs font-mono font-semibold tracking-tight backdrop-blur-md transition-colors duration-300 ${
                  isCharging
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-[var(--border)] bg-[var(--surface-subtle)]/85 text-[var(--fg)]"
                }`}
              >
                <span className="relative flex h-2 w-2 shrink-0">
                  <span
                    className={`absolute inline-flex h-full w-full rounded-full opacity-70 animate-ping ${
                      isCharging ? "bg-emerald-500" : "bg-[var(--accent-2)]"
                    }`}
                  />
                  <span
                    className={`relative inline-flex h-2 w-2 rounded-full ${
                      isCharging ? "bg-emerald-500" : "bg-[var(--accent)]"
                    }`}
                  />
                </span>
                <PhaseIcon className="w-3.5 h-3.5 shrink-0 hidden sm:block" />
                <span>{currentPhase.statusText}</span>
              </div>

              {/* Minimal Studio Battery HUD (counts 24% -> 80% during 75%-100%) */}
              <motion.div
                style={{ opacity: hudPanelOpacity, y: hudPanelY }}
                aria-live="polite"
                className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-emerald-500/35 bg-[var(--surface)]/90 dark:bg-[#0B1424]/90 backdrop-blur-md shadow-sm"
              >
                <div className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="text-xs sm:text-sm font-mono font-bold text-[var(--fg)] tabular-nums">
                    {batteryPct}%
                  </span>
                </div>
                <div className="w-16 sm:w-24 h-2 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] overflow-hidden p-[1px]">
                  <motion.div
                    style={{ scaleX: batteryBarScaleX }}
                    className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#06B6D4] via-emerald-500 to-emerald-400"
                  />
                </div>
                <span className="hidden md:inline text-[11px] font-mono font-medium text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                  22 kW · ~28 min remaining
                </span>
              </motion.div>
            </div>

            {/* Main EV & CurrentG Charging Dock Scene */}
            <div className="relative z-10 w-full px-1 sm:px-4 pt-2 pb-1">
              <div className="relative w-full aspect-[16/9] sm:aspect-[2.15/1] max-h-[54vh] mx-auto">
                {/* Reflective Studio Floor Pad Glow (HTML layer for ultra-smooth GPU blur) */}
                <motion.div
                  aria-hidden="true"
                  style={{
                    opacity: underbodyGlowOpacity,
                    scaleX: underbodyGlowScaleX,
                  }}
                  className="pointer-events-none absolute left-[24%] right-[8%] bottom-[13%] h-[18%] rounded-full blur-2xl bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.55)_0%,rgba(16,185,129,0.22)_46%,transparent_76%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(52,211,153,0.55)_0%,rgba(16,185,129,0.26)_44%,transparent_76%)]"
                />

                <svg
                  viewBox="0 0 960 440"
                  className="w-full h-full overflow-visible select-none"
                  role="img"
                  aria-label="Sleek electric vehicle parked beside a CurrentG 22 kW charging pedestal showing animated cable docking and live battery charge"
                >
                  <defs>
                    {/* Studio floor surface gradients (Light Ceramic / Dark Obsidian via CSS var) */}
                    <radialGradient id="cg-floor-pad" cx="52%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.22" />
                      <stop offset="58%" stopColor="#64748B" stopOpacity="0.08" />
                      <stop offset="100%" stopColor="#64748B" stopOpacity="0" />
                    </radialGradient>

                    <linearGradient id="cg-pedestal-light" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#F8FAFC" />
                      <stop offset="48%" stopColor="#E2E8F0" />
                      <stop offset="100%" stopColor="#CBD5E1" />
                    </linearGradient>
                    <linearGradient id="cg-pedestal-dark" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#1E293B" />
                      <stop offset="52%" stopColor="#111C31" />
                      <stop offset="100%" stopColor="#090F1D" />
                    </linearGradient>

                    <linearGradient id="cg-car-light" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="46%" stopColor="#E6EEF9" />
                      <stop offset="82%" stopColor="#CBD5E1" />
                      <stop offset="100%" stopColor="#94A3B8" />
                    </linearGradient>
                    <linearGradient id="cg-car-dark" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#334155" />
                      <stop offset="32%" stopColor="#1E293B" />
                      <stop offset="76%" stopColor="#0F172A" />
                      <stop offset="100%" stopColor="#070C17" />
                    </linearGradient>

                    <linearGradient id="cg-glass-light" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#0F172A" stopOpacity="0.88" />
                      <stop offset="52%" stopColor="#1E3A5F" stopOpacity="0.92" />
                      <stop offset="100%" stopColor="#0B1220" stopOpacity="0.96" />
                    </linearGradient>
                    <linearGradient id="cg-glass-dark" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#0B1220" stopOpacity="0.96" />
                      <stop offset="48%" stopColor="#1E293B" stopOpacity="0.9" />
                      <stop offset="100%" stopColor="#020617" stopOpacity="0.98" />
                    </linearGradient>

                    <linearGradient id="cg-energy-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#22D3EE" />
                      <stop offset="50%" stopColor="#10B981" />
                      <stop offset="100%" stopColor="#6EE7B7" />
                    </linearGradient>

                    <linearGradient id="cg-reflection-light" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#0B1220" stopOpacity="0.14" />
                      <stop offset="100%" stopColor="#0B1220" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="cg-reflection-dark" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.12" />
                      <stop offset="100%" stopColor="#060A14" stopOpacity="0" />
                    </linearGradient>

                    <linearGradient id="cg-emerald-floor" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#10B981" stopOpacity="0.5" />
                      <stop offset="65%" stopColor="#10B981" stopOpacity="0.12" />
                      <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                    </linearGradient>

                    <filter id="cg-glow-sm" x="-50%" y="-50%" width="200%" height="200%">
                      <feGaussianBlur stdDeviation="4" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>

                    <filter id="cg-glow-lg" x="-60%" y="-60%" width="220%" height="220%">
                      <feGaussianBlur stdDeviation="10" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>

                    <clipPath id="cg-glass-clip">
                      <path d="M 368 197 C 424 162, 496 155, 560 156 C 618 158, 658 176, 680 199 Z" />
                    </clipPath>
                  </defs>

                  {/* === REFLECTIVE STUDIO FLOOR PAD === */}
                  <g aria-hidden="true">
                    {/* Subtle architectural floor plane */}
                    <path
                      d="M 48 340 L 912 340 L 948 414 L 12 414 Z"
                      className="fill-[var(--surface-subtle)]/55 dark:fill-[#080E1B]/80"
                    />
                    {/* Horizon line */}
                    <line
                      x1="48"
                      y1="340"
                      x2="912"
                      y2="340"
                      stroke="var(--border)"
                      strokeWidth="1.25"
                    />
                    {/* Perspective floor grid ticks */}
                    <line x1="180" y1="340" x2="112" y2="414" stroke="var(--border)" strokeOpacity="0.55" strokeWidth="1" />
                    <line x1="340" y1="340" x2="300" y2="414" stroke="var(--border)" strokeOpacity="0.55" strokeWidth="1" />
                    <line x1="480" y1="340" x2="480" y2="414" stroke="var(--border)" strokeOpacity="0.55" strokeWidth="1" />
                    <line x1="620" y1="340" x2="660" y2="414" stroke="var(--border)" strokeOpacity="0.55" strokeWidth="1" />
                    <line x1="780" y1="340" x2="848" y2="414" stroke="var(--border)" strokeOpacity="0.55" strokeWidth="1" />
                    <line x1="30" y1="376" x2="930" y2="376" stroke="var(--border)" strokeOpacity="0.4" strokeWidth="1" />

                    {/* Elliptical contact pad */}
                    <ellipse cx="496" cy="348" rx="408" ry="26" fill="url(#cg-floor-pad)" />

                    {/* Subtle inverted EV reflection on studio floor */}
                    <path
                      d="M 284 342 L 854 342 L 832 392 L 306 392 Z"
                      fill="url(#cg-reflection-light)"
                      className="dark:hidden"
                    />
                    <path
                      d="M 284 342 L 854 342 L 832 392 L 306 392 Z"
                      fill="url(#cg-reflection-dark)"
                      className="hidden dark:block"
                    />

                    {/* Dynamic Emerald Floor Reflection & Underbody Light Bar */}
                    <motion.g style={{ opacity: underbodyGlowOpacity }}>
                      <ellipse cx="566" cy="344" rx="268" ry="18" fill="url(#cg-emerald-floor)" />
                      <line
                        x1="442"
                        y1="341"
                        x2="688"
                        y2="341"
                        stroke="#34D399"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        filter="url(#cg-glow-sm)"
                      />
                    </motion.g>

                    {/* Contact shadows under pedestal & tires */}
                    <ellipse cx="140" cy="342" rx="64" ry="8" fill="#0B1220" className="opacity-16 dark:opacity-55" />
                    <ellipse cx="384" cy="342" rx="62" ry="7" fill="#0B1220" className="opacity-22 dark:opacity-65" />
                    <ellipse cx="746" cy="342" rx="62" ry="7" fill="#0B1220" className="opacity-22 dark:opacity-65" />
                    <ellipse cx="565" cy="342" rx="196" ry="5" fill="#0B1220" className="opacity-12 dark:opacity-45" />
                  </g>

                  {/* === CURRENTG CHARGING PEDESTAL === */}
                  <g>
                    {/* Base plinth */}
                    <rect
                      x="86"
                      y="326"
                      width="108"
                      height="15"
                      rx="5"
                      fill="#475569"
                      className="dark:fill-[#0F172A]"
                      stroke="var(--border)"
                      strokeWidth="1"
                    />
                    <rect
                      x="98"
                      y="321"
                      width="84"
                      height="7"
                      rx="2"
                      fill="#64748B"
                      className="dark:fill-[#1E293B]"
                    />

                    {/* Main monolith housing (Light + Dark theme aware) */}
                    <rect
                      x="108"
                      y="102"
                      width="64"
                      height="221"
                      rx="14"
                      fill="url(#cg-pedestal-light)"
                      stroke="#CBD5E1"
                      strokeWidth="1.5"
                      className="dark:hidden"
                    />
                    <rect
                      x="108"
                      y="102"
                      width="64"
                      height="221"
                      rx="14"
                      fill="url(#cg-pedestal-dark)"
                      stroke="#2B3D5E"
                      strokeWidth="1.5"
                      className="hidden dark:block"
                    />

                    {/* Subtle architectural left chamfer highlight */}
                    <rect
                      x="114"
                      y="112"
                      width="6"
                      height="200"
                      rx="3"
                      fill="#FFFFFF"
                      className="opacity-65 dark:opacity-10"
                    />

                    {/* Pedestal display screen */}
                    <rect
                      x="121"
                      y="126"
                      width="38"
                      height="52"
                      rx="7"
                      fill="#0B1220"
                      stroke="var(--border)"
                      strokeWidth="1"
                    />
                    {/* Tiny screen telemetry lines */}
                    <path
                      d="M 142 137 L 134 149 H 140 L 138 159 L 146 147 H 140 Z"
                      fill="#22D3EE"
                    />
                    <rect x="128" y="166" width="24" height="3" rx="1.5" fill="#1E293B" />
                    <motion.rect
                      x="128"
                      y="166"
                      width="24"
                      height="3"
                      rx="1.5"
                      fill="#10B981"
                      style={{ opacity: pedestalActiveOpacity }}
                    />

                    {/* LED status strip — transitions from Cyan Ready -> Emerald Charging */}
                    <rect
                      x="137.5"
                      y="192"
                      width="5"
                      height="82"
                      rx="2.5"
                      fill="#0F172A"
                      className="opacity-15 dark:opacity-70"
                    />
                    <motion.rect
                      x="137.5"
                      y="192"
                      width="5"
                      height="82"
                      rx="2.5"
                      fill="var(--accent-2)"
                      filter="url(#cg-glow-sm)"
                      style={{ opacity: pedestalReadyOpacity }}
                    />
                    <motion.rect
                      x="137.5"
                      y="192"
                      width="5"
                      height="82"
                      rx="2.5"
                      fill="#10B981"
                      filter="url(#cg-glow-sm)"
                      style={{ opacity: pedestalActiveOpacity }}
                    />

                    {/* Subtle CurrentG pedestal branding */}
                    <text
                      x="140"
                      y="296"
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="700"
                      letterSpacing="1.6"
                      className="fill-[#475569] dark:fill-[#93A5C6]"
                    >
                      CURRENTG
                    </text>
                    <text
                      x="140"
                      y="309"
                      textAnchor="middle"
                      fontSize="6.5"
                      fontWeight="600"
                      letterSpacing="1"
                      className="fill-[#64748B] dark:fill-[#64748B]"
                    >
                      22 kW AC
                    </text>

                    {/* Side holster outlet socket */}
                    <rect
                      x="166"
                      y="204"
                      width="10"
                      height="20"
                      rx="3"
                      fill="#334155"
                      stroke="var(--border)"
                      strokeWidth="1"
                    />
                    <circle cx={CABLE_P0.x} cy={CABLE_P0.y} r="3.5" fill="#0B1220" />
                  </g>

                  {/* === SLEEK MINIMALIST EV SILHOUETTE === */}
                  <g>
                    {/* Main aerodynamic fastback body (Light Ceramic) */}
                    <path
                      d="M 276 286 C 272 260, 270 232, 274 214 L 294 205 C 344 176, 412 148, 496 146 C 578 145, 646 164, 690 198 C 756 204, 824 216, 856 234 C 867 241, 870 264, 864 288 C 858 300, 842 303, 804 303 C 802 268, 777 248, 746 248 C 715 248, 690 268, 688 303 L 442 303 C 440 268, 415 248, 384 248 C 353 248, 328 268, 326 303 C 296 303, 280 298, 276 286 Z"
                      fill="url(#cg-car-light)"
                      stroke="#94A3B8"
                      strokeWidth="1.5"
                      className="dark:hidden"
                    />
                    {/* Main aerodynamic fastback body (Dark Obsidian) */}
                    <path
                      d="M 276 286 C 272 260, 270 232, 274 214 L 294 205 C 344 176, 412 148, 496 146 C 578 145, 646 164, 690 198 C 756 204, 824 216, 856 234 C 867 241, 870 264, 864 288 C 858 300, 842 303, 804 303 C 802 268, 777 248, 746 248 C 715 248, 690 268, 688 303 L 442 303 C 440 268, 415 248, 384 248 C 353 248, 328 268, 326 303 C 296 303, 280 298, 276 286 Z"
                      fill="url(#cg-car-dark)"
                      stroke="#3B4F72"
                      strokeWidth="1.5"
                      className="hidden dark:block"
                    />

                    {/* Lower dark aero skirt / rocker trim */}
                    <path
                      d="M 442 293 L 688 293 L 688 304 L 442 304 Z"
                      className="fill-[#334155]/70 dark:fill-[#020617]/90"
                    />
                    <path
                      d="M 280 288 C 290 297, 308 302, 326 302 L 326 293 L 278 282 Z"
                      className="fill-[#334155]/75 dark:fill-[#020617]/90"
                    />
                    <path
                      d="M 804 302 C 836 302, 856 298, 863 288 L 864 281 L 804 292 Z"
                      className="fill-[#334155]/75 dark:fill-[#020617]/90"
                    />

                    {/* Subtle emerald rocker reflection along side skirt when charging */}
                    <motion.line
                      x1="448"
                      y1="302"
                      x2="682"
                      y2="302"
                      stroke="#34D399"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      filter="url(#cg-glow-sm)"
                      style={{ opacity: underbodyGlowOpacity }}
                    />

                    {/* Tinted Panoramic Greenhouse Glass */}
                    <path
                      d="M 368 197 C 424 162, 496 155, 560 156 C 618 158, 658 176, 680 199 Z"
                      fill="url(#cg-glass-light)"
                      className="dark:hidden"
                    />
                    <path
                      d="M 368 197 C 424 162, 496 155, 560 156 C 618 158, 658 176, 680 199 Z"
                      fill="url(#cg-glass-dark)"
                      className="hidden dark:block"
                    />

                    {/* Glass reflections & slim B-pillar */}
                    <g clipPath="url(#cg-glass-clip)">
                      <polygon
                        points="415,152 465,152 430,204 388,204"
                        fill="#FFFFFF"
                        className="opacity-14 dark:opacity-10"
                      />
                      <polygon
                        points="580,152 622,152 602,204 568,204"
                        fill="#38BDF8"
                        className="opacity-10"
                      />
                      <line
                        x1="528"
                        y1="152"
                        x2="516"
                        y2="202"
                        stroke="#0B1220"
                        strokeWidth="6"
                        strokeOpacity="0.85"
                      />
                    </g>

                    {/* Side mirror winglet */}
                    <path
                      d="M 622 197 L 642 187 L 649 194 L 635 202 Z"
                      className="fill-[#CBD5E1] dark:fill-[#1E293B]"
                      stroke="#64748B"
                      strokeWidth="0.8"
                    />

                    {/* Sculpted shoulder crease line */}
                    <path
                      d="M 288 219 C 384 214, 580 212, 818 228"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="1.25"
                      strokeOpacity="0.55"
                      className="dark:stroke-[#94A3B8] dark:stroke-opacity-25"
                    />
                    <path
                      d="M 438 268 C 510 274, 608 274, 692 266"
                      fill="none"
                      stroke="#64748B"
                      strokeWidth="1"
                      strokeOpacity="0.35"
                    />

                    {/* Flush aero door handles */}
                    <rect x="478" y="226" width="24" height="3.5" rx="1.75" className="fill-[#64748B]/70 dark:fill-[#93A5C6]/50" />
                    <rect x="598" y="228" width="24" height="3.5" rx="1.75" className="fill-[#64748B]/70 dark:fill-[#93A5C6]/50" />

                    {/* Rear LED lightbar signature */}
                    <path
                      d="M 273 218 L 308 217"
                      stroke="#F43F5E"
                      strokeWidth="4"
                      strokeLinecap="round"
                      filter="url(#cg-glow-sm)"
                    />

                    {/* Front LED DRL blade */}
                    <path
                      d="M 832 236 L 860 242"
                      stroke="#38BDF8"
                      strokeWidth="4"
                      strokeLinecap="round"
                      filter="url(#cg-glow-sm)"
                    />

                    {/* Wheel wells & aero wheels */}
                    {[384, 746].map((cx) => (
                      <g key={cx}>
                        <circle cx={cx} cy="300" r="46" fill="#060A14" />
                        <circle cx={cx} cy="300" r="41" fill="#111827" stroke="#334155" strokeWidth="2.5" />
                        <circle cx={cx} cy="300" r="29" className="fill-[#CBD5E1] dark:fill-[#1E293B]" stroke="#64748B" strokeWidth="1.5" />
                        {/* Sleek 5-spoke turbine blades */}
                        {[0, 72, 144, 216, 288].map((deg) => (
                          <line
                            key={deg}
                            x1={cx}
                            y1="300"
                            x2={Number((cx + Math.cos((deg * Math.PI) / 180) * 26).toFixed(2))}
                            y2={Number((300 + Math.sin((deg * Math.PI) / 180) * 26).toFixed(2))}
                            className="stroke-[#475569] dark:stroke-[#94A3B8]"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                          />
                        ))}
                        <circle cx={cx} cy="300" r="8" fill="#0B1220" stroke="#94A3B8" strokeWidth="1.2" />
                        <circle cx={cx} cy="300" r="2.5" fill="var(--accent-2)" />
                      </g>
                    ))}

                    {/* === VEHICLE CHARGE PORT (334, 232) === */}
                    <g>
                      {/* Recessed hexagonal/circular port socket */}
                      <circle
                        cx="334"
                        cy="232"
                        r="11.5"
                        fill="#0B1220"
                        stroke="#64748B"
                        strokeWidth="1.5"
                      />
                      <circle
                        cx="334"
                        cy="232"
                        r="6.5"
                        fill="#1E293B"
                        stroke="#94A3B8"
                        strokeWidth="1"
                      />

                      {/* Beat 1: Gentle pulsing ready ring (0% to 20%) */}
                      <motion.g style={{ opacity: readyRingGroupOpacity }}>
                        <motion.circle
                          cx="334"
                          cy="232"
                          r="13"
                          fill="none"
                          stroke="var(--accent-2)"
                          strokeWidth="2"
                          animate={
                            shouldReduceMotion
                              ? undefined
                              : { scale: [1, 1.48, 1], opacity: [0.85, 0.12, 0.85] }
                          }
                          transition={{
                            duration: 2.2,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                          style={{ transformBox: "fill-box", transformOrigin: "center" }}
                        />
                        <circle
                          cx="334"
                          cy="232"
                          r="11.5"
                          fill="none"
                          stroke="var(--accent-2)"
                          strokeWidth="1.8"
                          filter="url(#cg-glow-sm)"
                        />
                      </motion.g>

                      {/* Beat 3: Emerald Lock-Ring Flash (55% to 75%) */}
                      <motion.circle
                        cx="334"
                        cy="232"
                        r="15"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="3.5"
                        filter="url(#cg-glow-lg)"
                        style={{
                          scale: lockFlashScale,
                          opacity: lockFlashOpacity,
                          transformBox: "fill-box",
                          transformOrigin: "center",
                        }}
                      />

                      {/* Steady locked emerald ring once docked */}
                      <motion.circle
                        cx="334"
                        cy="232"
                        r="11.5"
                        fill="none"
                        stroke="#34D399"
                        strokeWidth="2.4"
                        filter="url(#cg-glow-sm)"
                        style={{ opacity: lockRingOpacity }}
                      />
                    </g>
                  </g>

                  {/* === ANIMATED CHARGING CABLE & NOZZLE === */}
                  <g>
                    {/* Soft cable ambient halo when actively charging */}
                    <motion.path
                      d={CABLE_PATH}
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="10"
                      strokeLinecap="round"
                      filter="url(#cg-glow-lg)"
                      style={{ opacity: energyFlowOpacity }}
                    />

                    {/* Main rubber charging cable extending smoothly along scroll */}
                    <motion.path
                      d={CABLE_PATH}
                      fill="none"
                      className="stroke-[#1E293B] dark:stroke-[#334155]"
                      strokeWidth="6.5"
                      strokeLinecap="round"
                      style={{ pathLength: cablePathLength }}
                    />

                    {/* Specular ridge along the charging cable */}
                    <motion.path
                      d={CABLE_PATH}
                      fill="none"
                      stroke="#94A3B8"
                      strokeOpacity="0.35"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      style={{ pathLength: cablePathLength }}
                    />

                    {/* Continuous animated energy pulses traveling pedestal -> vehicle (55% to 100%) */}
                    <motion.path
                      d={CABLE_PATH}
                      fill="none"
                      stroke="url(#cg-energy-grad)"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeDasharray="18 54"
                      filter="url(#cg-glow-sm)"
                      className="animate-cable-flow"
                      style={{ opacity: energyFlowOpacity }}
                    />

                    {/* Connector Nozzle following exact arc-length position & tangent */}
                    <motion.g transform={nozzleTransform}>
                      {/* Rear strain-relief boot anchored at cable tip (0, 0) */}
                      <rect x="-10" y="-4" width="12" height="8" rx="3" fill="#0F172A" />
                      {/* Ergonomic anodized grip body */}
                      <path
                        d="M -1 -6.5 L 10 -7 C 13.5 -7, 15.5 -4.5, 15.5 0 C 15.5 4.5, 13.5 7, 10 7 L -1 6.5 Z"
                        className="fill-[#0F172A] dark:fill-[#E2E8F0]"
                        stroke="var(--border)"
                        strokeWidth="1"
                      />
                      {/* Status LED bar on nozzle */}
                      <rect x="2.5" y="-1.75" width="7.5" height="3.5" rx="1.75" fill="#10B981" />
                      {/* Type-2/CCS2 metallic latch tip locking into port (334, 232) */}
                      <rect x="14.5" y="-3.5" width="6" height="7" rx="1.5" fill="#64748B" />
                    </motion.g>
                  </g>
                </svg>
              </div>
            </div>

            {/* Bottom Minimal 4-Step Progress Indicator Bar */}
            <div className="relative z-20 px-4 sm:px-6 pb-4 sm:pb-5 pt-2">
              <div className="grid grid-cols-4 gap-2 sm:gap-4">
                {PHASES.map((phase, idx) => {
                  const isActive = activePhase === idx;
                  const isCompleted = activePhase > idx;
                  return (
                    <div key={phase.id} className="min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        <span
                          className={`text-[10px] sm:text-xs font-semibold truncate transition-colors duration-200 ${
                            isActive
                              ? idx >= 2
                                ? "text-emerald-700 dark:text-emerald-400"
                                : "accent-label"
                              : isCompleted
                                ? "text-[var(--fg)]"
                                : "text-[var(--fg-muted)]"
                          }`}
                        >
                          {phase.shortLabel}
                        </span>
                        <span className="hidden sm:inline text-[10px] font-mono text-[var(--fg-muted)] tabular-nums shrink-0">
                          0{idx + 1}
                        </span>
                      </div>
                      <div className="h-1 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                        <motion.div
                          style={{ scaleX: segmentScales[idx] }}
                          className={`h-full w-full origin-left rounded-full ${
                            idx >= 2
                              ? "bg-gradient-to-r from-[#06B6D4] to-emerald-500"
                              : "bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)]"
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Mobile-only compact live charge status pill beneath bar */}
              <motion.div
                style={{ opacity: hudPanelOpacity }}
                className="mt-2.5 flex md:hidden justify-center"
              >
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 text-[10px] font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <span>22 kW · ~28 min remaining</span>
                </span>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
