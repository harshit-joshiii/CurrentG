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
import { createClient } from "@/lib/supabase/client";
import { useAuthRole } from "@/lib/useAuthRole";
import {
  cancelDriverBooking,
  updateHostBookingStatus,
  type HostBookingAction,
} from "@/lib/bookingActions";
import {
  fetchUserBookingsWithProfiles,
  type BookingStatus,
  type NormalizedBooking,
  type NotificationRecord,
} from "@/lib/types/booking";

type BookingUpdateListener = (
  bookingId: string,
  nextStatus: BookingStatus
) => void;

interface NotificationsContextValue {
  userId: string | null;
  userDisplayName: string;
  notifications: NotificationRecord[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  bookingsById: Readonly<Record<string, NormalizedBooking>>;
  bookingsError: string | null;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  refresh: () => Promise<void>;
  refreshBookingStatuses: () => Promise<void>;
  syncBookingStatus: (bookingId: string, nextStatus: BookingStatus) => void;
  subscribeBookingUpdates: (listener: BookingUpdateListener) => () => void;
  respondToBooking: (
    bookingId: string,
    nextStatus: HostBookingAction,
    notificationId?: string | null
  ) => Promise<{ error: string | null; notificationWarning: string | null }>;
  cancelBooking: (
    bookingId: string,
    notificationId?: string | null
  ) => Promise<{ error: string | null; notificationWarning: string | null }>;
  seedInitialNotifications: (
    ownerUserId: string,
    items: NotificationRecord[]
  ) => void;
  seedInitialBookings: (
    ownerUserId: string,
    hostBookings: NormalizedBooking[],
    driverBookings: NormalizedBooking[]
  ) => void;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(
  null
);

function sortByNewest(items: NotificationRecord[]): NotificationRecord[] {
  return [...items].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

function upsertNotification(
  list: NotificationRecord[],
  incoming: NotificationRecord
): NotificationRecord[] {
  const index = list.findIndex((item) => item.id === incoming.id);
  if (index === -1) {
    return sortByNewest([incoming, ...list]).slice(0, 60);
  }
  const next = [...list];
  next[index] = incoming;
  return sortByNewest(next);
}

function indexBookings(
  hostBookings: NormalizedBooking[],
  driverBookings: NormalizedBooking[]
): Record<string, NormalizedBooking> {
  const next: Record<string, NormalizedBooking> = {};
  for (const booking of driverBookings) {
    next[booking.id] = booking;
  }
  for (const booking of hostBookings) {
    next[booking.id] = booking;
  }
  return next;
}

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { userId, isAuthenticated, authChecked } = useAuthRole();
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [userDisplayName, setUserDisplayName] = useState<string>("");
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [bookingsOwnerId, setBookingsOwnerId] = useState<string | null>(null);
  const [bookingsById, setBookingsById] = useState<
    Record<string, NormalizedBooking>
  >({});
  const [bookingsError, setBookingsError] = useState<string | null>(null);
  const bookingListenersRef = useRef<Set<BookingUpdateListener>>(new Set());

  // Only expose notifications/state belonging to the currently signed-in user
  const hasMatchingOwner = Boolean(userId && ownerId === userId);
  const visibleNotifications = useMemo(
    () => (hasMatchingOwner ? notifications : []),
    [hasMatchingOwner, notifications]
  );
  const visibleLoading = Boolean(isAuthenticated && userId && loading);
  const visibleError = hasMatchingOwner ? error : null;

  const hasMatchingBookingsOwner = Boolean(userId && bookingsOwnerId === userId);
  const visibleBookingsById = useMemo(
    () => (hasMatchingBookingsOwner ? bookingsById : {}),
    [hasMatchingBookingsOwner, bookingsById]
  );
  const visibleBookingsError = hasMatchingBookingsOwner ? bookingsError : null;

  const notifyBookingListeners = useCallback(
    (bookingId: string, nextStatus: BookingStatus) => {
      for (const listener of bookingListenersRef.current) {
        listener(bookingId, nextStatus);
      }
    },
    []
  );

  const subscribeBookingUpdates = useCallback(
    (listener: BookingUpdateListener) => {
      bookingListenersRef.current.add(listener);
      return () => {
        bookingListenersRef.current.delete(listener);
      };
    },
    []
  );

  const fetchBookingsForActions = useCallback(async (targetUserId: string) => {
    try {
      const supabase = createClient();
      const result = await fetchUserBookingsWithProfiles(
        supabase,
        targetUserId
      );

      setBookingsOwnerId(targetUserId);
      setBookingsError(result.error);

      if (
        result.hostBookings.length > 0 ||
        result.driverBookings.length > 0 ||
        !result.error
      ) {
        setBookingsById(
          indexBookings(result.hostBookings, result.driverBookings)
        );
      }
    } catch (err) {
      setBookingsOwnerId(targetUserId);
      setBookingsError(
        err instanceof Error
          ? err.message
          : "Could not load booking statuses for notifications."
      );
    }
  }, []);

  const fetchNotifications = useCallback(async (targetUserId: string) => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data, error: queryError } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", targetUserId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (queryError) {
        setError(queryError.message);
        return;
      }

      setOwnerId(targetUserId);
      setNotifications((data as NotificationRecord[] | null) ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load notifications."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch initial notifications, host + driver bookings, profile name & subscribe to Realtime
  useEffect(() => {
    if (!authChecked || !isAuthenticated || !userId) return;

    let active = true;
    const supabase = createClient();

    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const [notificationsRes, profileRes, bookingsRes] = await Promise.all([
          supabase
            .from("notifications")
            .select("*")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(50),
          supabase
            .from("profiles")
            .select("full_name")
            .eq("id", userId)
            .maybeSingle(),
          fetchUserBookingsWithProfiles(supabase, userId),
        ]);

        if (!active) return;

        if (notificationsRes.error) {
          setError(notificationsRes.error.message);
        } else {
          setOwnerId(userId);
          setNotifications(
            (notificationsRes.data as NotificationRecord[] | null) ?? []
          );
        }

        const profileName = (
          profileRes.data as { full_name?: string | null } | null
        )?.full_name?.trim();
        if (profileName) {
          setUserDisplayName(profileName);
        }

        setBookingsOwnerId(userId);
        setBookingsError(bookingsRes.error);
        if (
          bookingsRes.hostBookings.length > 0 ||
          bookingsRes.driverBookings.length > 0 ||
          !bookingsRes.error
        ) {
          setBookingsById(
            indexBookings(bookingsRes.hostBookings, bookingsRes.driverBookings)
          );
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load notifications."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    const notificationsChannel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const inserted = payload.new as NotificationRecord;
          if (!inserted?.id) return;
          setOwnerId(userId);
          setNotifications((prev) => upsertNotification(prev, inserted));
          if (inserted.booking_id) {
            void fetchBookingsForActions(userId);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const updated = payload.new as NotificationRecord;
          if (!updated?.id) return;
          setOwnerId(userId);
          setNotifications((prev) => upsertNotification(prev, updated));
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const removed = payload.old as { id?: string };
          if (!removed?.id) return;
          setNotifications((prev) =>
            prev.filter((item) => item.id !== removed.id)
          );
        }
      )
      .subscribe();

    const bookingsChannel = supabase
      .channel(`notifications-bookings:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bookings",
        },
        () => {
          void fetchBookingsForActions(userId);
        }
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(notificationsChannel);
      void supabase.removeChannel(bookingsChannel);
    };
  }, [authChecked, fetchBookingsForActions, isAuthenticated, userId]);

  const markAsRead = useCallback(
    async (id: string) => {
      if (!userId) return;

      const target = visibleNotifications.find((n) => n.id === id);
      if (!target || target.is_read) return;

      setError(null);
      setNotifications((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, is_read: true } : item
        )
      );

      try {
        const supabase = createClient();
        const { error: updateError } = await supabase
          .from("notifications")
          .update({ is_read: true })
          .eq("id", id)
          .eq("user_id", userId);

        if (updateError) {
          setNotifications((prev) =>
            prev.map((item) =>
              item.id === id ? { ...item, is_read: false } : item
            )
          );
          setError(updateError.message);
        }
      } catch {
        setNotifications((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, is_read: false } : item
          )
        );
        setError("Could not mark notification as read.");
      }
    },
    [userId, visibleNotifications]
  );

  const markAllAsRead = useCallback(async () => {
    if (!userId) return;
    const unreadIds = visibleNotifications
      .filter((n) => !n.is_read)
      .map((n) => n.id);
    if (unreadIds.length === 0) return;

    setError(null);
    const previous = visibleNotifications;
    setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", userId)
        .eq("is_read", false);

      if (updateError) {
        setNotifications(previous);
        setError(updateError.message);
      }
    } catch {
      setNotifications(previous);
      setError("Could not mark all notifications as read.");
    }
  }, [userId, visibleNotifications]);

  const refresh = useCallback(async () => {
    if (!userId) return;
    await Promise.all([
      fetchNotifications(userId),
      fetchBookingsForActions(userId),
    ]);
  }, [userId, fetchNotifications, fetchBookingsForActions]);

  const refreshBookingStatuses = useCallback(async () => {
    if (!userId) return;
    await fetchBookingsForActions(userId);
  }, [userId, fetchBookingsForActions]);

  const syncBookingStatus = useCallback(
    (bookingId: string, nextStatus: BookingStatus) => {
      setBookingsById((prev) => {
        const existing = prev[bookingId];
        if (!existing) return prev;
        return {
          ...prev,
          [bookingId]: { ...existing, status: nextStatus },
        };
      });
    },
    []
  );

  const respondToBooking = useCallback(
    async (
      bookingId: string,
      nextStatus: HostBookingAction,
      notificationId?: string | null
    ): Promise<{ error: string | null; notificationWarning: string | null }> => {
      if (!userId) {
        return { error: "Please sign in to respond.", notificationWarning: null };
      }

      const booking = visibleBookingsById[bookingId];
      if (!booking) {
        return {
          error: "Booking details could not be found. Please refresh and try again.",
          notificationWarning: null,
        };
      }

      const isBookingHost = booking.host_id === userId;
      if (!isBookingHost) {
        return {
          error: "Only the charger host can perform this action.",
          notificationWarning: null,
        };
      }

      if (
        (nextStatus === "accepted" || nextStatus === "declined") &&
        booking.status !== "pending"
      ) {
        return {
          error: "This booking is no longer pending.",
          notificationWarning: null,
        };
      }

      if (nextStatus === "completed" && booking.status !== "accepted") {
        return {
          error: "Only accepted bookings can be marked completed.",
          notificationWarning: null,
        };
      }

      const supabase = createClient();
      const result = await updateHostBookingStatus({
        supabase,
        booking,
        nextStatus,
        hostDisplayName: userDisplayName,
        markNotificationReadId: notificationId,
      });

      if (result.error) {
        return { error: result.error, notificationWarning: null };
      }

      // Immediately update local React state so action buttons transition everywhere
      setBookingsById((prev) => ({
        ...prev,
        [bookingId]: { ...booking, status: nextStatus },
      }));
      notifyBookingListeners(bookingId, nextStatus);

      // Immediately mark notification read in local state
      if (notificationId) {
        setNotifications((prev) =>
          prev.map((item) =>
            item.id === notificationId ? { ...item, is_read: true } : item
          )
        );
      }

      return {
        error: null,
        notificationWarning: result.notificationWarning,
      };
    },
    [notifyBookingListeners, userDisplayName, userId, visibleBookingsById]
  );

  const cancelBooking = useCallback(
    async (
      bookingId: string,
      notificationId?: string | null
    ): Promise<{ error: string | null; notificationWarning: string | null }> => {
      if (!userId) {
        return { error: "Please sign in to cancel.", notificationWarning: null };
      }

      const booking = visibleBookingsById[bookingId];
      if (!booking) {
        return {
          error: "Booking details could not be found. Please refresh and try again.",
          notificationWarning: null,
        };
      }

      const isBookingHost = booking.host_id === userId;
      const isBookingDriver = booking.driver_id === userId && !isBookingHost;
      if (!isBookingDriver) {
        return {
          error: "Only the booking driver can cancel this request.",
          notificationWarning: null,
        };
      }

      if (booking.status !== "pending") {
        return {
          error: "Only pending booking requests can be cancelled.",
          notificationWarning: null,
        };
      }

      const supabase = createClient();
      const result = await cancelDriverBooking({
        supabase,
        booking,
        driverDisplayName: userDisplayName,
        markNotificationReadId: notificationId,
      });

      if (result.error) {
        return { error: result.error, notificationWarning: null };
      }

      // Immediately update local React state so Cancel Request disappears everywhere
      setBookingsById((prev) => ({
        ...prev,
        [bookingId]: { ...booking, status: "cancelled" },
      }));
      notifyBookingListeners(bookingId, "cancelled");

      if (notificationId) {
        setNotifications((prev) =>
          prev.map((item) =>
            item.id === notificationId ? { ...item, is_read: true } : item
          )
        );
      }

      return {
        error: null,
        notificationWarning: result.notificationWarning,
      };
    },
    [notifyBookingListeners, userDisplayName, userId, visibleBookingsById]
  );

  const seedInitialNotifications = useCallback(
    (ownerUserId: string, items: NotificationRecord[]) => {
      setOwnerId((currentOwner) => {
        if (currentOwner === ownerUserId) return currentOwner;
        return ownerUserId;
      });
      setNotifications((prev) => {
        if (prev.length > 0 && ownerId === ownerUserId) return prev;
        return sortByNewest(items);
      });
    },
    [ownerId]
  );

  const seedInitialBookings = useCallback(
    (
      ownerUserId: string,
      hostBookings: NormalizedBooking[],
      driverBookings: NormalizedBooking[]
    ) => {
      setBookingsOwnerId((currentOwner) => {
        if (currentOwner === ownerUserId) return currentOwner;
        return ownerUserId;
      });
      setBookingsById((prev) => {
        if (Object.keys(prev).length > 0 && bookingsOwnerId === ownerUserId) {
          return prev;
        }
        return indexBookings(hostBookings, driverBookings);
      });
    },
    [bookingsOwnerId]
  );

  const unreadCount = useMemo(
    () => visibleNotifications.reduce((sum, n) => sum + (n.is_read ? 0 : 1), 0),
    [visibleNotifications]
  );

  const value = useMemo<NotificationsContextValue>(
    () => ({
      userId,
      userDisplayName,
      notifications: visibleNotifications,
      unreadCount,
      loading: visibleLoading,
      error: visibleError,
      bookingsById: visibleBookingsById,
      bookingsError: visibleBookingsError,
      markAsRead,
      markAllAsRead,
      refresh,
      refreshBookingStatuses,
      syncBookingStatus,
      subscribeBookingUpdates,
      respondToBooking,
      cancelBooking,
      seedInitialNotifications,
      seedInitialBookings,
    }),
    [
      userId,
      userDisplayName,
      visibleNotifications,
      unreadCount,
      visibleLoading,
      visibleError,
      visibleBookingsById,
      visibleBookingsError,
      markAsRead,
      markAllAsRead,
      refresh,
      refreshBookingStatuses,
      syncBookingStatus,
      subscribeBookingUpdates,
      respondToBooking,
      cancelBooking,
      seedInitialNotifications,
      seedInitialBookings,
    ]
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications(): NotificationsContextValue {
  const ctx = useContext(NotificationsContext);
  if (!ctx) {
    throw new Error(
      "useNotifications must be used within a NotificationsProvider"
    );
  }
  return ctx;
}
