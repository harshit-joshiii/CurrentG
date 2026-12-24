"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  LogIn,
  MapPin,
  PlugZap,
  ShieldCheck,
  UserPlus,
  X,
  Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  formatDistanceKm,
  isSafeImageUrl,
  type MapCharger,
  type MapCurrentUser,
} from "@/lib/types/charger";

interface BookingDrawerProps {
  charger: MapCharger | null;
  currentUser: MapCurrentUser | null;
  onClose: () => void;
}

const DURATION_PRESETS = [0.5, 1, 2, 3, 4, 6];

/**
 * Returns local datetime-local input string rounded up to the next full hour.
 */
function getNextRoundedHourLocalValue(): string {
  const now = new Date();
  now.setMinutes(0, 0, 0);
  now.setHours(now.getHours() + 1);

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function formatDisplayDateTime(localValue: string): string {
  const parsed = new Date(localValue);
  if (Number.isNaN(parsed.getTime())) return localValue;
  return parsed.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function BookingDrawer({
  charger,
  currentUser,
  onClose,
}: BookingDrawerProps) {
  // Close on Escape
  useEffect(() => {
    if (!charger) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [charger, onClose]);

  return (
    <AnimatePresence>
      {charger && (
        <div
          key="booking-drawer-overlay"
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-drawer-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#060A14]/75 backdrop-blur-sm"
          />

          {/* Slide-over Panel keyed by charger.id so form resets without setState-in-effect */}
          <BookingDrawerPanel
            key={charger.id}
            charger={charger}
            currentUser={currentUser}
            onClose={onClose}
          />
        </div>
      )}
    </AnimatePresence>
  );
}

function BookingDrawerPanel({
  charger,
  currentUser,
  onClose,
}: {
  charger: MapCharger;
  currentUser: MapCurrentUser | null;
  onClose: () => void;
}) {
  const [startTime, setStartTime] = useState<string>(() =>
    getNextRoundedHourLocalValue()
  );
  const [durationHours, setDurationHours] = useState<number>(1.5);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);
  const showPhoto =
    isSafeImageUrl(charger.photo_url) && failedPhotoUrl !== charger.photo_url;
  const [confirmed, setConfirmed] = useState<{
    bookingId: string;
    totalPrice: number;
    durationHours: number;
    startTime: string;
    notificationWarning?: string | null;
  } | null>(null);

  const totalPrice = useMemo(() => {
    return Math.round(charger.price_per_hour * durationHours);
  }, [charger.price_per_hour, durationHours]);

  const sliderProgressPercent = ((durationHours - 0.5) / (6 - 0.5)) * 100;

  const isOwnCharger = Boolean(
    currentUser && charger.host_id === currentUser.id
  );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!currentUser || isOwnCharger) {
      return;
    }

    setSubmitError(null);

    if (charger.is_available !== true) {
      setSubmitError(
        "This charger is currently unavailable or already booked."
      );
      return;
    }

    const parsedDate = new Date(startTime);
    if (Number.isNaN(parsedDate.getTime())) {
      setSubmitError("Please choose a valid start date and time.");
      return;
    }

    if (durationHours < 0.5 || durationHours > 6) {
      setSubmitError("Duration must be between 0.5 and 6 hours.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();

      // 1. Insert booking row and retrieve its id — stop immediately on any error
      const { data: insertedBooking, error: bookingError } = await supabase
        .from("bookings")
        .insert({
          charger_id: charger.id,
          driver_id: currentUser.id,
          host_id: charger.host_id,
          start_time: parsedDate.toISOString(),
          duration_hours: durationHours,
          total_price: totalPrice,
          status: "pending",
        })
        .select("id")
        .single();

      if (bookingError) {
        setSubmitError(bookingError.message);
        return;
      }

      if (!insertedBooking?.id) {
        setSubmitError(
          "Could not create your booking request. Please try again."
        );
        return;
      }

      // 2. Only after the booking insert succeeds, notify the charger host
      const driverName =
        currentUser.fullName?.trim() ||
        currentUser.email?.split("@")[0] ||
        "An EV driver";

      const { error: notificationError } = await supabase
        .from("notifications")
        .insert({
          user_id: charger.host_id,
          booking_id: insertedBooking.id,
          title: "New Charge Request",
          message: `${driverName} requested ${durationHours}h at ${charger.title} (₹${totalPrice})`,
        });

      setConfirmed({
        bookingId: insertedBooking.id,
        totalPrice,
        durationHours,
        startTime,
        notificationWarning: notificationError
          ? `Your request was saved, though the instant host alert could not be dispatched: ${notificationError.message}`
          : null,
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while submitting your request. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
          <motion.aside
            initial={{ x: "100%", opacity: 0.7 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0.7 }}
            transition={{
              type: "spring",
              damping: 30,
              stiffness: 320,
              mass: 0.9,
            }}
            data-lenis-prevent
            className="relative z-10 w-full max-w-md h-full bg-[var(--surface)] border-l border-[var(--border)] shadow-[-16px_0_48px_-12px_rgba(0,0,0,0.85),0_0_40px_-16px_rgba(34,211,238,0.22)] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--border)] bg-[var(--surface)]/95">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-2)]">
                  <Zap className="w-3.5 h-3.5 fill-current" />
                  Charge Request
                </span>
                <h2
                  id="booking-drawer-title"
                  className="mt-1 font-display text-lg font-bold text-[var(--fg)] truncate"
                >
                  {charger.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close booking drawer"
                className="p-2 rounded-lg border border-[var(--border)] bg-[var(--bg)]/60 text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent-2)]/50 transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              {/* Charger Photo Banner */}
              {showPhoto && charger.photo_url && (
                <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg)]">
                  <img
                    src={charger.photo_url}
                    alt={charger.title}
                    onError={() => setFailedPhotoUrl(charger.photo_url)}
                    className="aspect-video w-full object-cover"
                  />
                </div>
              )}

              {/* Charger Specs Card */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)]/70 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                      charger.is_available
                        ? "border-[var(--volt)]/40 bg-[var(--volt)]/10 text-[var(--volt)]"
                        : "border-slate-500/35 bg-slate-500/15 text-slate-400"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        charger.is_available
                          ? "bg-[var(--volt)] shadow-[0_0_6px_var(--volt)]"
                          : "bg-slate-400"
                      }`}
                    />
                    {charger.is_available ? "Available Now" : "Unavailable / Booked"}
                  </span>

                  {typeof charger.distance_km === "number" && (
                    <span className="font-mono text-[11px] text-[var(--accent-2)]">
                      {formatDistanceKm(charger.distance_km)} away
                    </span>
                  )}
                </div>

                <p className="text-xs text-[var(--fg-muted)] flex items-start gap-1.5 leading-relaxed">
                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--accent-2)]" />
                  <span>{charger.address}</span>
                </p>

                <p className="text-xs text-[var(--fg-muted)]">
                  Hosted by{" "}
                  <span className="text-[var(--fg)] font-medium">
                    {charger.host_name}
                  </span>
                </p>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border)]/80">
                  <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] px-2.5 py-2">
                    <span className="block text-[10px] uppercase tracking-wide text-[var(--fg-muted)]">
                      Plug
                    </span>
                    <span className="mt-0.5 block font-mono text-xs font-semibold text-[var(--accent-2)]">
                      {charger.connector_type}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] px-2.5 py-2">
                    <span className="block text-[10px] uppercase tracking-wide text-[var(--fg-muted)]">
                      Output
                    </span>
                    <span className="mt-0.5 block font-mono text-xs font-semibold text-[var(--fg)]">
                      {charger.power_kw} kW
                    </span>
                  </div>
                  <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] px-2.5 py-2">
                    <span className="block text-[10px] uppercase tracking-wide text-[var(--fg-muted)]">
                      Rate
                    </span>
                    <span className="mt-0.5 block font-mono text-xs font-semibold text-[var(--volt)]">
                      ₹{charger.price_per_hour}/hr
                    </span>
                  </div>
                </div>
              </div>

              {/* Confirmed State */}
              {confirmed ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-2xl border border-[var(--volt)]/40 bg-[var(--volt)]/8 p-5 space-y-4 text-center"
                >
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--volt)]/15 border border-[var(--volt)]/45 flex items-center justify-center text-[var(--volt)] shadow-[0_0_28px_rgba(163,230,53,0.35)]">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-display text-lg font-bold text-[var(--fg)]">
                      Request Sent · Awaiting Host Approval
                    </h3>
                    <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                      We notified{" "}
                      <span className="text-[var(--fg)] font-medium">
                        {charger.host_name}
                      </span>{" "}
                      about your booking request. You&apos;ll see updates on your
                      dashboard.
                    </p>
                  </div>

                  <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/80 p-3.5 text-left space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--fg-muted)]">Start</span>
                      <span className="font-medium text-[var(--fg)]">
                        {formatDisplayDateTime(confirmed.startTime)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--fg-muted)]">Duration</span>
                      <span className="font-mono font-medium text-[var(--fg)]">
                        {confirmed.durationHours}h
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
                      <span className="text-[var(--fg-muted)]">Total</span>
                      <span className="font-mono text-sm font-bold text-[var(--volt)]">
                        ₹{confirmed.totalPrice.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>

                  {confirmed.notificationWarning && (
                    <p className="text-[11px] text-amber-300/90 flex items-center justify-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{confirmed.notificationWarning}</span>
                    </p>
                  )}

                  <div className="flex flex-col gap-2.5 pt-1">
                    <Link
                      href="/dashboard"
                      className="btn-primary-gradient w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
                    >
                      View Bookings on Dashboard
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={onClose}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/60 px-4 py-2.5 text-sm font-medium text-[var(--fg)] hover:border-[var(--accent-2)]/50 transition-colors cursor-pointer"
                    >
                      Back to Map
                    </button>
                  </div>
                </motion.div>
              ) : !currentUser ? (
                /* Not Logged In Prompt */
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-5 space-y-4">
                  <div className="w-11 h-11 rounded-xl accent-chip flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-base font-bold text-[var(--fg)]">
                      Sign in to request this charger
                    </h3>
                    <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
                      Create a free driver account or log in to send a live
                      booking request directly to {charger.host_name}.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2.5 pt-1">
                    <Link
                      href="/login"
                      className="btn-primary-gradient w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
                    >
                      <LogIn className="w-4 h-4" />
                      Log in
                    </Link>
                    <Link
                      href="/signup"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm font-semibold text-[var(--fg)] hover:border-[var(--accent-2)]/50 hover:text-[var(--accent-2)] transition-colors"
                    >
                      <UserPlus className="w-4 h-4" />
                      Create Account
                    </Link>
                  </div>
                </div>
              ) : isOwnCharger ? (
                /* Host viewing own charger */
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-5 space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center text-[var(--accent-2)]">
                    <PlugZap className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-base font-bold text-[var(--fg)]">
                    This is your listed charger
                  </h3>
                  <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                    You cannot submit a charge request for your own listing.
                    Manage availability from your host dashboard.
                  </p>
                  <Link
                    href="/dashboard"
                    className="btn-primary-gradient inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold w-full"
                  >
                    Open Dashboard
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ) : (
                /* Booking Form */
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  {!charger.is_available && (
                    <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <p>
                        This charger is currently unavailable or already booked
                        and cannot accept new requests right now.
                      </p>
                    </div>
                  )}

                  {/* Start Date & Time */}
                  <div className="space-y-2">
                    <label
                      htmlFor="booking-start-time"
                      className="flex items-center gap-1.5 text-sm font-medium text-[var(--fg)]"
                    >
                      <CalendarClock className="w-4 h-4 text-[var(--accent-2)]" />
                      Start Date &amp; Time
                    </label>
                    <input
                      id="booking-start-time"
                      type="datetime-local"
                      required
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-mono text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-2)] focus:border-[var(--accent-2)] transition-colors [color-scheme:dark]"
                    />
                  </div>

                  {/* Duration Slider + Presets */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="booking-duration"
                        className="flex items-center gap-1.5 text-sm font-medium text-[var(--fg)]"
                      >
                        <Clock className="w-4 h-4 text-[var(--accent-2)]" />
                        Duration
                      </label>
                      <span className="font-mono text-sm font-bold text-[var(--accent-2)] bg-[var(--accent-2)]/10 border border-[var(--accent-2)]/30 rounded-lg px-2.5 py-0.5">
                        {durationHours} {durationHours === 1 ? "hour" : "hours"}
                      </span>
                    </div>

                    <input
                      id="booking-duration"
                      type="range"
                      min={0.5}
                      max={6}
                      step={0.5}
                      value={durationHours}
                      onChange={(e) => setDurationHours(Number(e.target.value))}
                      className="volt-slider w-full"
                      style={{
                        background: `linear-gradient(90deg, var(--accent) 0%, var(--accent-2) ${sliderProgressPercent}%, var(--surface-subtle) ${sliderProgressPercent}%, var(--surface-subtle) 100%)`,
                      }}
                    />

                    <div className="flex items-center justify-between text-[10px] font-mono text-[var(--fg-muted)]">
                      <span>0.5h</span>
                      <span>3h</span>
                      <span>6h</span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {DURATION_PRESETS.map((preset) => {
                        const active = durationHours === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setDurationHours(preset)}
                            className={`rounded-lg px-2.5 py-1 text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                              active
                                ? "border-[var(--accent-2)] bg-[var(--accent-2)]/15 text-[var(--accent-2)]"
                                : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent)]/50"
                            }`}
                          >
                            {preset}h
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Live Total Price Breakdown */}
                  <div className="rounded-2xl border border-[var(--border)] bg-gradient-to-br from-[var(--surface-subtle)]/65 to-[var(--bg)] p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs text-[var(--fg-muted)]">
                      <span>
                        ₹{charger.price_per_hour}/hr × {durationHours}h
                      </span>
                      <span className="font-mono">
                        ~{(charger.power_kw * durationHours).toFixed(1)} kWh est.
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between pt-2 border-t border-[var(--border)]">
                      <span className="text-sm font-medium text-[var(--fg)]">
                        Total Price
                      </span>
                      <span className="font-mono text-2xl font-bold text-[var(--volt)]">
                        ₹{totalPrice.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>

                  {submitError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <p>{submitError}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || !charger.is_available}
                    className="btn-primary-gradient w-full inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-55 disabled:pointer-events-none cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Sending Request…
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 fill-current" />
                        Send Charge Request · ₹
                        {totalPrice.toLocaleString("en-IN")}
                      </>
                    )}
                  </button>

                  <p className="text-[11px] text-center text-[var(--fg-muted)]">
                    No charge yet. Your host will approve the slot first.
                  </p>
                </form>
              )}
            </div>
          </motion.aside>
  );
}
