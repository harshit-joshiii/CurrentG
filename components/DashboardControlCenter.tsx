"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type FormEvent,
} from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  Clock,
  Inbox,
  KeyRound,
  Loader2,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  PlugZap,
  RefreshCw,
  ShieldCheck,
  StickyNote,
  User,
  X,
  Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  cancelDriverBooking,
  updateHostBookingStatus,
} from "@/lib/bookingActions";
import { BookingActionButtons } from "@/components/BookingActionButtons";
import {
  HostChargersPanel,
  type HostCharger,
} from "@/components/HostChargersPanel";
import { ActivityFeed } from "@/components/ActivityFeed";
import { useNotifications } from "@/components/NotificationsProvider";
import {
  fetchUserBookingsWithProfiles,
  formatBookingDateTime,
  formatBookingDuration,
  formatPriceINR,
  getBookingStatusMeta,
  type BookingStatus,
  type NormalizedBooking,
  type NotificationRecord,
} from "@/lib/types/booking";
import {
  isSafeImageUrl,
  type ChargerAccessDetails,
} from "@/lib/types/charger";

type DashboardTab = "requests" | "bookings" | "chargers" | "activity";
type DriverFilter = "all" | "pending" | "approved" | "past";

interface DashboardControlCenterProps {
  userId: string;
  userDisplayName: string;
  isHost: boolean;
  initialHostBookings: NormalizedBooking[];
  initialDriverBookings: NormalizedBooking[];
  initialBookingsError: string | null;
  initialChargers: HostCharger[];
  initialChargersError: string | null;
  initialNotifications: NotificationRecord[];
  initialNotificationsError: string | null;
}

interface TabConfig {
  id: DashboardTab;
  label: string;
  Icon: ComponentType<{ className?: string }>;
  badge?: number;
  badgeTone?: "amber" | "cyan";
}

function resolveTab(
  rawTab: string | null,
  options: {
    isHost: boolean;
    showRequestsTab: boolean;
    showBookingsTab: boolean;
  }
): DashboardTab {
  const value = (rawTab ?? "").trim().toLowerCase();

  if (value === "requests" && options.showRequestsTab) return "requests";
  if (value === "bookings" && options.showBookingsTab) return "bookings";
  if ((value === "chargers" || value === "my-chargers") && options.isHost) {
    return "chargers";
  }
  if (value === "activity" || value === "notifications") return "activity";

  if (options.isHost && options.showRequestsTab) return "requests";
  if (options.showBookingsTab) return "bookings";
  if (options.showRequestsTab) return "requests";
  return "activity";
}

export function DashboardControlCenter({
  userId,
  userDisplayName,
  isHost,
  initialHostBookings,
  initialDriverBookings,
  initialBookingsError,
  initialChargers,
  initialChargersError,
  initialNotifications,
  initialNotificationsError,
}: DashboardControlCenterProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const {
    unreadCount,
    seedInitialNotifications,
    seedInitialBookings,
    syncBookingStatus,
    subscribeBookingUpdates,
    refreshBookingStatuses,
  } = useNotifications();

  const [hostBookings, setHostBookings] =
    useState<NormalizedBooking[]>(initialHostBookings);
  const [driverBookings, setDriverBookings] = useState<NormalizedBooking[]>(
    initialDriverBookings
  );
  const [hostChargers, setHostChargers] =
    useState<HostCharger[]>(initialChargers);
  const [bookingsError, setBookingsError] = useState<string | null>(
    initialBookingsError
  );
  const [refreshingBookings, setRefreshingBookings] = useState(false);
  const [actingState, setActingState] = useState<{
    bookingId: string;
    action: BookingStatus;
  } | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    tone: "success" | "warning" | "error";
    message: string;
  } | null>(null);

  const showRequestsTab = isHost || hostBookings.length > 0;
  const showBookingsTab = !isHost || driverBookings.length > 0;

  const urlTabParam = searchParams.get("tab");
  const activeTab = useMemo(
    () =>
      resolveTab(urlTabParam, {
        isHost,
        showRequestsTab,
        showBookingsTab,
      }),
    [urlTabParam, isHost, showRequestsTab, showBookingsTab]
  );

  // Seed NotificationsProvider with SSR-fetched notifications & bookings on initial mount
  useEffect(() => {
    seedInitialNotifications(userId, initialNotifications);
  }, [userId, initialNotifications, seedInitialNotifications]);

  useEffect(() => {
    seedInitialBookings(userId, initialHostBookings, initialDriverBookings);
  }, [
    userId,
    initialHostBookings,
    initialDriverBookings,
    seedInitialBookings,
  ]);

  // Keep Dashboard lists synced immediately when an action fires from NotificationBell or ActivityFeed
  useEffect(() => {
    return subscribeBookingUpdates((bookingId, nextStatus) => {
      setHostBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId ? { ...item, status: nextStatus } : item
        )
      );
      setDriverBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId ? { ...item, status: nextStatus } : item
        )
      );
    });
  }, [subscribeBookingUpdates]);

  // Auto-clear only success feedback; keep errors & warnings visible until dismissed
  useEffect(() => {
    if (!actionFeedback || actionFeedback.tone !== "success") return;
    const timer = window.setTimeout(() => setActionFeedback(null), 5000);
    return () => window.clearTimeout(timer);
  }, [actionFeedback]);

  const handleTabChange = useCallback(
    (nextTab: DashboardTab) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("tab", nextTab);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const fetchBookings = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshingBookings(true);
      try {
        const supabase = createClient();
        const result = await fetchUserBookingsWithProfiles(supabase, userId);

        setHostBookings(result.hostBookings);
        setDriverBookings(result.driverBookings);
        setBookingsError(result.error);
      } catch (err) {
        setBookingsError(
          err instanceof Error
            ? err.message
            : "Could not refresh bookings right now."
        );
      } finally {
        if (!silent) setRefreshingBookings(false);
      }
    },
    [userId]
  );

  // Subscribe to Realtime postgres_changes on public.bookings for both Host & Driver updates
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`dashboard-bookings:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bookings",
        },
        () => {
          void fetchBookings(true);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [fetchBookings, userId]);

  // Split host bookings into Pending Action & History
  const pendingHostBookings = useMemo(
    () => hostBookings.filter((b) => b.status === "pending"),
    [hostBookings]
  );

  const historyHostBookings = useMemo(() => {
    const rest = hostBookings.filter((b) => b.status !== "pending");
    return [...rest].sort((a, b) => {
      const aPriority = a.status === "accepted" ? 0 : 1;
      const bPriority = b.status === "accepted" ? 0 : 1;
      if (aPriority !== bPriority) return aPriority - bPriority;
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });
  }, [hostBookings]);

  const driverPendingCount = useMemo(
    () => driverBookings.filter((b) => b.status === "pending").length,
    [driverBookings]
  );

  const tabs: TabConfig[] = useMemo(() => {
    const list: TabConfig[] = [];

    if (showRequestsTab) {
      list.push({
        id: "requests",
        label: "Requests",
        Icon: Inbox,
        badge: pendingHostBookings.length,
        badgeTone: "amber",
      });
    }

    if (showBookingsTab) {
      list.push({
        id: "bookings",
        label: "My Bookings",
        Icon: CalendarClock,
        badge: driverPendingCount,
        badgeTone: "amber",
      });
    }

    if (isHost) {
      list.push({
        id: "chargers",
        label: "My Chargers",
        Icon: PlugZap,
      });
    }

    list.push({
      id: "activity",
      label: "Activity",
      Icon: Bell,
      badge: unreadCount,
      badgeTone: "cyan",
    });

    return list;
  }, [
    driverPendingCount,
    isHost,
    pendingHostBookings.length,
    showBookingsTab,
    showRequestsTab,
    unreadCount,
  ]);

  async function handleHostStatusChange(
    booking: NormalizedBooking,
    nextStatus: "accepted" | "declined" | "completed"
  ) {
    if (actingState) return;
    const isBookingHost = booking.host_id === userId;
    if (!isBookingHost) {
      setActionFeedback({
        tone: "error",
        message: "Only the charger host can perform this action.",
      });
      return;
    }

    setActionFeedback(null);
    setActingState({ bookingId: booking.id, action: nextStatus });

    try {
      const supabase = createClient();
      const result = await updateHostBookingStatus({
        supabase,
        booking,
        nextStatus,
        hostDisplayName: userDisplayName,
      });

      if (result.error) {
        setActionFeedback({
          tone: "error",
          message: result.error,
        });
        return;
      }

      // Immediately update local React state (moves card from Pending to Approved/History)
      setHostBookings((prev) =>
        prev.map((item) =>
          item.id === booking.id ? { ...item, status: nextStatus } : item
        )
      );
      setDriverBookings((prev) =>
        prev.map((item) =>
          item.id === booking.id ? { ...item, status: nextStatus } : item
        )
      );
      syncBookingStatus(booking.id, nextStatus);

      void refreshBookingStatuses();
      router.refresh();

      const statusLabel =
        nextStatus === "accepted"
          ? "accepted"
          : nextStatus === "declined"
          ? "declined"
          : "marked completed";

      setActionFeedback({
        tone: result.notificationWarning ? "warning" : "success",
        message: result.notificationWarning
          ? `Booking ${statusLabel}. (${result.notificationWarning})`
          : `Booking ${statusLabel} — ${booking.driver_name} has been notified.`,
      });
    } catch (err) {
      setActionFeedback({
        tone: "error",
        message:
          err instanceof Error
            ? err.message
            : "Something went wrong while updating the booking.",
      });
    } finally {
      setActingState(null);
    }
  }

  const handleHostPinVerified = useCallback(
    (bookingId: string, verifiedAt: string) => {
      setHostBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId
            ? { ...item, pin_verified_at: verifiedAt }
            : item
        )
      );
      setDriverBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId
            ? { ...item, pin_verified_at: verifiedAt }
            : item
        )
      );
      void refreshBookingStatuses();
      router.refresh();
    },
    [refreshBookingStatuses, router]
  );

  async function handleDriverCancel(booking: NormalizedBooking) {
    if (actingState || booking.status !== "pending") return;
    const isBookingHost = booking.host_id === userId;
    const isBookingDriver = booking.driver_id === userId && !isBookingHost;
    if (!isBookingDriver) {
      setActionFeedback({
        tone: "error",
        message: "Only the booking driver can cancel this request.",
      });
      return;
    }

    setActionFeedback(null);
    setActingState({ bookingId: booking.id, action: "cancelled" });

    try {
      const supabase = createClient();
      const result = await cancelDriverBooking({
        supabase,
        booking,
        driverDisplayName: userDisplayName,
      });

      if (result.error) {
        setActionFeedback({
          tone: "error",
          message: result.error,
        });
        return;
      }

      setDriverBookings((prev) =>
        prev.map((item) =>
          item.id === booking.id ? { ...item, status: "cancelled" } : item
        )
      );
      setHostBookings((prev) =>
        prev.map((item) =>
          item.id === booking.id ? { ...item, status: "cancelled" } : item
        )
      );
      syncBookingStatus(booking.id, "cancelled");

      void refreshBookingStatuses();
      router.refresh();

      setActionFeedback({
        tone: result.notificationWarning ? "warning" : "success",
        message: result.notificationWarning
          ? `Booking request cancelled. (${result.notificationWarning})`
          : `Request cancelled — ${booking.host_name} has been notified.`,
      });
    } catch (err) {
      setActionFeedback({
        tone: "error",
        message:
          err instanceof Error
            ? err.message
            : "Something went wrong while cancelling the request.",
      });
    } finally {
      setActingState(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Tab Bar + Live Sync Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <nav
          aria-label="Dashboard sections"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/80 w-full sm:w-auto"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            const showBadge = typeof tab.badge === "number" && tab.badge > 0;
            const TabIcon = tab.Icon;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                aria-current={active ? "page" : undefined}
                className={`relative flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl px-3.5 sm:px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? "text-[var(--fg)]"
                    : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="dashboard-active-tab"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[var(--surface-subtle)] border border-[var(--accent-2)]/35 shadow-[0_0_20px_-8px_rgba(34,211,238,0.45)]"
                  />
                )}
                <TabIcon
                  className={`relative z-10 w-4 h-4 shrink-0 ${
                    active ? "text-[var(--accent-2)]" : ""
                  }`}
                />
                <span className="relative z-10">{tab.label}</span>
                {showBadge && (
                  <span
                    className={`relative z-10 min-w-[20px] h-5 px-1.5 rounded-full font-mono text-[11px] font-bold leading-none inline-flex items-center justify-center ${
                      tab.badgeTone === "amber"
                        ? "bg-amber-400/20 text-amber-200 border border-amber-400/45 shadow-[0_0_12px_-2px_rgba(251,191,36,0.55)]"
                        : "bg-[var(--accent-2)]/20 text-[var(--accent-2)] border border-[var(--accent-2)]/45 shadow-[0_0_12px_-2px_rgba(34,211,238,0.55)]"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center justify-between sm:justify-end gap-2.5 px-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)]">
            <span
              aria-hidden="true"
              className="w-2 h-2 rounded-full bg-[var(--volt)] shadow-[0_0_8px_var(--volt)] animate-pulse"
            />
            Live sync
          </span>

          {(activeTab === "requests" || activeTab === "bookings") && (
            <button
              type="button"
              onClick={() => void fetchBookings(false)}
              disabled={refreshingBookings}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent)]/50 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  refreshingBookings ? "animate-spin" : ""
                }`}
              />
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* Action Feedback Banner (errors & warnings stay visible until dismissed) */}
      {actionFeedback && (
        <div
          role={actionFeedback.tone === "success" ? "status" : "alert"}
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
            actionFeedback.tone === "error"
              ? "border-rose-500/45 bg-rose-500/12 text-rose-200"
              : actionFeedback.tone === "warning"
              ? "border-amber-400/45 bg-amber-400/12 text-amber-100"
              : "border-[var(--volt)]/40 bg-[var(--volt)]/10 text-[var(--fg)]"
          }`}
        >
          {actionFeedback.tone === "error" ? (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          ) : actionFeedback.tone === "warning" ? (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--volt)]" />
          )}
          <p className="flex-1">{actionFeedback.message}</p>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            aria-label="Dismiss alert"
            className="p-0.5 rounded text-current/70 hover:text-current cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Supabase Query Errors — always shown clearly */}
      {bookingsError &&
        (activeTab === "requests" || activeTab === "bookings") && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-500/45 bg-red-500/12 px-4 py-3 text-sm text-red-200"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <div>
              <p className="font-semibold">Booking query error</p>
              <p className="mt-0.5 text-xs text-red-200/90">{bookingsError}</p>
            </div>
          </div>
        )}

      {initialNotificationsError && activeTab === "activity" && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-500/45 bg-red-500/12 px-4 py-3 text-sm text-red-200"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
          <div>
            <p className="font-semibold">Notifications query error</p>
            <p className="mt-0.5 text-xs text-red-200/90">
              {initialNotificationsError}
            </p>
          </div>
        </div>
      )}

      {/* Tab Content */}
      {activeTab === "activity" ? (
        <ActivityFeed
          currentUserId={userId}
          isHost={isHost}
          onNavigateToTab={(tab) => handleTabChange(tab)}
          onBookingActionComplete={() => {
            void fetchBookings(true);
            router.refresh();
          }}
        />
      ) : activeTab === "chargers" && isHost ? (
        <HostChargersPanel
          userId={userId}
          initialChargers={hostChargers}
          initialLoadError={initialChargersError}
          onChargersChange={setHostChargers}
        />
      ) : activeTab === "requests" && showRequestsTab ? (
        <HostRequestsView
          currentUserId={userId}
          pendingBookings={pendingHostBookings}
          historyBookings={historyHostBookings}
          actingState={actingState}
          isHost={isHost}
          onAccept={(booking) => void handleHostStatusChange(booking, "accepted")}
          onDecline={(booking) => void handleHostStatusChange(booking, "declined")}
          onComplete={(booking) =>
            void handleHostStatusChange(booking, "completed")
          }
          onCancel={(booking) => void handleDriverCancel(booking)}
          onPinVerified={handleHostPinVerified}
          onSwitchToChargers={() => handleTabChange("chargers")}
        />
      ) : (
        <DriverBookingsView
          currentUserId={userId}
          bookings={driverBookings}
          actingState={actingState}
          onAccept={(booking) => void handleHostStatusChange(booking, "accepted")}
          onDecline={(booking) => void handleHostStatusChange(booking, "declined")}
          onComplete={(booking) =>
            void handleHostStatusChange(booking, "completed")
          }
          onCancel={(booking) => void handleDriverCancel(booking)}
        />
      )}
    </div>
  );
}

/* =========================================================
   Host Requests View (Pending Action + History)
   ========================================================= */
function HostRequestsView({
  currentUserId,
  pendingBookings,
  historyBookings,
  actingState,
  isHost,
  onAccept,
  onDecline,
  onComplete,
  onCancel,
  onPinVerified,
  onSwitchToChargers,
}: {
  currentUserId: string;
  pendingBookings: NormalizedBooking[];
  historyBookings: NormalizedBooking[];
  actingState: { bookingId: string; action: BookingStatus } | null;
  isHost: boolean;
  onAccept: (booking: NormalizedBooking) => void;
  onDecline: (booking: NormalizedBooking) => void;
  onComplete: (booking: NormalizedBooking) => void;
  onCancel: (booking: NormalizedBooking) => void;
  onPinVerified: (bookingId: string, verifiedAt: string) => void;
  onSwitchToChargers: () => void;
}) {
  return (
    <div className="space-y-8">
      {/* Pending Action Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-semibold text-[var(--fg)]">
              Pending Action
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-xs font-bold border ${
                pendingBookings.length > 0
                  ? "border-amber-400/45 bg-amber-400/12 text-amber-200"
                  : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)]"
              }`}
            >
              {pendingBookings.length > 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
              )}
              {pendingBookings.length}
            </span>
          </div>
          <p className="text-xs text-[var(--fg-muted)]">
            Accept or decline incoming driver requests
          </p>
        </div>

        {pendingBookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/50 px-6 py-10 text-center space-y-2.5">
            <div className="w-11 h-11 mx-auto rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center text-[var(--fg-muted)]">
              <Inbox className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[var(--fg)]">
              No pending requests right now
            </p>
            <p className="text-xs text-[var(--fg-muted)] max-w-sm mx-auto leading-relaxed">
              New EV driver charge requests will appear here live as soon as
              they&apos;re submitted.
            </p>
            {isHost && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onSwitchToChargers}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent-2)]/50 hover:text-[var(--accent-2)] transition-colors cursor-pointer"
                >
                  Manage My Chargers
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {pendingBookings.map((booking) => (
              <HostBookingCard
                key={booking.id}
                currentUserId={currentUserId}
                booking={booking}
                actingState={actingState}
                onAccept={() => onAccept(booking)}
                onDecline={() => onDecline(booking)}
                onComplete={() => onComplete(booking)}
                onCancel={() => onCancel(booking)}
                onPinVerified={onPinVerified}
              />
            ))}
          </div>
        )}
      </section>

      {/* Approved & History Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-semibold text-[var(--fg)]">
              Approved &amp; History
            </h2>
            <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-0.5 font-mono text-xs font-medium text-[var(--fg-muted)]">
              {historyBookings.length}
            </span>
          </div>
          <p className="text-xs text-[var(--fg-muted)]">
            Accepted, completed, declined &amp; cancelled sessions
          </p>
        </div>

        {historyBookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/40 px-6 py-8 text-center">
            <p className="text-sm font-medium text-[var(--fg-muted)]">
              Approved and past booking sessions will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {historyBookings.map((booking) => (
              <HostBookingCard
                key={booking.id}
                currentUserId={currentUserId}
                booking={booking}
                actingState={actingState}
                onAccept={() => onAccept(booking)}
                onDecline={() => onDecline(booking)}
                onComplete={() => onComplete(booking)}
                onCancel={() => onCancel(booking)}
                onPinVerified={onPinVerified}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function HostBookingCard({
  currentUserId,
  booking,
  actingState,
  onAccept,
  onDecline,
  onComplete,
  onCancel,
  onPinVerified,
}: {
  currentUserId: string;
  booking: NormalizedBooking;
  actingState: { bookingId: string; action: BookingStatus } | null;
  onAccept: () => void;
  onDecline: () => void;
  onComplete: () => void;
  onCancel: () => void;
  onPinVerified: (bookingId: string, verifiedAt: string) => void;
}) {
  const statusMeta = getBookingStatusMeta(booking.status, "host");
  const isBusy = actingState?.bookingId === booking.id;
  const activeAction = isBusy ? actingState.action : null;
  const isBookingHost = booking.host_id === currentUserId;
  const isAccepted = booking.status === "accepted";
  const isPinVerified = Boolean(booking.pin_verified_at);

  const [pinInput, setPinInput] = useState("");
  const [verifyingPin, setVerifyingPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinWarning, setPinWarning] = useState<string | null>(null);

  async function handleVerifyArrival(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isBookingHost || verifyingPin) return;

    const cleanPin = pinInput.replace(/\D/g, "").slice(0, 4);
    if (cleanPin.length !== 4) {
      setPinError("Enter the 4-digit PIN from the driver's booking card.");
      return;
    }

    setPinError(null);
    setPinWarning(null);
    setVerifyingPin(true);

    try {
      const supabase = createClient();
      const { data: verified, error: rpcError } = await supabase.rpc(
        "verify_arrival_pin",
        {
          p_booking_id: booking.id,
          p_pin: cleanPin,
        }
      );

      if (rpcError) {
        setPinError(
          rpcError.message || "Could not verify arrival PIN. Please try again."
        );
        return;
      }

      if (verified === true) {
        const verifiedAt = new Date().toISOString();
        setPinInput("");
        onPinVerified(booking.id, verifiedAt);

        const { error: notifyError } = await supabase
          .from("notifications")
          .insert({
            user_id: booking.driver_id,
            booking_id: booking.id,
            title: "Charging Started",
            message: "Your arrival PIN was verified. Happy charging!",
          });

        if (notifyError) {
          setPinWarning(
            `PIN verified, but the driver alert could not be sent: ${notifyError.message}`
          );
        }
      } else {
        setPinError(
          "Incorrect PIN. Ask the driver to check their booking card."
        );
      }
    } catch (err) {
      setPinError(
        err instanceof Error
          ? err.message
          : "Something went wrong while verifying the PIN."
      );
    } finally {
      setVerifyingPin(false);
    }
  }

  return (
    <article
      className={`surface-card rounded-2xl p-5 flex flex-col justify-between gap-4 ${statusMeta.cardAccentClassName}`}
    >
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-2)]">
              <User className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate font-semibold text-[var(--fg)]">
                {booking.driver_name}
              </span>
            </div>
            <h3 className="mt-1 text-base font-semibold text-[var(--fg)] truncate">
              {booking.charger_title}
            </h3>
          </div>

          <span
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold border ${statusMeta.className}`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClassName}`}
            />
            {statusMeta.label}
          </span>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 p-3 text-xs">
          <div className="flex items-center gap-2 text-[var(--fg-muted)]">
            <CalendarClock className="w-3.5 h-3.5 shrink-0 text-[var(--accent-2)]" />
            <span className="text-[var(--fg)] font-medium">
              {formatBookingDateTime(booking.start_time)}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[var(--fg-muted)] sm:justify-end">
            <Clock className="w-3.5 h-3.5 shrink-0 text-[var(--accent-2)]" />
            <span className="font-mono font-semibold text-[var(--fg)]">
              {formatBookingDuration(booking.duration_hours)}
            </span>
            {booking.connector_type && (
              <span className="rounded bg-[var(--surface-subtle)] border border-[var(--border)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--fg-muted)]">
                {booking.connector_type}
              </span>
            )}
          </div>
        </div>

        {/* Host 4-Digit Arrival PIN Verification (never displays booking.arrival_pin) */}
        {isBookingHost && isAccepted && (
          isPinVerified ? (
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--volt)]/50 bg-[var(--volt)]/14 px-3 py-2 text-xs font-semibold text-[var(--volt)] shadow-[0_0_18px_-6px_rgba(163,230,53,0.55)]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Driver Arrived · Charging Active</span>
              </div>
              {pinWarning && (
                <p className="text-[11px] text-amber-300/90 flex items-start gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{pinWarning}</span>
                </p>
              )}
            </div>
          ) : (
            <form
              onSubmit={(e) => void handleVerifyArrival(e)}
              className="rounded-xl border border-[var(--accent-2)]/30 bg-[var(--surface-subtle)]/45 p-3 space-y-2.5"
              noValidate
            >
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-2)]">
                <KeyRound className="w-3.5 h-3.5 shrink-0" />
                <span>Verify Driver Arrival</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={4}
                  autoComplete="one-time-code"
                  aria-label="4-digit driver arrival PIN"
                  placeholder="0000"
                  value={pinInput}
                  onChange={(e) => {
                    const digitsOnly = e.target.value
                      .replace(/\D/g, "")
                      .slice(0, 4);
                    setPinInput(digitsOnly);
                    if (pinError) setPinError(null);
                  }}
                  className="w-28 shrink-0 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-center font-mono text-sm font-bold tracking-[0.28em] text-[var(--fg)] placeholder:text-[var(--fg-muted)]/45 focus:outline-none focus:ring-2 focus:ring-[var(--accent-2)] focus:border-[var(--accent-2)] transition-colors"
                />
                <button
                  type="submit"
                  disabled={verifyingPin || pinInput.length !== 4}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#A3E635] hover:bg-[#bef264] px-3 py-2 text-xs font-semibold text-[#060A14] transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                >
                  {verifyingPin ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Verifying…
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verify Arrival
                    </>
                  )}
                </button>
              </div>
              {pinError && (
                <p
                  role="alert"
                  className="text-xs text-rose-400 flex items-start gap-1.5"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{pinError}</span>
                </p>
              )}
            </form>
          )
        )}
      </div>

      {/* Footer Price & Actions */}
      <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-[var(--fg-muted)]">
            Total Payout
          </span>
          <span className="font-mono text-lg font-bold text-[var(--volt)]">
            {formatPriceINR(booking.total_price)}
          </span>
        </div>

        <BookingActionButtons
          booking={booking}
          currentUserId={currentUserId}
          activeAction={activeAction}
          disabled={isBusy || Boolean(actingState)}
          size="md"
          onAccept={onAccept}
          onDecline={onDecline}
          onComplete={onComplete}
          onCancel={onCancel}
        />
      </div>
    </article>
  );
}

function formatTelHref(phone: string): string {
  const cleaned = phone.trim().replace(/[^\d+]/g, "");
  return `tel:${cleaned}`;
}

function formatWhatsAppHref(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}`;
}

/* =========================================================
   Driver Bookings View (Pending / Approved / Past)
   ========================================================= */
function DriverBookingsView({
  currentUserId,
  bookings,
  actingState,
  onAccept,
  onDecline,
  onComplete,
  onCancel,
}: {
  currentUserId: string;
  bookings: NormalizedBooking[];
  actingState: { bookingId: string; action: BookingStatus } | null;
  onAccept: (booking: NormalizedBooking) => void;
  onDecline: (booking: NormalizedBooking) => void;
  onComplete: (booking: NormalizedBooking) => void;
  onCancel: (booking: NormalizedBooking) => void;
}) {
  const [filter, setFilter] = useState<DriverFilter>("all");
  const [accessState, setAccessState] = useState<{
    key: string;
    details: Record<string, ChargerAccessDetails>;
    error: string | null;
  }>({ key: "", details: {}, error: null });

  const pendingBookings = useMemo(
    () => bookings.filter((b) => b.status === "pending"),
    [bookings]
  );
  const approvedBookings = useMemo(
    () => bookings.filter((b) => b.status === "accepted"),
    [bookings]
  );
  const pastBookings = useMemo(
    () =>
      bookings.filter(
        (b) =>
          b.status === "completed" ||
          b.status === "declined" ||
          b.status === "cancelled"
      ),
    [bookings]
  );

  const acceptedChargerIdsKey = useMemo(() => {
    const unique = Array.from(
      new Set(
        approvedBookings
          .map((b) => b.charger_id)
          .filter((id): id is string => Boolean(id))
      )
    ).sort();
    return unique.join(",");
  }, [approvedBookings]);

  // Fetch private charger_access_details (host_phone, access_notes) for accepted bookings
  useEffect(() => {
    if (!acceptedChargerIdsKey) return;

    let active = true;
    const chargerIds = acceptedChargerIdsKey.split(",");
    const supabase = createClient();

    async function loadAccessDetails() {
      try {
        const { data, error } = await supabase
          .from("charger_access_details")
          .select("charger_id, host_phone, access_notes")
          .in("charger_id", chargerIds);

        if (!active) return;

        if (error) {
          setAccessState({
            key: acceptedChargerIdsKey,
            details: {},
            error: error.message,
          });
          return;
        }

        const next: Record<string, ChargerAccessDetails> = {};
        for (const row of (data as ChargerAccessDetails[] | null) ?? []) {
          if (row?.charger_id) {
            next[row.charger_id] = row;
          }
        }
        setAccessState({
          key: acceptedChargerIdsKey,
          details: next,
          error: null,
        });
      } catch (err) {
        if (!active) return;
        setAccessState({
          key: acceptedChargerIdsKey,
          details: {},
          error:
            err instanceof Error
              ? err.message
              : "Could not load host contact details.",
        });
      }
    }

    void loadAccessDetails();

    return () => {
      active = false;
    };
  }, [acceptedChargerIdsKey]);

  const accessByChargerId =
    acceptedChargerIdsKey && accessState.key === acceptedChargerIdsKey
      ? accessState.details
      : {};
  const accessLoading =
    Boolean(acceptedChargerIdsKey) && accessState.key !== acceptedChargerIdsKey;
  const accessError =
    acceptedChargerIdsKey && accessState.key === acceptedChargerIdsKey
      ? accessState.error
      : null;

  const filterOptions: {
    id: DriverFilter;
    label: string;
    count: number;
  }[] = [
    { id: "all", label: "All", count: bookings.length },
    { id: "pending", label: "Pending", count: pendingBookings.length },
    { id: "approved", label: "Approved", count: approvedBookings.length },
    { id: "past", label: "Past", count: pastBookings.length },
  ];

  function renderSection(
    title: string,
    subtitle: string,
    items: NormalizedBooking[],
    emptyText: string,
    tone: "amber" | "volt" | "muted"
  ) {
    const badgeClass =
      tone === "amber" && items.length > 0
        ? "border-amber-400/45 bg-amber-400/12 text-amber-200"
        : tone === "volt" && items.length > 0
        ? "border-[var(--volt)]/45 bg-[var(--volt)]/12 text-[var(--volt)]"
        : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)]";

    return (
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h3 className="text-lg font-semibold text-[var(--fg)]">{title}</h3>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-xs font-bold border ${badgeClass}`}
            >
              {tone === "amber" && items.length > 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              )}
              {tone === "volt" && items.length > 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--volt)]" />
              )}
              {items.length}
            </span>
          </div>
          <p className="text-xs text-[var(--fg-muted)]">{subtitle}</p>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/40 px-6 py-7 text-center">
            <p className="text-sm font-medium text-[var(--fg-muted)]">
              {emptyText}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {items.map((booking) => (
              <DriverBookingCard
                key={booking.id}
                currentUserId={currentUserId}
                booking={booking}
                accessDetails={
                  booking.status === "accepted"
                    ? accessByChargerId[booking.charger_id] ?? null
                    : null
                }
                accessLoading={booking.status === "accepted" && accessLoading}
                accessError={booking.status === "accepted" ? accessError : null}
                actingState={actingState}
                onAccept={() => onAccept(booking)}
                onDecline={() => onDecline(booking)}
                onComplete={() => onComplete(booking)}
                onCancel={() => onCancel(booking)}
              />
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick Explore Strip */}
      <div className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl accent-chip flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[var(--fg)]">
              Live Charging Tracker
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Statuses update automatically when hosts respond to your request.
            </p>
          </div>
        </div>
        <Link
          href="/map"
          className="btn-primary-gradient w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shrink-0"
        >
          Find Nearby Chargers
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Bookings List */}
      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/50 px-6 py-14 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center text-[var(--fg-muted)]">
            <CalendarClock className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-[var(--fg)]">
            No bookings yet
          </p>
          <p className="text-xs text-[var(--fg-muted)] max-w-sm mx-auto leading-relaxed">
            Browse verified neighborhood chargers on the live map and send your
            first charge request to track it right here.
          </p>
          <div className="pt-1">
            <Link
              href="/map"
              className="btn-primary-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Explore Chargers
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Filter Pills */}
          <div
            role="group"
            aria-label="Filter bookings by status"
            className="flex flex-wrap items-center gap-2"
          >
            {filterOptions.map((option) => {
              const active = filter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setFilter(option.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "border-[var(--accent-2)]/60 bg-[var(--accent-2)]/15 text-[var(--accent-2)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent)]/50"
                  }`}
                >
                  <span>{option.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                      active
                        ? "bg-[var(--accent-2)]/20 text-[var(--accent-2)]"
                        : "bg-[var(--surface-subtle)] text-[var(--fg-muted)]"
                    }`}
                  >
                    {option.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="space-y-8">
            {(filter === "all" || filter === "pending") &&
              (filter === "pending" || pendingBookings.length > 0) &&
              renderSection(
                "Pending",
                "Awaiting host approval",
                pendingBookings,
                "No pending requests right now.",
                "amber"
              )}

            {(filter === "all" || filter === "approved") &&
              (filter === "approved" || approvedBookings.length > 0) &&
              renderSection(
                "Approved",
                "Confirmed upcoming or active charging sessions",
                approvedBookings,
                "No approved bookings yet.",
                "volt"
              )}

            {(filter === "all" || filter === "past") &&
              (filter === "past" || pastBookings.length > 0) &&
              renderSection(
                "Past",
                "Completed, declined, and cancelled bookings",
                pastBookings,
                "No past bookings yet.",
                "muted"
              )}
          </div>
        </div>
      )}
    </div>
  );
}

function DriverBookingCard({
  currentUserId,
  booking,
  accessDetails,
  accessLoading,
  accessError,
  actingState,
  onAccept,
  onDecline,
  onComplete,
  onCancel,
}: {
  currentUserId: string;
  booking: NormalizedBooking;
  accessDetails: ChargerAccessDetails | null;
  accessLoading: boolean;
  accessError: string | null;
  actingState: { bookingId: string; action: BookingStatus } | null;
  onAccept: () => void;
  onDecline: () => void;
  onComplete: () => void;
  onCancel: () => void;
}) {
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);
  const statusMeta = getBookingStatusMeta(booking.status, "driver");
  const isBusy = actingState?.bookingId === booking.id;
  const activeAction = isBusy ? actingState.action : null;

  const isAccepted = booking.status === "accepted";
  const hasCoords =
    booking.charger_lat !== null &&
    booking.charger_lng !== null &&
    Number.isFinite(booking.charger_lat) &&
    Number.isFinite(booking.charger_lng);
  const mapsUrl = hasCoords
    ? `https://www.google.com/maps/dir/?api=1&destination=${booking.charger_lat},${booking.charger_lng}`
    : null;
  const hostPhone = accessDetails?.host_phone?.trim() || null;
  const accessNotes = accessDetails?.access_notes?.trim() || null;
  const whatsappUrl = hostPhone ? formatWhatsAppHref(hostPhone) : null;
  const showPhoto =
    isAccepted &&
    isSafeImageUrl(booking.charger_photo_url) &&
    failedPhotoUrl !== booking.charger_photo_url;

  return (
    <article
      className={`surface-card rounded-2xl p-5 flex flex-col justify-between gap-4 ${statusMeta.cardAccentClassName}`}
    >
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          {showPhoto && booking.charger_photo_url && (
            <img
              src={booking.charger_photo_url}
              alt={booking.charger_title}
              onError={() => setFailedPhotoUrl(booking.charger_photo_url)}
              className="w-14 h-14 rounded-xl object-cover border border-[var(--border)] bg-[var(--bg)] shrink-0"
            />
          )}
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-[var(--fg)] truncate">
              {booking.charger_title}
            </h3>
            <p className="mt-1 text-xs text-[var(--fg-muted)] flex items-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--accent-2)]" />
              <span className="line-clamp-2">{booking.charger_address}</span>
            </p>
          </div>
        </div>

        {/* Prominent Live Status Pill */}
        <div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border ${statusMeta.className}`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClassName}`}
            />
            {statusMeta.label}
          </span>
        </div>

        {/* Sleek "Ready to Charge" Handoff Panel for Accepted Bookings */}
        {isAccepted && (
          <div className="rounded-2xl border border-[var(--volt)]/40 bg-gradient-to-br from-[var(--volt)]/10 via-[var(--surface-subtle)]/55 to-[var(--bg)]/85 p-4 space-y-3.5 shadow-[0_0_28px_-14px_rgba(163,230,53,0.45)]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--volt)]">
                <Zap className="w-3.5 h-3.5 fill-current" />
                Ready to Charge
              </span>
            </div>

            {/* 4-Digit Arrival PIN Badge or Verified Pill */}
            {booking.pin_verified_at ? (
              <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--volt)]/55 bg-[var(--volt)]/18 px-3.5 py-2 text-xs font-semibold text-[var(--volt)] shadow-[0_0_20px_-6px_rgba(163,230,53,0.65)]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>PIN Verified · Charging Active</span>
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--volt)]/45 bg-[var(--bg)]/80 px-3.5 py-3 space-y-1.5 shadow-[0_0_24px_-8px_rgba(163,230,53,0.5)]">
                <div className="inline-flex items-center gap-2 font-mono text-sm sm:text-base font-bold tracking-[0.14em] text-[var(--volt)]">
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>
                    ARRIVAL PIN · {booking.arrival_pin ?? "----"}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--fg-muted)] leading-relaxed">
                  Share this PIN with your host when you arrive to start
                  charging
                </p>
              </div>
            )}

            {/* Primary Directions CTA */}
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary-gradient w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
              >
                <Navigation className="w-4 h-4 shrink-0" />
                Open in Google Maps
              </a>
            )}

            {/* Revealed Host Contact & Access Instructions */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/75 p-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-2)]">
                  Host Contact &amp; Access
                </span>
                {accessLoading && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--fg-muted)]" />
                )}
              </div>

              {accessError ? (
                <p className="text-[11px] text-rose-300 flex items-start gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-400" />
                  <span>Could not load host details: {accessError}</span>
                </p>
              ) : hostPhone || accessNotes ? (
                <div className="space-y-2.5">
                  {hostPhone && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--fg)]">
                        <Phone className="w-3.5 h-3.5 text-[var(--accent-2)] shrink-0" />
                        {hostPhone}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <a
                          href={formatTelHref(hostPhone)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fg)] hover:border-[var(--accent-2)]/60 hover:text-[var(--accent-2)] transition-colors"
                        >
                          <Phone className="w-3 h-3" />
                          Call
                        </a>
                        {whatsappUrl && (
                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/12 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-colors"
                          >
                            <MessageCircle className="w-3 h-3" />
                            WhatsApp
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {accessNotes && (
                    <div className="flex items-start gap-2 rounded-lg border border-[var(--border)]/80 bg-[var(--surface)]/70 px-2.5 py-2 text-[var(--fg-muted)]">
                      <StickyNote className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--accent-2)]" />
                      <p className="leading-relaxed text-[var(--fg)]/90 whitespace-pre-line">
                        {accessNotes}
                      </p>
                    </div>
                  )}
                </div>
              ) : !accessLoading ? (
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Your host hasn&apos;t added a phone number or gate notes yet.
                </p>
              ) : null}
            </div>
          </div>
        )}

        {/* Meta Grid */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--fg-muted)] inline-flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[var(--accent-2)]" />
              Host
            </span>
            <span className="font-medium text-[var(--fg)] truncate">
              {booking.host_name}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--fg-muted)] inline-flex items-center gap-1.5">
              <CalendarClock className="w-3.5 h-3.5 text-[var(--accent-2)]" />
              Time Slot
            </span>
            <span className="font-medium text-[var(--fg)]">
              {formatBookingDateTime(booking.start_time)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--fg-muted)] inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[var(--accent-2)]" />
              Duration
            </span>
            <span className="font-mono font-semibold text-[var(--fg)] inline-flex items-center gap-1.5">
              {formatBookingDuration(booking.duration_hours)}
              {booking.connector_type && (
                <span className="rounded bg-[var(--surface-subtle)] border border-[var(--border)] px-1.5 py-0.5 text-[10px] text-[var(--accent-2)]">
                  {booking.connector_type}
                </span>
              )}
              {booking.power_kw !== null && (
                <span className="rounded bg-[var(--surface-subtle)] border border-[var(--border)] px-1.5 py-0.5 text-[10px] text-[var(--fg-muted)]">
                  {booking.power_kw} kW
                </span>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-[var(--fg-muted)]">
            Total Price
          </span>
          <span className="font-mono text-lg font-bold text-[var(--volt)]">
            {formatPriceINR(booking.total_price)}
          </span>
        </div>

        <BookingActionButtons
          booking={booking}
          currentUserId={currentUserId}
          activeAction={activeAction}
          disabled={isBusy || Boolean(actingState)}
          size="md"
          onAccept={onAccept}
          onDecline={onDecline}
          onComplete={onComplete}
          onCancel={onCancel}
        />
      </div>
    </article>
  );
}
