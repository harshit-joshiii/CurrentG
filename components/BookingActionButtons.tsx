"use client";

import type { MouseEvent } from "react";
import { BadgeCheck, Ban, Check, Loader2, X } from "lucide-react";
import type { BookingStatus, NormalizedBooking } from "@/lib/types/booking";

interface BookingActionButtonsProps {
  booking: Pick<NormalizedBooking, "id" | "host_id" | "driver_id" | "status">;
  currentUserId: string | null | undefined;
  activeAction?: BookingStatus | null;
  disabled?: boolean;
  size?: "md" | "sm" | "xs";
  stopPropagation?: boolean;
  onAccept?: () => void;
  onDecline?: () => void;
  onComplete?: () => void;
  onCancel?: () => void;
}

/**
 * Single source of truth for per-booking ownership action buttons across:
 * - Dashboard "Requests" tab
 * - Dashboard "My Bookings" tab
 * - Dashboard "Activity" tab
 * - NotificationBell popover
 *
 * Strictly checks booking.host_id / booking.driver_id against currentUserId
 * (never profile.role).
 */
export function BookingActionButtons({
  booking,
  currentUserId,
  activeAction = null,
  disabled = false,
  size = "md",
  stopPropagation = false,
  onAccept,
  onDecline,
  onComplete,
  onCancel,
}: BookingActionButtonsProps) {
  if (!currentUserId) return null;

  const isBookingHost = booking.host_id === currentUserId;
  const isBookingDriver = booking.driver_id === currentUserId && !isBookingHost;

  const paddingClass =
    size === "md"
      ? "rounded-xl px-4 py-2 text-xs gap-1.5"
      : size === "sm"
      ? "rounded-lg px-3 py-1 text-xs gap-1"
      : "rounded-lg px-2.5 py-1 text-[11px] gap-1";

  const subtlePaddingClass =
    size === "md"
      ? "rounded-xl px-3.5 py-2 text-xs gap-1.5"
      : size === "sm"
      ? "rounded-lg px-3 py-1 text-xs gap-1"
      : "rounded-lg px-2.5 py-1 text-[11px] gap-1";

  const iconClass = size === "xs" ? "w-3 h-3" : "w-3.5 h-3.5";

  function wrapClick(handler?: () => void) {
    return (e: MouseEvent<HTMLButtonElement>) => {
      if (stopPropagation) {
        e.stopPropagation();
      }
      handler?.();
    };
  }

  // Host + pending: BOTH solid Accept AND subtle Decline. Never Cancel.
  if (isBookingHost && booking.status === "pending") {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={wrapClick(onAccept)}
          disabled={disabled}
          className={`inline-flex items-center ${paddingClass} bg-[#A3E635] hover:bg-[#bef264] text-[#060A14] font-semibold transition-colors disabled:opacity-55 cursor-pointer`}
        >
          {activeAction === "accepted" ? (
            <Loader2 className={`${iconClass} animate-spin`} />
          ) : (
            <Check className={iconClass} />
          )}
          Accept
        </button>

        <button
          type="button"
          onClick={wrapClick(onDecline)}
          disabled={disabled}
          className={`inline-flex items-center ${subtlePaddingClass} border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 font-semibold transition-colors disabled:opacity-55 cursor-pointer`}
        >
          {activeAction === "declined" ? (
            <Loader2 className={`${iconClass} animate-spin`} />
          ) : (
            <X className={iconClass} />
          )}
          Decline
        </button>
      </div>
    );
  }

  // Host + accepted: Mark Completed.
  if (isBookingHost && booking.status === "accepted") {
    return (
      <button
        type="button"
        onClick={wrapClick(onComplete)}
        disabled={disabled}
        className={`inline-flex items-center ${subtlePaddingClass} border border-[var(--accent-2)]/45 bg-[var(--accent-2)]/12 text-[var(--accent-2)] hover:bg-[var(--accent-2)]/22 font-semibold transition-colors disabled:opacity-55 cursor-pointer`}
      >
        {activeAction === "completed" ? (
          <Loader2 className={`${iconClass} animate-spin`} />
        ) : (
          <BadgeCheck className={iconClass} />
        )}
        Mark Completed
      </button>
    );
  }

  // Driver + pending: ONLY Cancel Request. Never Accept or Decline.
  if (isBookingDriver && booking.status === "pending") {
    return (
      <button
        type="button"
        onClick={wrapClick(onCancel)}
        disabled={disabled}
        className={`inline-flex items-center ${subtlePaddingClass} border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 font-semibold transition-colors disabled:opacity-55 cursor-pointer`}
      >
        {activeAction === "cancelled" ? (
          <Loader2 className={`${iconClass} animate-spin`} />
        ) : (
          <Ban className={iconClass} />
        )}
        Cancel Request
      </button>
    );
  }

  return null;
}
