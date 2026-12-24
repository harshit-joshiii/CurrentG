"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Bell,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Loader2,
  RefreshCw,
  X,
} from "lucide-react";
import { BookingActionButtons } from "@/components/BookingActionButtons";
import { useNotifications } from "@/components/NotificationsProvider";
import { getNotificationVisual } from "@/components/NotificationVisual";
import {
  formatRelativeTime,
  type BookingStatus,
  type NormalizedBooking,
  type NotificationRecord,
} from "@/lib/types/booking";

interface ActivityFeedProps {
  currentUserId: string;
  isHost: boolean;
  onNavigateToTab: (tab: "requests" | "bookings") => void;
  onBookingActionComplete?: () => void;
}

export function ActivityFeed({
  currentUserId,
  isHost,
  onNavigateToTab,
  onBookingActionComplete,
}: ActivityFeedProps) {
  const {
    notifications,
    unreadCount,
    loading,
    error,
    bookingsById,
    bookingsError,
    markAsRead,
    markAllAsRead,
    refresh,
    respondToBooking,
    cancelBooking,
  } = useNotifications();

  const [markingAll, setMarkingAll] = useState(false);
  const [acting, setActing] = useState<{
    notificationId: string;
    action: BookingStatus;
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "warning" | "error";
    message: string;
  } | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  // Auto-clear only success feedback; keep errors & warnings visible until dismissed
  useEffect(() => {
    if (!feedback || feedback.tone !== "success") return;
    const timer = window.setTimeout(() => setFeedback(null), 4500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const { newItems, earlierItems } = useMemo(() => {
    const fresh: NotificationRecord[] = [];
    const older: NotificationRecord[] = [];
    for (const item of notifications) {
      if (!item.is_read) {
        fresh.push(item);
      } else {
        older.push(item);
      }
    }
    return { newItems: fresh, earlierItems: older };
  }, [notifications]);

  async function handleMarkAllRead() {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      await markAllAsRead();
    } finally {
      setMarkingAll(false);
    }
  }

  function getTargetTab(item: NotificationRecord): "requests" | "bookings" {
    const booking = item.booking_id ? bookingsById[item.booking_id] : undefined;
    if (booking) {
      const isBookingHost = booking.host_id === currentUserId;
      const isBookingDriver =
        booking.driver_id === currentUserId && !isBookingHost;
      if (isBookingHost) return "requests";
      if (isBookingDriver) return "bookings";
    }
    return isHost ? "requests" : "bookings";
  }

  function handleSelectNotification(item: NotificationRecord) {
    if (!item.is_read) {
      void markAsRead(item.id);
    }
    onNavigateToTab(getTargetTab(item));
  }

  async function handleInlineHostAction(
    item: NotificationRecord,
    action: "accepted" | "declined" | "completed"
  ) {
    if (!item.booking_id || acting) return;
    setFeedback(null);
    setActing({ notificationId: item.id, action });
    try {
      const result = await respondToBooking(item.booking_id, action, item.id);
      if (result.error) {
        setFeedback({ tone: "error", message: result.error });
        return;
      }
      const actionLabel =
        action === "completed" ? "marked completed" : action;
      setFeedback({
        tone: result.notificationWarning ? "warning" : "success",
        message: result.notificationWarning
          ? `Booking ${actionLabel}. (${result.notificationWarning})`
          : `Booking ${actionLabel} — the driver has been notified.`,
      });
      onBookingActionComplete?.();
    } finally {
      setActing(null);
    }
  }

  async function handleInlineCancel(item: NotificationRecord) {
    if (!item.booking_id || acting) return;
    setFeedback(null);
    setActing({ notificationId: item.id, action: "cancelled" });
    try {
      const result = await cancelBooking(item.booking_id, item.id);
      if (result.error) {
        setFeedback({ tone: "error", message: result.error });
        return;
      }
      setFeedback({
        tone: result.notificationWarning ? "warning" : "success",
        message: result.notificationWarning
          ? `Booking request cancelled. (${result.notificationWarning})`
          : "Request cancelled — the host has been notified.",
      });
      onBookingActionComplete?.();
    } finally {
      setActing(null);
    }
  }

  const queryErrorMessage = error || bookingsError;

  return (
    <section className="surface-card rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-[var(--border)] bg-[var(--surface)]/80">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl accent-chip flex items-center justify-center">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-[var(--fg)]">
                Activity
              </h2>
              {unreadCount > 0 && (
                <span className="inline-flex items-center rounded-full bg-[var(--accent-2)]/15 border border-[var(--accent-2)]/35 px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-2)]">
                  {unreadCount} new
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--fg-muted)]">
              Live updates for your{" "}
              {isHost ? "incoming charge requests" : "charging bookings"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            aria-label="Refresh activity"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)]/70 px-3 py-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent)]/50 transition-colors cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void handleMarkAllRead()}
              disabled={markingAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-2)]/40 bg-[var(--accent-2)]/10 px-3 py-1.5 text-xs font-semibold text-[var(--accent-2)] hover:bg-[var(--accent-2)]/18 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {markingAll ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCheck className="w-3.5 h-3.5" />
              )}
              Mark all read
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.tone === "success" ? "status" : "alert"}
          className={`mx-5 sm:mx-6 mt-4 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
            feedback.tone === "error"
              ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
              : feedback.tone === "warning"
              ? "border-amber-400/40 bg-amber-400/10 text-amber-100"
              : "border-[var(--volt)]/40 bg-[var(--volt)]/10 text-[var(--fg)]"
          }`}
        >
          {feedback.tone === "error" ? (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          ) : feedback.tone === "warning" ? (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--volt)]" />
          )}
          <p className="flex-1">{feedback.message}</p>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss alert"
            className="p-0.5 rounded text-current/70 hover:text-current cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {queryErrorMessage && (
        <div
          role="alert"
          className="mx-5 sm:mx-6 mt-4 flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
          <p>{queryErrorMessage}</p>
        </div>
      )}

      {/* Body */}
      {loading && notifications.length === 0 ? (
        <div className="p-6 space-y-3 animate-pulse">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="flex items-center gap-3.5 rounded-xl bg-[var(--surface-subtle)]/40 p-3.5"
            >
              <div className="w-10 h-10 rounded-full bg-[var(--surface-subtle)] shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-40 rounded bg-[var(--surface-subtle)]" />
                <div className="h-3 w-64 max-w-full rounded bg-[var(--surface-subtle)]" />
              </div>
            </div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="px-6 py-14 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center text-[var(--fg-muted)]">
            <Bell className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-[var(--fg)]">
            You&apos;re all caught up
          </p>
          <p className="text-xs text-[var(--fg-muted)] max-w-sm mx-auto leading-relaxed">
            When{" "}
            {isHost
              ? "EV drivers send or cancel charge requests for your chargers"
              : "a host accepts, declines, or completes one of your charging requests"}
            , notifications will appear here instantly.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border)]/70">
          {newItems.length > 0 && (
            <div className="py-2">
              <div className="px-5 sm:px-6 pt-2 pb-1.5 flex items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-2)]">
                  New
                </span>
                <span className="h-px flex-1 bg-[var(--accent-2)]/15" />
              </div>
              <ul className="divide-y divide-[var(--border)]/40">
                {newItems.map((item) => (
                  <ActivityRow
                    key={item.id}
                    item={item}
                    currentUserId={currentUserId}
                    booking={
                      item.booking_id ? bookingsById[item.booking_id] : undefined
                    }
                    nowMs={nowMs}
                    targetTab={getTargetTab(item)}
                    actingAction={
                      acting?.notificationId === item.id ? acting.action : null
                    }
                    disableActions={Boolean(acting)}
                    onClick={() => handleSelectNotification(item)}
                    onAccept={() => void handleInlineHostAction(item, "accepted")}
                    onDecline={() =>
                      void handleInlineHostAction(item, "declined")
                    }
                    onComplete={() =>
                      void handleInlineHostAction(item, "completed")
                    }
                    onCancel={() => void handleInlineCancel(item)}
                  />
                ))}
              </ul>
            </div>
          )}

          {earlierItems.length > 0 && (
            <div className="py-2">
              <div className="px-5 sm:px-6 pt-2 pb-1.5 flex items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                  Earlier
                </span>
                <span className="h-px flex-1 bg-[var(--border)]/60" />
              </div>
              <ul className="divide-y divide-[var(--border)]/40">
                {earlierItems.map((item) => (
                  <ActivityRow
                    key={item.id}
                    item={item}
                    currentUserId={currentUserId}
                    booking={
                      item.booking_id ? bookingsById[item.booking_id] : undefined
                    }
                    nowMs={nowMs}
                    targetTab={getTargetTab(item)}
                    actingAction={
                      acting?.notificationId === item.id ? acting.action : null
                    }
                    disableActions={Boolean(acting)}
                    onClick={() => handleSelectNotification(item)}
                    onAccept={() => void handleInlineHostAction(item, "accepted")}
                    onDecline={() =>
                      void handleInlineHostAction(item, "declined")
                    }
                    onComplete={() =>
                      void handleInlineHostAction(item, "completed")
                    }
                    onCancel={() => void handleInlineCancel(item)}
                  />
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function ActivityRow({
  item,
  currentUserId,
  booking,
  nowMs,
  targetTab,
  actingAction,
  disableActions,
  onClick,
  onAccept,
  onDecline,
  onComplete,
  onCancel,
}: {
  item: NotificationRecord;
  currentUserId: string;
  booking: NormalizedBooking | undefined;
  nowMs: number;
  targetTab: "requests" | "bookings";
  actingAction: BookingStatus | null;
  disableActions: boolean;
  onClick: () => void;
  onAccept: () => void;
  onDecline: () => void;
  onComplete: () => void;
  onCancel: () => void;
}) {
  const { Icon, containerClassName } = getNotificationVisual(item.title);
  const relativeTime = formatRelativeTime(item.created_at, nowMs);

  return (
    <li>
      <div
        role="button"
        tabIndex={0}
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick();
          }
        }}
        className={`w-full text-left px-5 sm:px-6 py-4 flex items-start gap-3.5 transition-colors group cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--accent-2)] ${
          item.is_read
            ? "hover:bg-[var(--surface-subtle)]/50"
            : "bg-[var(--accent-2)]/[0.06] hover:bg-[var(--accent-2)]/[0.11]"
        }`}
      >
        <span
          className={`mt-0.5 w-10 h-10 rounded-full border flex items-center justify-center shrink-0 ${containerClassName}`}
        >
          <Icon className="w-4 h-4" />
        </span>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p
              className={`text-sm ${
                item.is_read
                  ? "font-medium text-[var(--fg)]/90"
                  : "font-semibold text-[var(--fg)]"
              }`}
            >
              {item.title}
            </p>
            <span className="font-mono text-[11px] text-[var(--fg-muted)]">
              {relativeTime}
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
            {item.message}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            {booking && (
              <BookingActionButtons
                booking={booking}
                currentUserId={currentUserId}
                activeAction={actingAction}
                disabled={disableActions}
                size="sm"
                stopPropagation
                onAccept={onAccept}
                onDecline={onDecline}
                onComplete={onComplete}
                onCancel={onCancel}
              />
            )}

            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-2)]/85 group-hover:text-[var(--accent-2)]">
              {targetTab === "requests"
                ? "View in Requests"
                : "View in My Bookings"}
              <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>

        <div className="w-3 shrink-0 flex items-center justify-center pt-2">
          {!item.is_read && (
            <span
              aria-label="Unread"
              className="w-2.5 h-2.5 rounded-full bg-[var(--accent-2)] shadow-[0_0_10px_rgba(34,211,238,0.9)]"
            />
          )}
        </div>
      </div>
    </li>
  );
}
