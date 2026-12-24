import { Zap } from "lucide-react";

export function MapRadarLoader({
  label = "Initializing live charger grid…",
}: {
  label?: string;
}) {
  return (
    <div
      className="relative w-full h-full flex flex-col items-center justify-center bg-[var(--bg)] overflow-hidden"
      role="status"
      aria-live="polite"
    >
      {/* Subtle dark grid backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(31,45,74,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(31,45,74,0.5) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      {/* Ambient glow */}
      <div
        aria-hidden="true"
        className="absolute w-72 h-72 rounded-full bg-[var(--accent-2)]/10 blur-3xl"
      />

      {/* Radar Circle */}
      <div className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center">
        <span className="absolute inset-0 rounded-full border border-[var(--accent-2)]/20" />
        <span className="absolute inset-6 rounded-full border border-[var(--accent-2)]/25" />
        <span className="absolute inset-12 rounded-full border border-[var(--accent-2)]/30" />

        {/* Crosshair */}
        <span className="absolute inset-x-0 top-1/2 h-px bg-[var(--accent-2)]/15" />
        <span className="absolute inset-y-0 left-1/2 w-px bg-[var(--accent-2)]/15" />

        {/* Rotating radar sweep */}
        <div
          aria-hidden="true"
          className="cg-radar-sweep absolute inset-0 rounded-full"
          style={{
            background:
              "conic-gradient(from 0deg, rgba(34,211,238,0.28) 0deg, rgba(163,230,53,0.12) 28deg, transparent 78deg, transparent 360deg)",
          }}
        />

        {/* Center beacon */}
        <div className="relative z-10 w-11 h-11 rounded-full bg-[var(--surface)] border border-[var(--accent-2)]/50 flex items-center justify-center shadow-[0_0_24px_rgba(34,211,238,0.38)]">
          <Zap className="w-5 h-5 text-[var(--volt)] fill-current" />
        </div>
      </div>

      <p className="relative z-10 mt-6 font-mono text-xs sm:text-sm tracking-wide text-[var(--fg-muted)]">
        {label}
      </p>
    </div>
  );
}
