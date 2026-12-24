"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  Bell,
  CheckCheck,
  ChevronRight,
  Loader2,
  X,
} from "lucide-react";
import { useAuthRole } from "@/lib/useAuthRole";
import { BookingActionButtons } from "@/components/BookingActionButtons";
import { useNotifications } from "@/components/NotificationsProvider";
import { getNotificationVisual } from "@/components/NotificationVisual";
import {
  formatRelativeTime,
  type BookingStatus,
  type NormalizedBooking,
  type NotificationRecord,
} from "@/lib/types/booking";

export function NotificationBell() {
  const router = useRouter();
  const { isHost, userId: authUserId } = useAuthRole();
  const {
    userId: providerUserId,
    notifications,
    unreadCount,
    loading,
    error,
    bookingsById,
    bookingsError,
    markAsRead,
    markAllAsRead,
    respondToBooking,
    cancelBooking,
  } = useNotifications();

  const currentUserId = providerUserId ?? authUserId;

  const [open, setOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [acting, setActing] = useState<{
    notificationId: string;
    action: BookingStatus;
  } | null>(null);
  const [actionAlert, setActionAlert] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const containerRef = useRef<HTMLDivElement>(null);

  // Refresh relative timestamps while popover is open
  useEffect(() => {
    if (!open) return;
    const interval = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(interval);
  }, [open]);

  // Close on outside click & Escape
  useEffect(() => {
    if (!open) return;

    function handlePointerDown(e: MouseEvent | TouchEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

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

  function getTargetHref(item: NotificationRecord): string {
    const booking = item.booking_id ? bookingsById[item.booking_id] : undefined;
    if (booking && currentUserId) {
      const isBookingHost = booking.host_id === currentUserId;
      const isBookingDriver =
        booking.driver_id === currentUserId && !isBookingHost;
      if (isBookingHost) return "/dashboard?tab=requests";
      if (isBookingDriver) return "/dashboard?tab=bookings";
    }
    return isHost ? "/dashboard?tab=requests" : "/dashboard?tab=bookings";
  }

  function handleItemClick(item: NotificationRecord) {
    if (!item.is_read) {
      void markAsRead(item.id);
    }
    setOpen(false);
    router.push(getTargetHref(item));
  }

  async function handleInlineHostAction(
    item: NotificationRecord,
    action: "accepted" | "declined" | "completed"
  ) {
    if (!item.booking_id || acting) return;
    setActionAlert(null);
    setActing({ notificationId: item.id, action });
    try {
      const result = await respondToBooking(item.booking_id, action, item.id);
      if (result.error) {
        setActionAlert(result.error);
        return;
      }
      if (result.notificationWarning) {
        setActionAlert(result.notificationWarning);
      }
      router.refresh();
    } finally {
      setActing(null);
    }
  }

  async function handleInlineCancel(item: NotificationRecord) {
    if (!item.booking_id || acting) return;
    setActionAlert(null);
    setActing({ notificationId: item.id, action: "cancelled" });
    try {
      const result = await cancelBooking(item.booking_id, item.id);
      if (result.error) {
        setActionAlert(result.error);
        return;
      }
      if (result.notificationWarning) {
        setActionAlert(result.notificationWarning);
      }
      router.refresh();
    } finally {
      setActing(null);
    }
  }

  const badgeText = unreadCount > 99 ? "99+" : String(unreadCount);
  const visibleAlert = actionAlert || bookingsError || error;

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          if (!open) {
            setNowMs(Date.now());
            setActionAlert(null);
          }
          setOpen((prev) => !prev);
        }}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`relative inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors cursor-pointer ${
          open
            ? "border-[var(--accent-2)]/60 bg-[var(--surface-subtle)] text-[var(--accent-2)] shadow-[0_0_16px_-4px_rgba(34,211,238,0.45)]"
            : "border-[var(--border)] bg-[var(--bg)]/60 text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent)]/60 hover:bg-[var(--surface-subtle)]"
        }`}
      >
        <Bell className="w-[18px] h-[18px]" />
        <AnimatePresence>
          {unreadCount > 0 && (
            <motion.span
              key="unread-badge"
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ type: "spring", stiffness: 460, damping: 24 }}
              className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-br from-[var(--accent-2)] to-[var(--accent)] text-[#060A14] font-mono text-[10px] font-bold leading-none flex items-center justify-center ring-2 ring-[var(--surface)] shadow-[0_0_12px_rgba(34,211,238,0.75)]"
            >
              {badgeText}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {open && (
          <>
            {/* Mobile dark glass backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setOpen(false)}
              className="sm:hidden fixed inset-0 z-40 bg-[#060A14]/65 backdrop-blur-[2px]"
            />

            {/* Popover (desktop) / Sheet (mobile) */}
            <motion.div
              role="dialog"
              aria-label="Activity notifications"
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              data-lenis-prevent
              className="fixed inset-x-3 top-[4.5rem] z-50 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2.5 sm:w-[400px] max-h-[calc(100dvh-5.5rem)] sm:max-h-[540px] flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xl shadow-[0_24px_60px_-14px_rgba(0,0,0,0.9),0_0_0_1px_rgba(34,211,238,0.12),0_0_32px_-12px_rgba(59,130,246,0.3)] overflow-hidden"
            >
              {/* Popover Header */}
              <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-[var(--border)] bg-[var(--surface)]/90">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-base font-bold text-[var(--fg)]">
                    Activity
                  </h2>
                  {unreadCount > 0 && (
                    <span className="inline-flex items-center rounded-full bg-[var(--accent-2)]/15 border border-[var(--accent-2)]/35 px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-2)]">
                      {unreadCount} new
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void handleMarkAllRead()}
                      disabled={markingAll}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[var(--accent-2)] hover:bg-[var(--accent-2)]/10 transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {markingAll ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCheck className="w-3.5 h-3.5" />
                      )}
                      Mark all read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close notifications"
                    className="sm:hidden p-1.5 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {visibleAlert && (
                <div
                  role="alert"
                  className="mx-3 mt-2.5 flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] text-red-200"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-400" />
                  <p className="flex-1">{visibleAlert}</p>
                  {actionAlert && (
                    <button
                      type="button"
                      onClick={() => setActionAlert(null)}
                      aria-label="Dismiss alert"
                      className="p-0.5 rounded text-red-200/70 hover:text-red-100 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}

              {/* Scrollable Feed */}
              <div className="flex-1 overflow-y-auto divide-y divide-[var(--border)]/60">
                {loading && notifications.length === 0 ? (
                  <div className="p-6 flex items-center justify-center gap-2 text-xs text-[var(--fg-muted)]">
                    <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-2)]" />
                    Loading activity…
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="px-5 py-10 text-center space-y-2.5">
                    <div className="w-11 h-11 mx-auto rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center text-[var(--fg-muted)]">
                      <Bell className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-semibold text-[var(--fg)]">
                      No activity yet
                    </p>
                    <p className="text-xs text-[var(--fg-muted)] leading-relaxed max-w-[240px] mx-auto">
                      Booking requests, approvals, and status updates will show
                      up here in real time.
                    </p>
                  </div>
                ) : (
                  <>
                    {newItems.length > 0 && (
                      <section aria-label="New notifications">
                        <div className="px-4 pt-3 pb-1.5">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-2)]">
                            New
                          </span>
                        </div>
                        <ul className="pb-1">
                          {newItems.map((item) => (
                            <NotificationPopoverRow
                              key={item.id}
                              item={item}
                              currentUserId={currentUserId}
                              booking={
                                item.booking_id
                                  ? bookingsById[item.booking_id]
                                  : undefined
                              }
                              nowMs={nowMs}
                              actingAction={
                                acting?.notificationId === item.id
                                  ? acting.action
                                  : null
                              }
                              disableActions={Boolean(acting)}
                              onClick={() => handleItemClick(item)}
                              onAccept={() =>
                                void handleInlineHostAction(item, "accepted")
                              }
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
                      </section>
                    )}

                    {earlierItems.length > 0 && (
                      <section aria-label="Earlier notifications">
                        <div className="px-4 pt-3 pb-1.5">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                            Earlier
                          </span>
                        </div>
                        <ul className="pb-1">
                          {earlierItems.map((item) => (
                            <NotificationPopoverRow
                              key={item.id}
                              item={item}
                              currentUserId={currentUserId}
                              booking={
                                item.booking_id
                                  ? bookingsById[item.booking_id]
                                  : undefined
                              }
                              nowMs={nowMs}
                              actingAction={
                                acting?.notificationId === item.id
                                  ? acting.action
                                  : null
                              }
                              disableActions={Boolean(acting)}
                              onClick={() => handleItemClick(item)}
                              onAccept={() =>
                                void handleInlineHostAction(item, "accepted")
                              }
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
                      </section>
                    )}
                  </>
                )}
              </div>

              {/* Popover Footer */}
              <div className="border-t border-[var(--border)] bg-[var(--bg)]/50 px-4 py-2.5">
                <Link
                  href="/dashboard?tab=activity"
                  onClick={() => setOpen(false)}
                  className="w-full inline-flex items-center justify-center gap-1 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--accent-2)] transition-colors py-1"
                >
                  Open full Activity feed
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function NotificationPopoverRow({
  item,
  currentUserId,
  booking,
  nowMs,
  actingAction,
  disableActions,
  onClick,
  onAccept,
  onDecline,
  onComplete,
  onCancel,
}: {
  item: NotificationRecord;
  currentUserId: string | null;
  booking: NormalizedBooking | undefined;
  nowMs: number;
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
        className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--accent-2)] ${
          item.is_read
            ? "hover:bg-[var(--surface-subtle)]/60"
            : "bg-[var(--accent-2)]/[0.06] hover:bg-[var(--accent-2)]/[0.11]"
        }`}
      >
        <span
          className={`mt-0.5 w-9 h-9 rounded-full border flex items-center justify-center shrink-0 ${containerClassName}`}
        >
          <Icon className="w-4 h-4" />
        </span>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p
              className={`text-xs leading-snug ${
                item.is_read
                  ? "font-medium text-[var(--fg)]/90"
                  : "font-semibold text-[var(--fg)]"
              }`}
            >
              {item.title}
            </p>
            <span className="shrink-0 font-mono text-[10px] text-[var(--fg-muted)] mt-0.5">
              {relativeTime}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--fg-muted)] leading-relaxed line-clamp-2 whitespace-normal">
            {item.message}
          </p>

          {booking && (
            <div className="mt-2.5">
              <BookingActionButtons
                booking={booking}
                currentUserId={currentUserId}
                activeAction={actingAction}
                disabled={disableActions}
                size="xs"
                stopPropagation
                onAccept={onAccept}
                onDecline={onDecline}
                onComplete={onComplete}
                onCancel={onCancel}
              />
            </div>
          )}
        </div>

        <div className="w-2.5 shrink-0 flex items-center justify-center pt-2">
          {!item.is_read && (
            <span
              aria-label="Unread"
              className="w-2 h-2 rounded-full bg-[var(--accent-2)] shadow-[0_0_8px_rgba(34,211,238,0.9)]"
            />
          )}
        </div>
      </div>
    </li>
  );
}
