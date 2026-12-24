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

const PORT_CENTER = { x: 334, y: 226 };
const CABLE_P0 = { x: 170, y: 218 };
const CABLE_P1 = { x: 198, y: 334 };
const CABLE_P2 = { x: 268, y: 226 };
const CABLE_P3 = { x: 318, y: 226 };
const CABLE_PATH = `M ${CABLE_P0.x} ${CABLE_P0.y} C ${CABLE_P1.x} ${CABLE_P1.y}, ${CABLE_P2.x} ${CABLE_P2.y}, ${CABLE_P3.x} ${CABLE_P3.y}`;

const REST_CABLE_FRACTION = 0.2;
const APPROACH_CABLE_FRACTION = 0.94;

// Jagged cyan & volt-lime micro-arc paths radiating from charge port (334, 226)
const SPARK_ARCS_WAVE_A = [
  { d: "M 334 226 L 323 216 L 327 210 L 314 198", color: "#22D3EE", width: 2.2 },
  { d: "M 334 226 L 342 213 L 339 206 L 350 194", color: "#A3E635", width: 2.0 },
  { d: "M 334 226 L 319 229 L 314 236 L 302 238", color: "#67E8F9", width: 1.8 },
  { d: "M 334 226 L 348 232 L 353 240 L 364 246", color: "#22D3EE", width: 1.9 },
];

const SPARK_ARCS_WAVE_B = [
  { d: "M 334 226 L 326 212 L 319 209 L 310 202", color: "#A3E635", width: 2.1 },
  { d: "M 334 226 L 346 219 L 355 215 L 365 208", color: "#22D3EE", width: 2.2 },
  { d: "M 334 226 L 331 239 L 324 246 L 320 256", color: "#A3E635", width: 1.9 },
  { d: "M 334 226 L 341 238 L 349 242 L 358 253", color: "#F1F5FF", width: 1.5 },
];

const SPARK_EMBERS = [
  { x: 312, y: 204, r: 2.2, color: "#A3E635" },
  { x: 356, y: 202, r: 2.0, color: "#22D3EE" },
  { x: 304, y: 230, r: 1.8, color: "#67E8F9" },
  { x: 360, y: 236, r: 2.3, color: "#A3E635" },
  { x: 325, y: 252, r: 1.7, color: "#22D3EE" },
  { x: 344, y: 196, r: 1.6, color: "#F1F5FF" },
  { x: 318, y: 244, r: 1.9, color: "#A3E635" },
  { x: 352, y: 248, r: 1.7, color: "#22D3EE" },
];

// 10-blade directional turbine wheel spoke angles
const TURBINE_ANGLES = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324];
const SILL_CELLS = Array.from({ length: 10 }, (_, i) => i);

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
    icon: Radio,
  },
  {
    id: 1,
    shortLabel: "Cable Arc",
    statusText: "Connecting Nozzle",
    icon: Unplug,
  },
  {
    id: 2,
    shortLabel: "Dock & Lock",
    statusText: "Locked · Arc Handshake",
    icon: CheckCircle2,
  },
  {
    id: 3,
    shortLabel: "Live Charge",
    statusText: "22 kW · ~28 min remaining",
    icon: BatteryCharging,
  },
];

function getPhaseIndex(progress: number): number {
  if (progress < 0.2) return 0;
  if (progress < 0.55) return 1;
  if (progress < 0.75) return 2;
  return 3;
}

function TurbineWheel({
  cx,
  cy,
  caliperSide,
}: {
  cx: number;
  cy: number;
  caliperSide: "left" | "right";
}) {
  // Real sports-car brake caliper placement: both mounted inward toward wheelbase
  const caliperPath =
    caliperSide === "right"
      ? `M ${cx + 15} ${cy - 17} A 23 23 0 0 1 ${cx + 22} ${cy + 9} L ${cx + 14} ${cy + 7} A 15 15 0 0 0 ${cx + 10} ${cy - 11} Z`
      : `M ${cx - 15} ${cy - 17} A 23 23 0 0 0 ${cx - 22} ${cy + 9} L ${cx - 14} ${cy + 7} A 15 15 0 0 1 ${cx - 10} ${cy - 11} Z`;

  return (
    <g>
      {/* Deep recessed wheel well cavity */}
      <circle cx={cx} cy={cy} r="50" fill="#03060E" />
      <path
        d={`M ${cx - 48} ${cy + 4} A 48 48 0 0 1 ${cx + 48} ${cy + 4}`}
        fill="none"
        stroke="#1E2D4A"
        strokeWidth="1.5"
        strokeOpacity="0.65"
      />

      {/* Low-profile performance tire */}
      <circle cx={cx} cy={cy} r="44" fill="#0B111E" stroke="#1E293B" strokeWidth="2" />
      <circle cx={cx} cy={cy} r="39.5" fill="none" stroke="#1F2937" strokeWidth="1" strokeDasharray="6 4" />

      {/* Machined rim lip */}
      <circle cx={cx} cy={cy} r="33" fill="#0E1526" stroke="#475569" strokeWidth="1.6" />
      <circle cx={cx} cy={cy} r="31" fill="none" stroke="#67E8F9" strokeOpacity="0.22" strokeWidth="0.8" />

      {/* Cross-drilled metallic brake rotor */}
      <circle cx={cx} cy={cy} r="23" fill="url(#cg-rotor-grad)" stroke="#334155" strokeWidth="1" />
      <circle cx={cx} cy={cy} r="17.5" fill="none" stroke="#475569" strokeWidth="0.8" strokeDasharray="2 3.5" />

      {/* Glowing electric cyan / volt brake caliper */}
      <path
        d={caliperPath}
        fill="url(#cg-caliper-grad)"
        filter="url(#cg-glow-sm)"
      />
      <path
        d={caliperPath}
        fill="none"
        stroke="#F1F5FF"
        strokeWidth="0.6"
        strokeOpacity="0.65"
      />

      {/* 10-spoke directional sculpted turbine alloy blades */}
      {TURBINE_ANGLES.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const innerX = cx + Math.cos(rad) * 9.5;
        const innerY = cy + Math.sin(rad) * 9.5;
        const outerRad = ((deg + 14) * Math.PI) / 180;
        const outerX = cx + Math.cos(outerRad) * 30.5;
        const outerY = cy + Math.sin(outerRad) * 30.5;
        const ctrlRad = ((deg + 5) * Math.PI) / 180;
        const ctrlX = cx + Math.cos(ctrlRad) * 20;
        const ctrlY = cy + Math.sin(ctrlRad) * 20;
        const isPrimary = deg % 72 === 0;
        return (
          <g key={deg}>
            <path
              d={`M ${innerX.toFixed(1)} ${innerY.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${outerX.toFixed(1)} ${outerY.toFixed(1)}`}
              fill="none"
              stroke={isPrimary ? "#94A3B8" : "#475569"}
              strokeWidth={isPrimary ? 3.2 : 2.1}
              strokeLinecap="round"
            />
            {isPrimary && (
              <path
                d={`M ${innerX.toFixed(1)} ${innerY.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${outerX.toFixed(1)} ${outerY.toFixed(1)}`}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="0.85"
                strokeOpacity="0.65"
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}

      {/* Center-lock anodized hub */}
      <circle cx={cx} cy={cy} r="9.5" fill="#0B1220" stroke="#64748B" strokeWidth="1.4" />
      <circle cx={cx} cy={cy} r="5.5" fill="#152038" stroke="#22D3EE" strokeWidth="1.2" />
      <circle cx={cx} cy={cy} r="2.2" fill="#A3E635" />
    </g>
  );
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
    tiltYRaw.set(px * 5);
    tiltXRaw.set(-py * 3.8);
  };

  const handlePointerLeave = () => {
    tiltXRaw.set(0);
    tiltYRaw.set(0);
  };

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

  // Charge-port door flap opens smoothly before nozzle approaches
  const portDoorRotate = useTransform(smoothProgress, [0.1, 0.26, 1], [0, -64, -64]);

  // Beat 1: Gentle ready pulse on the EV's charge port (0% to 20%)
  const readyRingGroupOpacity = useTransform(smoothProgress, [0, 0.25, 0.48], [1, 0.9, 0]);

  // Beat 2 & 3: Curved cable extends (20%-55% to approach, 55%-61% final snap into port)
  const cablePathLength = useTransform(
    smoothProgress,
    [0, 0.2, 0.55, 0.61, 1],
    [REST_CABLE_FRACTION, REST_CABLE_FRACTION, APPROACH_CABLE_FRACTION, 1, 1]
  );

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

  // Beat 3: Dock & Lock — shockwave ring + jagged cyan/volt micro-arcs & embers (55% to 75%)
  const lockFlashScale = useTransform(smoothProgress, [0.55, 0.6, 0.74], [0.5, 1.3, 2.7]);
  const lockFlashOpacity = useTransform(smoothProgress, [0.55, 0.59, 0.75], [0, 0.95, 0]);
  const sparkWaveAOpacity = useTransform(
    smoothProgress,
    [0.54, 0.57, 0.62, 0.66],
    [0, 1, 0.85, 0]
  );
  const sparkWaveAScale = useTransform(smoothProgress, [0.54, 0.66], [0.68, 1.28]);
  const sparkWaveBOpacity = useTransform(
    smoothProgress,
    [0.61, 0.64, 0.7, 0.75],
    [0, 0.98, 0.72, 0]
  );
  const sparkWaveBScale = useTransform(smoothProgress, [0.61, 0.75], [0.74, 1.34]);
  const sparkEmberOpacity = useTransform(
    smoothProgress,
    [0.55, 0.6, 0.69, 0.75],
    [0, 1, 0.75, 0]
  );
  const sparkEmberScale = useTransform(smoothProgress, [0.55, 0.75], [0.55, 1.42]);

  const lockRingOpacity = useTransform(smoothProgress, [0.56, 0.62, 1], [0, 1, 1]);
  const energyFlowOpacity = useTransform(smoothProgress, [0.56, 0.64, 1], [0, 1, 1]);
  const pedestalReadyOpacity = useTransform(smoothProgress, [0.52, 0.6], [1, 0]);
  const pedestalActiveOpacity = useTransform(smoothProgress, [0.54, 0.62, 1], [0, 1, 1]);

  // Beat 4: Live Charge — underbody cyan->volt energy pulse & battery HUD (75% to 100%)
  const underbodyGlowOpacity = useTransform(
    smoothProgress,
    [0.56, 0.75, 0.88, 1],
    [0, 0.38, 0.76, 1]
  );
  const underbodyGlowScaleX = useTransform(smoothProgress, [0.56, 0.75, 1], [0.55, 0.85, 1.12]);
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
  const litSillCells = Math.max(2, Math.round((batteryPct / 100) * SILL_CELLS.length));

  return (
    <section
      ref={containerRef}
      aria-label="Interactive EV charging dock sequence"
      className="relative h-[220vh] bg-[var(--bg)] border-b border-[var(--border)]"
    >
      {/* Ambient backdrop glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[46rem] overflow-x-clip"
      >
        <div
          className="absolute top-24 left-1/2 -translate-x-1/2 w-[min(92vw,72rem)] h-[28rem] rounded-full blur-3xl opacity-80"
          style={{
            background:
              "radial-gradient(ellipse at center, var(--glow-1) 0%, var(--glow-2) 45%, transparent 72%)",
          }}
        />
      </div>

      <div className="sticky top-20 z-10">
        <div
          className="relative max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 pt-2 pb-4 sm:pb-6 lg:border-x lg:border-[var(--border)]/40"
          style={{ perspective: "1400px" }}
        >
          {/* Side telemetry ticks on wide monitors */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden xl:flex flex-col items-start gap-2 absolute left-3 top-1/2 -translate-y-1/2 font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--fg-muted)]/40 select-none"
          >
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-px bg-[var(--accent-2)]/55" />
              BAY·02
            </span>
            <span className="w-4 h-px bg-[var(--border)]" />
            <span className="pl-1 text-[var(--accent-2)]/60">22 kW</span>
            <span className="w-2.5 h-px bg-[var(--border)]" />
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none hidden xl:flex flex-col items-end gap-2 absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--fg-muted)]/40 select-none"
          >
            <span className="flex items-center gap-1.5">
              SOC·{batteryPct}%
              <span className="w-2.5 h-px bg-[var(--volt)]/60" />
            </span>
            <span className="w-4 h-px bg-[var(--border)]" />
            <span className="pr-1">CCS2</span>
            <span className="w-2.5 h-px bg-[var(--border)]" />
          </div>

          {/* Architectural Studio Card with 3D desktop perspective tilt */}
          <motion.div
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            style={{
              rotateX: tiltX,
              rotateY: tiltY,
              transformStyle: "preserve-3d",
            }}
            className="relative max-w-6xl mx-auto bg-[var(--surface)] border border-[var(--border)] rounded-3xl shadow-[inset_0_1px_0_0_rgba(241,245,255,0.1),0_32px_72px_-24px_rgba(0,0,0,0.82)] overflow-hidden"
          >
            {/* Subtle top architectural sheen & grid */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_50%_0%,var(--glow-1)_0%,transparent_72%)] opacity-85"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:44px_44px] opacity-25 [mask-image:radial-gradient(ellipse_80%_75%_at_50%_40%,#000_25%,transparent_100%)]"
            />

            {/* Top Minimal Telemetry Header */}
            <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 pt-4 sm:pt-5">
              {/* Live Phase Status Pill */}
              <div
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-[11px] sm:text-xs font-mono font-semibold tracking-tight backdrop-blur-md transition-colors duration-300 ${
                  isCharging
                    ? "border-[var(--volt)]/45 bg-[var(--volt)]/10 text-[var(--volt)]"
                    : "border-[var(--border)] bg-[var(--surface-subtle)]/85 text-[var(--fg)]"
                }`}
              >
                <span className="relative flex h-2 w-2 shrink-0">
                  <span
                    className={`absolute inline-flex h-full w-full rounded-full opacity-70 animate-ping ${
                      isCharging ? "bg-[var(--volt)]" : "bg-[var(--accent-2)]"
                    }`}
                  />
                  <span
                    className={`relative inline-flex h-2 w-2 rounded-full ${
                      isCharging ? "bg-[var(--volt)]" : "bg-[var(--accent-2)]"
                    }`}
                  />
                </span>
                <PhaseIcon className="w-3.5 h-3.5 shrink-0 hidden sm:block" />
                <span>{currentPhase.statusText}</span>
              </div>

              {/* Studio Battery HUD (counts 24% -> 80% during 75%-100%) */}
              <motion.div
                style={{ opacity: hudPanelOpacity, y: hudPanelY }}
                aria-live="polite"
                className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-[var(--accent-2)]/35 bg-[#081020]/90 backdrop-blur-md shadow-sm"
              >
                <div className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-[var(--volt)] shrink-0" />
                  <span className="font-display text-xs sm:text-sm font-bold text-[var(--fg)] tabular-nums">
                    {batteryPct}%
                  </span>
                </div>
                <div className="w-16 sm:w-24 h-2 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] overflow-hidden p-[1px]">
                  <motion.div
                    style={{ scaleX: batteryBarScaleX }}
                    className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#3B82F6] via-[#22D3EE] to-[#A3E635]"
                  />
                </div>
                <span className="hidden md:inline text-[11px] font-mono font-medium text-[var(--accent-2)] whitespace-nowrap">
                  22 kW · ~28 min remaining
                </span>
              </motion.div>
            </div>

            {/* Main Sports-EV Fastback & CurrentG Charging Dock Scene */}
            <div className="relative z-10 w-full px-1 sm:px-4 pt-2 pb-1">
              <div className="relative w-full aspect-[16/9] sm:aspect-[2.15/1] max-h-[54vh] mx-auto">
                {/* Reflective Studio Floor Pad Underbody Energy Glow */}
                <motion.div
                  aria-hidden="true"
                  style={{
                    opacity: underbodyGlowOpacity,
                    scaleX: underbodyGlowScaleX,
                  }}
                  className="pointer-events-none absolute left-[24%] right-[8%] bottom-[13%] h-[18%] rounded-full blur-2xl bg-[radial-gradient(ellipse_at_center,rgba(34,211,238,0.52)_0%,rgba(163,230,53,0.28)_44%,transparent_76%)] will-change-[transform,opacity]"
                />

                <svg
                  viewBox="0 0 960 440"
                  className="w-full h-full overflow-visible select-none"
                  role="img"
                  aria-label="Detailed modern sports-EV fastback parked beside a CurrentG 22 kW charging pedestal with docking sparks, plasma cable flow, and glowing underbody energy pulse"
                >
                  <defs>
                    {/* Studio floor surface gradients */}
                    <radialGradient id="cg-floor-pad" cx="52%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.16" />
                      <stop offset="55%" stopColor="#22D3EE" stopOpacity="0.06" />
                      <stop offset="100%" stopColor="#060A14" stopOpacity="0" />
                    </radialGradient>

                    <linearGradient id="cg-pedestal-body" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#253453" />
                      <stop offset="46%" stopColor="#121C33" />
                      <stop offset="100%" stopColor="#080E1C" />
                    </linearGradient>

                    {/* Sports-EV multi-tone metallic fastback paint */}
                    <linearGradient id="cg-ev-body" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#4A608A" />
                      <stop offset="22%" stopColor="#2B3D60" />
                      <stop offset="48%" stopColor="#1A2640" />
                      <stop offset="76%" stopColor="#0F172A" />
                      <stop offset="100%" stopColor="#060A14" />
                    </linearGradient>

                    <linearGradient id="cg-ev-haunch" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#22D3EE" stopOpacity="0" />
                      <stop offset="30%" stopColor="#93C5FD" stopOpacity="0.45" />
                      <stop offset="68%" stopColor="#E0F2FE" stopOpacity="0.55" />
                      <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.1" />
                    </linearGradient>

                    <linearGradient id="cg-glass-canopy" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#060B16" stopOpacity="0.98" />
                      <stop offset="36%" stopColor="#1B355B" stopOpacity="0.92" />
                      <stop offset="68%" stopColor="#0F1F3A" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="#030712" stopOpacity="0.99" />
                    </linearGradient>

                    <radialGradient id="cg-rotor-grad" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#1E293B" />
                      <stop offset="65%" stopColor="#64748B" />
                      <stop offset="100%" stopColor="#334155" />
                    </radialGradient>

                    <linearGradient id="cg-caliper-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#22D3EE" />
                      <stop offset="100%" stopColor="#A3E635" />
                    </linearGradient>

                    <linearGradient id="cg-plasma-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#3B82F6" />
                      <stop offset="48%" stopColor="#22D3EE" />
                      <stop offset="85%" stopColor="#A3E635" />
                      <stop offset="100%" stopColor="#F1F5FF" />
                    </linearGradient>

                    <linearGradient id="cg-underbody-pulse" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#22D3EE" stopOpacity="0" />
                      <stop offset="22%" stopColor="#22D3EE" stopOpacity="0.85" />
                      <stop offset="55%" stopColor="#A3E635" stopOpacity="0.95" />
                      <stop offset="82%" stopColor="#22D3EE" stopOpacity="0.75" />
                      <stop offset="100%" stopColor="#22D3EE" stopOpacity="0" />
                    </linearGradient>

                    <linearGradient id="cg-metallic-reflection" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.2" />
                      <stop offset="45%" stopColor="#1E293B" stopOpacity="0.16" />
                      <stop offset="100%" stopColor="#060A14" stopOpacity="0" />
                    </linearGradient>

                    <linearGradient id="cg-floor-energy" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.5" />
                      <stop offset="50%" stopColor="#A3E635" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#060A14" stopOpacity="0" />
                    </linearGradient>

                    <linearGradient id="cg-headlight-beam" x1="0%" y1="50%" x2="100%" y2="50%">
                      <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.34" />
                      <stop offset="55%" stopColor="#22D3EE" stopOpacity="0.09" />
                      <stop offset="100%" stopColor="#22D3EE" stopOpacity="0" />
                    </linearGradient>

                    <linearGradient id="cg-taillight-bounce" x1="100%" y1="50%" x2="0%" y2="50%">
                      <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#F43F5E" stopOpacity="0" />
                    </linearGradient>

                    <filter id="cg-glow-sm" x="-50%" y="-50%" width="200%" height="200%">
                      <feGaussianBlur stdDeviation="3.5" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>

                    <filter id="cg-glow-lg" x="-60%" y="-60%" width="220%" height="220%">
                      <feGaussianBlur stdDeviation="9" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>

                    <clipPath id="cg-canopy-clip">
                      <path d="M 346 191 C 398 158, 466 144, 526 144 C 588 144, 646 162, 680 192 Z" />
                    </clipPath>
                  </defs>

                  {/* === METALLIC STUDIO FLOOR & REFLECTIONS === */}
                  <g aria-hidden="true">
                    {/* Architectural studio deck */}
                    <path
                      d="M 38 342 L 922 342 L 952 418 L 8 418 Z"
                      fill="#070D1A"
                    />
                    {/* Horizon line */}
                    <line
                      x1="38"
                      y1="342"
                      x2="922"
                      y2="342"
                      stroke="#253658"
                      strokeWidth="1.2"
                    />
                    {/* Perspective floor grid */}
                    <line x1="170" y1="342" x2="96" y2="418" stroke="#1F2D4A" strokeOpacity="0.55" strokeWidth="1" />
                    <line x1="330" y1="342" x2="292" y2="418" stroke="#1F2D4A" strokeOpacity="0.55" strokeWidth="1" />
                    <line x1="480" y1="342" x2="480" y2="418" stroke="#1F2D4A" strokeOpacity="0.55" strokeWidth="1" />
                    <line x1="630" y1="342" x2="668" y2="418" stroke="#1F2D4A" strokeOpacity="0.55" strokeWidth="1" />
                    <line x1="790" y1="342" x2="864" y2="418" stroke="#1F2D4A" strokeOpacity="0.55" strokeWidth="1" />
                    <line x1="22" y1="378" x2="938" y2="378" stroke="#1F2D4A" strokeOpacity="0.38" strokeWidth="1" />

                    {/* Elliptical contact halo */}
                    <ellipse cx="512" cy="350" rx="420" ry="26" fill="url(#cg-floor-pad)" />

                    {/* Metallic inverted sports-EV silhouette reflection */}
                    <path
                      d="M 278 344 L 866 344 C 858 370, 822 396, 764 402 L 352 402 C 304 394, 286 372, 278 344 Z"
                      fill="url(#cg-metallic-reflection)"
                    />
                    {/* Specular horizontal reflection streaks on metallic floor */}
                    <line x1="330" y1="356" x2="810" y2="356" stroke="#67E8F9" strokeOpacity="0.16" strokeWidth="1.2" />
                    <line x1="382" y1="368" x2="762" y2="368" stroke="#F1F5FF" strokeOpacity="0.08" strokeWidth="1" />

                    {/* Ambient front headlight beam projection & rear crimson bounce */}
                    <polygon
                      points="864,228 954,264 954,344 854,312"
                      fill="url(#cg-headlight-beam)"
                    />
                    <polygon
                      points="269,208 216,220 216,326 276,294"
                      fill="url(#cg-taillight-bounce)"
                    />

                    {/* Dynamic Underbody Energy Pulse Reflection (75% -> 100%) */}
                    <motion.g style={{ opacity: underbodyGlowOpacity }}>
                      <ellipse cx="570" cy="346" rx="284" ry="18" fill="url(#cg-floor-energy)" />
                      <line
                        x1="446"
                        y1="343"
                        x2="694"
                        y2="343"
                        stroke="url(#cg-underbody-pulse)"
                        strokeWidth="3"
                        strokeLinecap="round"
                        filter="url(#cg-glow-sm)"
                      />
                    </motion.g>

                    {/* Contact shadows under pedestal & wheels */}
                    <ellipse cx="132" cy="343" rx="64" ry="8" fill="#02050B" opacity="0.82" />
                    <ellipse cx="392" cy="344" rx="64" ry="7.5" fill="#02050B" opacity="0.86" />
                    <ellipse cx="748" cy="344" rx="64" ry="7.5" fill="#02050B" opacity="0.86" />
                    <ellipse cx="570" cy="343" rx="205" ry="5.5" fill="#02050B" opacity="0.62" />
                  </g>

                  {/* === CURRENTG CHARGING PEDESTAL === */}
                  <g>
                    <rect
                      x="78"
                      y="327"
                      width="108"
                      height="16"
                      rx="5"
                      fill="#0E1526"
                      stroke="#1F2D4A"
                      strokeWidth="1.2"
                    />
                    <rect x="90" y="321" width="84" height="7" rx="2" fill="#18243E" />

                    <rect
                      x="100"
                      y="102"
                      width="64"
                      height="221"
                      rx="14"
                      fill="url(#cg-pedestal-body)"
                      stroke="#2B3F66"
                      strokeWidth="1.5"
                    />
                    {/* Chamfer rim highlight */}
                    <rect x="106" y="112" width="5" height="200" rx="2.5" fill="#F1F5FF" opacity="0.1" />

                    {/* Display screen */}
                    <rect x="113" y="126" width="38" height="52" rx="7" fill="#060A14" stroke="#1F2D4A" strokeWidth="1" />
                    <path d="M 134 137 L 126 149 H 132 L 130 159 L 138 147 H 132 Z" fill="#22D3EE" />
                    <rect x="120" y="166" width="24" height="3" rx="1.5" fill="#1E293B" />
                    <motion.rect
                      x="120"
                      y="166"
                      width="24"
                      height="3"
                      rx="1.5"
                      fill="#A3E635"
                      style={{ opacity: pedestalActiveOpacity }}
                    />

                    {/* LED Status Strip */}
                    <rect x="129.5" y="192" width="5" height="82" rx="2.5" fill="#060A14" />
                    <motion.rect
                      x="129.5"
                      y="192"
                      width="5"
                      height="82"
                      rx="2.5"
                      fill="#22D3EE"
                      filter="url(#cg-glow-sm)"
                      style={{ opacity: pedestalReadyOpacity }}
                    />
                    <motion.rect
                      x="129.5"
                      y="192"
                      width="5"
                      height="82"
                      rx="2.5"
                      fill="#A3E635"
                      filter="url(#cg-glow-sm)"
                      style={{ opacity: pedestalActiveOpacity }}
                    />

                    <text
                      x="132"
                      y="296"
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="700"
                      letterSpacing="1.6"
                      fill="#93A5C6"
                    >
                      CURRENTG
                    </text>
                    <text
                      x="132"
                      y="309"
                      textAnchor="middle"
                      fontSize="6.5"
                      fontWeight="600"
                      letterSpacing="1"
                      fill="#64748B"
                    >
                      22 kW AC
                    </text>

                    {/* Side holster outlet socket */}
                    <rect x="162" y="208" width="11" height="20" rx="3" fill="#253453" stroke="#3B4F72" strokeWidth="1" />
                    <circle cx={CABLE_P0.x} cy={CABLE_P0.y} r="3.5" fill="#060A14" />
                  </g>

                  {/* === DETAILED MODERN SPORTS-EV FASTBACK === */}
                  <g>
                    {/* Main sculpted fastback silhouette */}
                    <path
                      d="M 272 288
                         C 265 266, 263 236, 269 212
                         L 275 199
                         C 278 194, 286 194, 294 195
                         C 326 184, 384 152, 466 141
                         C 526 134, 594 139, 646 164
                         L 694 191
                         C 748 194, 804 202, 846 218
                         C 864 225, 874 238, 874 256
                         L 872 282
                         C 871 294, 860 301, 842 302
                         L 802 303
                         C 799 266, 777 244, 748 244
                         C 719 244, 697 266, 694 303
                         L 446 303
                         C 443 266, 421 244, 392 244
                         C 363 244, 341 266, 338 303
                         L 304 302
                         C 286 301, 276 296, 272 288 Z"
                      fill="url(#cg-ev-body)"
                      stroke="#3B4F72"
                      strokeWidth="1.4"
                    />

                    {/* Subtle metallic roof & hood crown highlight */}
                    <path
                      d="M 296 195 C 344 176, 404 148, 492 140 C 574 134, 644 158, 692 192"
                      fill="none"
                      stroke="url(#cg-ev-haunch)"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 696 194 C 754 197, 808 205, 846 220"
                      fill="none"
                      stroke="#BAE6FD"
                      strokeWidth="1.4"
                      strokeOpacity="0.45"
                      strokeLinecap="round"
                    />

                    {/* Ducktail aero lip spoiler flick */}
                    <path
                      d="M 271 200 L 284 190 L 304 195 L 280 202 Z"
                      fill="#1E293B"
                      stroke="#64748B"
                      strokeWidth="0.9"
                    />

                    {/* Lower carbon aero rocker skirt, front splitter & rear diffuser */}
                    <path
                      d="M 446 291 L 694 291 L 694 304 L 446 304 Z"
                      fill="#060A14"
                      stroke="#1F2D4A"
                      strokeWidth="0.8"
                    />
                    {/* Rear multi-fin aero diffuser */}
                    <path
                      d="M 271 285 C 282 297, 304 302, 338 303 L 338 292 L 269 278 Z"
                      fill="#050912"
                    />
                    <line x1="286" y1="286" x2="290" y2="299" stroke="#334155" strokeWidth="1.5" />
                    <line x1="298" y1="289" x2="302" y2="301" stroke="#334155" strokeWidth="1.5" />
                    {/* Front carbon splitter lip */}
                    <path
                      d="M 802 303 L 866 299 C 874 298, 878 294, 878 290 L 854 290 L 802 294 Z"
                      fill="#050912"
                      stroke="#334155"
                      strokeWidth="0.9"
                    />

                    {/* Progressive illuminated battery cells inside side rocker sill (24% -> 80%) */}
                    <g aria-hidden="true">
                      {SILL_CELLS.map((cell) => {
                        const isLit = cell < litSillCells;
                        const x = 460 + cell * 22.5;
                        return (
                          <rect
                            key={cell}
                            x={x}
                            y="294.5"
                            width="17"
                            height="3.2"
                            rx="1.6"
                            fill={
                              isLit
                                ? cell >= 6
                                  ? "#A3E635"
                                  : "#22D3EE"
                                : "#152038"
                            }
                            opacity={isLit ? 0.92 : 0.45}
                          />
                        );
                      })}
                    </g>

                    {/* Underbody glowing energy strip (scales & intensifies as SOC rises) */}
                    <motion.line
                      x1="448"
                      y1="303"
                      x2="692"
                      y2="303"
                      stroke="url(#cg-underbody-pulse)"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      filter="url(#cg-glow-sm)"
                      style={{ opacity: underbodyGlowOpacity }}
                    />

                    {/* Tinted Panoramic Glass Canopy */}
                    <path
                      d="M 346 191 C 398 158, 466 144, 526 144 C 588 144, 646 162, 680 192 Z"
                      fill="url(#cg-glass-canopy)"
                      stroke="#253658"
                      strokeWidth="1.2"
                    />
                    <g clipPath="url(#cg-canopy-clip)">
                      {/* Subtle interior sport seat headrests silhouette */}
                      <path
                        d="M 464 192 L 470 169 C 472 164, 480 164, 482 170 L 486 192 Z"
                        fill="#080F1E"
                        opacity="0.85"
                      />
                      <path
                        d="M 556 192 L 560 168 C 562 163, 570 163, 572 169 L 576 192 Z"
                        fill="#080F1E"
                        opacity="0.85"
                      />
                      {/* Gloss sky / cyan reflection streaks */}
                      <polygon
                        points="398,144 452,144 416,196 368,196"
                        fill="#BAE6FD"
                        opacity="0.14"
                      />
                      <polygon
                        points="468,144 484,144 448,196 434,196"
                        fill="#FFFFFF"
                        opacity="0.08"
                      />
                      <polygon
                        points="584,144 630,144 606,196 566,196"
                        fill="#22D3EE"
                        opacity="0.12"
                      />
                      {/* Slim canted flush B-pillar */}
                      <line x1="528" y1="141" x2="516" y2="195" stroke="#060A14" strokeWidth="7" />
                      <line x1="528" y1="141" x2="516" y2="195" stroke="#334155" strokeWidth="0.9" strokeOpacity="0.6" />
                    </g>

                    {/* Sculpted body character lines & muscular haunch highlights */}
                    <path
                      d="M 284 214 C 378 206, 560 205, 838 224"
                      fill="none"
                      stroke="url(#cg-ev-haunch)"
                      strokeWidth="1.6"
                    />
                    {/* Recessed sculpted door aero blade */}
                    <path
                      d="M 448 258 C 520 270, 610 270, 682 254 L 686 276 C 610 286, 518 286, 444 276 Z"
                      fill="#0B1220"
                      fillOpacity="0.52"
                      stroke="#334155"
                      strokeWidth="0.7"
                      strokeOpacity="0.55"
                    />
                    {/* Front fender side aero vent gill */}
                    <path
                      d="M 672 238 L 690 232 L 696 268 L 678 272 Z"
                      fill="#060A14"
                      stroke="#253658"
                      strokeWidth="0.8"
                    />
                    <line x1="680" y1="244" x2="690" y2="241" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1" />
                    <line x1="682" y1="254" x2="692" y2="251" stroke="#38BDF8" strokeOpacity="0.3" strokeWidth="1" />

                    {/* Coachbuilt panel shut lines */}
                    <path d="M 452 192 C 446 226, 448 256, 456 290" fill="none" stroke="#060A14" strokeWidth="1" strokeOpacity="0.65" />
                    <path d="M 558 192 C 556 226, 558 258, 562 290" fill="none" stroke="#060A14" strokeWidth="1" strokeOpacity="0.65" />
                    <path d="M 664 192 C 668 220, 672 252, 674 288" fill="none" stroke="#060A14" strokeWidth="1" strokeOpacity="0.65" />

                    {/* Flush pop-out door handles */}
                    <rect x="478" y="218" width="24" height="3.2" rx="1.6" fill="#0B1220" stroke="#475569" strokeWidth="0.7" />
                    <rect x="482" y="219.2" width="16" height="0.9" rx="0.45" fill="#22D3EE" opacity="0.55" />
                    <rect x="598" y="220" width="24" height="3.2" rx="1.6" fill="#0B1220" stroke="#475569" strokeWidth="0.7" />
                    <rect x="602" y="221.2" width="16" height="0.9" rx="0.45" fill="#22D3EE" opacity="0.55" />

                    {/* Sculpted wing mirror with LED blade */}
                    <path
                      d="M 616 193 L 642 181 L 650 189 L 634 199 Z"
                      fill="#1E293B"
                      stroke="#475569"
                      strokeWidth="0.9"
                    />
                    <line x1="636" y1="187" x2="646" y2="188" stroke="#67E8F9" strokeWidth="1.2" strokeLinecap="round" />

                    {/* Sharp Front Matrix DRL Blade */}
                    <g>
                      <path
                        d="M 812 223 L 866 232 L 860 242 L 818 232 Z"
                        fill="#060A14"
                        stroke="#334155"
                        strokeWidth="0.9"
                      />
                      <path
                        d="M 818 227 L 864 234"
                        stroke="#22D3EE"
                        strokeWidth="4.2"
                        strokeLinecap="round"
                        filter="url(#cg-glow-sm)"
                      />
                      <path
                        d="M 822 227.5 L 862 234"
                        stroke="#F1F5FF"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </g>

                    {/* Lower front intake louver */}
                    <path
                      d="M 828 264 L 870 264 L 866 284 L 818 284 Z"
                      fill="#050912"
                      stroke="#1F2D4A"
                      strokeWidth="0.8"
                    />
                    <line x1="826" y1="271" x2="868" y2="271" stroke="#334155" strokeWidth="1" />
                    <line x1="824" y1="278" x2="867" y2="278" stroke="#334155" strokeWidth="1" />

                    {/* Sharp Rear Wrap-Around LED Lightbar */}
                    <g>
                      <path
                        d="M 268 212 L 318 211"
                        stroke="#F43F5E"
                        strokeWidth="5"
                        strokeLinecap="round"
                        filter="url(#cg-glow-sm)"
                      />
                      <path
                        d="M 271 212 L 314 211"
                        stroke="#FFE4E6"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </g>

                    {/* Turbine Alloy Wheels with glowing brake calipers */}
                    <TurbineWheel cx={392} cy={300} caliperSide="right" />
                    <TurbineWheel cx={748} cy={300} caliperSide="left" />

                    {/* === ILLUMINATED CHARGE-PORT DOOR & SOCKET (334, 226) === */}
                    <g>
                      {/* Recessed metallic port housing */}
                      <rect
                        x="320"
                        y="212"
                        width="28"
                        height="28"
                        rx="6"
                        fill="#060A14"
                        stroke="#475569"
                        strokeWidth="1.3"
                      />
                      <circle cx={PORT_CENTER.x} cy={PORT_CENTER.y} r="10" fill="#0B1220" stroke="#334155" strokeWidth="1" />
                      {/* Inner CCS2 pins detail */}
                      <circle cx="330.5" cy="223" r="1.4" fill="#94A3B8" />
                      <circle cx="337.5" cy="223" r="1.4" fill="#94A3B8" />
                      <circle cx="334" cy="229.5" r="1.7" fill="#94A3B8" />

                      {/* Hinged aerodynamic charge-port door flap swinging open */}
                      <motion.g
                        style={{
                          rotate: portDoorRotate,
                          transformBox: "view-box",
                          transformOrigin: "348px 212px",
                        }}
                      >
                        <rect
                          x="320"
                          y="212"
                          width="28"
                          height="28"
                          rx="6"
                          fill="#1A2640"
                          stroke="#67E8F9"
                          strokeOpacity="0.6"
                          strokeWidth="1"
                        />
                        <line x1="326" y1="226" x2="342" y2="226" stroke="#22D3EE" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
                      </motion.g>

                      {/* Beat 1: Pulsing cyan ready ring */}
                      <motion.g style={{ opacity: readyRingGroupOpacity }}>
                        <motion.circle
                          cx={PORT_CENTER.x}
                          cy={PORT_CENTER.y}
                          r="12"
                          fill="none"
                          stroke="#22D3EE"
                          strokeWidth="2"
                          animate={
                            shouldReduceMotion
                              ? undefined
                              : { scale: [1, 1.52, 1], opacity: [0.85, 0.12, 0.85] }
                          }
                          transition={{
                            duration: 2.1,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                          style={{ transformBox: "fill-box", transformOrigin: "center" }}
                        />
                        <circle
                          cx={PORT_CENTER.x}
                          cy={PORT_CENTER.y}
                          r="10.5"
                          fill="none"
                          stroke="#22D3EE"
                          strokeWidth="1.6"
                          filter="url(#cg-glow-sm)"
                        />
                      </motion.g>

                      {/* Beat 3: Dock & Lock shockwave ring */}
                      <motion.circle
                        cx={PORT_CENTER.x}
                        cy={PORT_CENTER.y}
                        r="14"
                        fill="none"
                        stroke="#A3E635"
                        strokeWidth="3.2"
                        filter="url(#cg-glow-lg)"
                        style={{
                          scale: lockFlashScale,
                          opacity: lockFlashOpacity,
                          transformBox: "fill-box",
                          transformOrigin: "center",
                        }}
                      />

                      {/* Steady locked cyan-volt ring once docked */}
                      <motion.circle
                        cx={PORT_CENTER.x}
                        cy={PORT_CENTER.y}
                        r="10.8"
                        fill="none"
                        stroke="#A3E635"
                        strokeWidth="2.4"
                        filter="url(#cg-glow-sm)"
                        style={{ opacity: lockRingOpacity }}
                      />
                    </g>
                  </g>

                  {/* === ANIMATED PLASMA CABLE & NOZZLE === */}
                  <g>
                    {/* Wide ambient cable plasma bloom */}
                    <motion.path
                      d={CABLE_PATH}
                      fill="none"
                      stroke="#22D3EE"
                      strokeWidth="11"
                      strokeLinecap="round"
                      filter="url(#cg-glow-lg)"
                      style={{ opacity: energyFlowOpacity }}
                    />

                    {/* Main braided heavy-gauge charging cable */}
                    <motion.path
                      d={CABLE_PATH}
                      fill="none"
                      stroke="#1E293B"
                      strokeWidth="6.8"
                      strokeLinecap="round"
                      style={{ pathLength: cablePathLength }}
                    />

                    {/* Specular sheath ridge */}
                    <motion.path
                      d={CABLE_PATH}
                      fill="none"
                      stroke="#64748B"
                      strokeOpacity="0.45"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      style={{ pathLength: cablePathLength }}
                    />

                    {/* High-contrast animated plasma streak layer 1 */}
                    <motion.path
                      d={CABLE_PATH}
                      fill="none"
                      stroke="url(#cg-plasma-grad)"
                      strokeWidth="3.8"
                      strokeLinecap="round"
                      strokeDasharray="18 54"
                      filter="url(#cg-glow-sm)"
                      className="animate-cable-flow"
                      style={{ opacity: energyFlowOpacity }}
                    />

                    {/* High-contrast faster volt-lime core plasma pulse layer 2 */}
                    <motion.path
                      d={CABLE_PATH}
                      fill="none"
                      stroke="#F1F5FF"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeDasharray="8 88"
                      className="animate-cable-plasma"
                      style={{ opacity: energyFlowOpacity }}
                    />

                    {/* Connector Nozzle following exact arc-length position & tangent */}
                    <motion.g transform={nozzleTransform}>
                      <rect x="-10" y="-4" width="12" height="8" rx="3" fill="#060A14" />
                      <path
                        d="M -1 -6.5 L 10 -7 C 13.5 -7, 15.5 -4.5, 15.5 0 C 15.5 4.5, 13.5 7, 10 7 L -1 6.5 Z"
                        fill="#E2E8F0"
                        stroke="#334155"
                        strokeWidth="1"
                      />
                      {/* Status LED bar on nozzle */}
                      <rect x="2.5" y="-1.75" width="7.5" height="3.5" rx="1.75" fill="#A3E635" />
                      {/* CCS2 latch tip locking into port (334, 226) */}
                      <rect x="14.5" y="-3.5" width="6" height="7" rx="1.5" fill="#64748B" />
                    </motion.g>
                  </g>

                  {/* === ELECTRIC SPARKS & MICRO-ARCS ON DOCKING (55% - 75% SCROLL) === */}
                  {!shouldReduceMotion && (
                    <g aria-hidden="true" className="pointer-events-none">
                      {/* Wave A jagged arcs */}
                      <motion.g
                        style={{
                          opacity: sparkWaveAOpacity,
                          scale: sparkWaveAScale,
                          transformBox: "view-box",
                          transformOrigin: `${PORT_CENTER.x}px ${PORT_CENTER.y}px`,
                        }}
                      >
                        {SPARK_ARCS_WAVE_A.map((arc, idx) => (
                          <path
                            key={idx}
                            d={arc.d}
                            fill="none"
                            stroke={arc.color}
                            strokeWidth={arc.width}
                            strokeLinecap="round"
                            strokeLinejoin="bevel"
                            filter="url(#cg-glow-sm)"
                          />
                        ))}
                      </motion.g>

                      {/* Wave B jagged arcs */}
                      <motion.g
                        style={{
                          opacity: sparkWaveBOpacity,
                          scale: sparkWaveBScale,
                          transformBox: "view-box",
                          transformOrigin: `${PORT_CENTER.x}px ${PORT_CENTER.y}px`,
                        }}
                      >
                        {SPARK_ARCS_WAVE_B.map((arc, idx) => (
                          <path
                            key={idx}
                            d={arc.d}
                            fill="none"
                            stroke={arc.color}
                            strokeWidth={arc.width}
                            strokeLinecap="round"
                            strokeLinejoin="bevel"
                            filter="url(#cg-glow-sm)"
                          />
                        ))}
                      </motion.g>

                      {/* Flying spark embers */}
                      <motion.g
                        style={{
                          opacity: sparkEmberOpacity,
                          scale: sparkEmberScale,
                          transformBox: "view-box",
                          transformOrigin: `${PORT_CENTER.x}px ${PORT_CENTER.y}px`,
                        }}
                      >
                        {SPARK_EMBERS.map((spark, idx) => (
                          <circle
                            key={idx}
                            cx={spark.x}
                            cy={spark.y}
                            r={spark.r}
                            fill={spark.color}
                          />
                        ))}
                      </motion.g>
                    </g>
                  )}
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
                                ? "text-[var(--volt)]"
                                : "text-[var(--accent-2)]"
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
                              ? "bg-gradient-to-r from-[#22D3EE] to-[#A3E635]"
                              : "bg-gradient-to-r from-[#3B82F6] to-[#22D3EE]"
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
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--volt)]/40 bg-[var(--volt)]/10 text-[10px] font-mono font-semibold text-[var(--volt)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--volt)]" />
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
