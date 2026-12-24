import type { SupabaseClient } from "@supabase/supabase-js";
import {
  formatBookingDateTime,
  formatBookingDuration,
  type BookingRow,
  type NormalizedBooking,
} from "@/lib/types/booking";

export type HostBookingAction = "accepted" | "declined" | "completed";

export interface BookingActionTarget {
  id: string;
  driver_id: string;
  host_id: string;
  charger_title: string;
  start_time: string;
  duration_hours: number;
}

export interface BookingActionResult {
  updatedBooking: BookingRow | null;
  error: string | null;
  notificationWarning: string | null;
}

export async function updateHostBookingStatus({
  supabase,
  booking,
  nextStatus,
  hostDisplayName,
  markNotificationReadId,
}: {
  supabase: SupabaseClient;
  booking: BookingActionTarget;
  nextStatus: HostBookingAction;
  hostDisplayName?: string;
  markNotificationReadId?: string | null;
}): Promise<BookingActionResult> {
  // 1. Update booking row and require the updated row back via .select().single()
  const { data: updatedBooking, error: updateError } = await supabase
    .from("bookings")
    .update({ status: nextStatus })
    .eq("id", booking.id)
    .select()
    .single();

  if (updateError) {
    return {
      updatedBooking: null,
      error: updateError.message || "Could not update booking status.",
      notificationWarning: null,
    };
  }

  if (!updatedBooking) {
    return {
      updatedBooking: null,
      error: "Booking update did not return a row. Please refresh and try again.",
      notificationWarning: null,
    };
  }

  // 2. Dispatch notification to the driver
  const actor = hostDisplayName?.trim() || "Your host";
  const formattedSlot = formatBookingDateTime(booking.start_time);
  const durationLabel = formatBookingDuration(booking.duration_hours);

  let title = "Booking Updated";
  let message = `Your booking at ${booking.charger_title} (${formattedSlot}) was updated.`;

  if (nextStatus === "accepted") {
    title = "Booking Accepted";
    message = `${actor} accepted your ${durationLabel} session at ${booking.charger_title} on ${formattedSlot}. Ready to charge!`;
  } else if (nextStatus === "declined") {
    title = "Booking Declined";
    message = `${actor} couldn't accept your ${durationLabel} request at ${booking.charger_title} on ${formattedSlot}.`;
  } else if (nextStatus === "completed") {
    title = "Booking Completed";
    message = `Your ${durationLabel} charging session at ${booking.charger_title} (${formattedSlot}) was marked completed.`;
  }

  const { error: notifyError } = await supabase.from("notifications").insert({
    user_id: booking.driver_id,
    booking_id: booking.id,
    title,
    message,
  });

  // 3. Optionally mark the host's triggering notification as read
  let readWarning: string | null = null;
  if (markNotificationReadId) {
    const { error: readError } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", markNotificationReadId);
    if (readError) {
      readWarning = `Could not mark notification read: ${readError.message}`;
    }
  }

  const warnings: string[] = [];
  if (notifyError) {
    warnings.push(`Driver alert could not be dispatched: ${notifyError.message}`);
  }
  if (readWarning) {
    warnings.push(readWarning);
  }

  return {
    updatedBooking: updatedBooking as BookingRow,
    error: null,
    notificationWarning: warnings.length > 0 ? warnings.join(" ") : null,
  };
}

export async function cancelDriverBooking({
  supabase,
  booking,
  driverDisplayName,
  markNotificationReadId,
}: {
  supabase: SupabaseClient;
  booking: Pick<
    NormalizedBooking,
    "id" | "host_id" | "charger_title" | "start_time"
  >;
  driverDisplayName?: string;
  markNotificationReadId?: string | null;
}): Promise<BookingActionResult> {
  const { data: updatedBooking, error: updateError } = await supabase
    .from("bookings")
    .update({ status: "cancelled" })
    .eq("id", booking.id)
    .select()
    .single();

  if (updateError) {
    return {
      updatedBooking: null,
      error: updateError.message || "Could not cancel booking request.",
      notificationWarning: null,
    };
  }

  if (!updatedBooking) {
    return {
      updatedBooking: null,
      error: "Booking cancellation did not return a row. Please refresh and try again.",
      notificationWarning: null,
    };
  }

  const actor = driverDisplayName?.trim() || "EV Driver";
  const formattedSlot = formatBookingDateTime(booking.start_time);

  const { error: notifyError } = await supabase.from("notifications").insert({
    user_id: booking.host_id,
    booking_id: booking.id,
    title: "Booking Cancelled",
    message: `${actor} cancelled their request for ${booking.charger_title} on ${formattedSlot}.`,
  });

  let readWarning: string | null = null;
  if (markNotificationReadId) {
    const { error: readError } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", markNotificationReadId);
    if (readError) {
      readWarning = `Could not mark notification read: ${readError.message}`;
    }
  }

  const warnings: string[] = [];
  if (notifyError) {
    warnings.push(`Host alert could not be dispatched: ${notifyError.message}`);
  }
  if (readWarning) {
    warnings.push(readWarning);
  }

  return {
    updatedBooking: updatedBooking as BookingRow,
    error: null,
    notificationWarning: warnings.length > 0 ? warnings.join(" ") : null,
  };
}
