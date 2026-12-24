import type { SupabaseClient } from "@supabase/supabase-js";
import type { ConnectorType } from "@/lib/types/charger";

export type BookingStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "completed"
  | "cancelled";

/**
 * Clean bookings select with only the unambiguous chargers relation.
 * Driver and host names are resolved separately via public.profiles in one .in() query
 * to avoid fragile multi-key PostgREST joins.
 *
 * Host queries intentionally omit arrival_pin so the driver's secret PIN is never
 * fetched or exposed to hosts.
 */
export const BOOKING_SELECT_QUERY =
  "id, charger_id, driver_id, host_id, status, start_time, duration_hours, total_price, arrival_pin, pin_verified_at, created_at, chargers(id, title, address, lat, lng, photo_url, connector_type, power_kw, price_per_hour, is_available)";

export const HOST_BOOKING_SELECT_QUERY =
  "id, charger_id, driver_id, host_id, status, start_time, duration_hours, total_price, pin_verified_at, created_at, chargers(id, title, address, lat, lng, photo_url, connector_type, power_kw, price_per_hour, is_available)";

type ChargerJoinFields = {
  id?: string | null;
  title?: string | null;
  address?: string | null;
  lat?: number | string | null;
  lng?: number | string | null;
  photo_url?: string | null;
  connector_type?: ConnectorType | string | null;
  power_kw?: number | string | null;
  price_per_hour?: number | string | null;
  is_available?: boolean | null;
};

type ChargerJoin =
  | ChargerJoinFields
  | ChargerJoinFields[]
  | null
  | undefined;

export interface BookingRow {
  id: string;
  charger_id: string;
  driver_id: string;
  host_id: string;
  start_time: string;
  duration_hours: number | string;
  total_price: number | string;
  status: string;
  arrival_pin?: string | null;
  pin_verified_at?: string | null;
  created_at?: string | null;
  chargers?: ChargerJoin;
}

export interface NormalizedBooking {
  id: string;
  charger_id: string;
  driver_id: string;
  host_id: string;
  start_time: string;
  duration_hours: number;
  total_price: number;
  status: BookingStatus;
  arrival_pin: string | null;
  pin_verified_at: string | null;
  created_at: string;
  driver_name: string;
  host_name: string;
  charger_title: string;
  charger_address: string;
  charger_lat: number | null;
  charger_lng: number | null;
  charger_photo_url: string | null;
  connector_type: string | null;
  power_kw: number | null;
  price_per_hour: number | null;
  charger_is_available: boolean | null;
}

export interface BookingsQueryResult {
  hostBookings: NormalizedBooking[];
  driverBookings: NormalizedBooking[];
  error: string | null;
}

export interface NotificationRecord {
  id: string;
  user_id: string;
  booking_id?: string | null;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

const VALID_STATUSES: ReadonlySet<BookingStatus> = new Set([
  "pending",
  "accepted",
  "declined",
  "completed",
  "cancelled",
]);

function extractCharger(join: ChargerJoin) {
  const row = Array.isArray(join) ? join[0] : join;
  if (!row || typeof row !== "object") {
    return {
      title: "EV Charger",
      address: "Address unavailable",
      lat: null as number | null,
      lng: null as number | null,
      photo_url: null as string | null,
      connector_type: null,
      power_kw: null,
      price_per_hour: null,
      is_available: null as boolean | null,
    };
  }

  const parsedLat =
    row.lat !== null && row.lat !== undefined
      ? parseFloat(String(row.lat))
      : NaN;
  const parsedLng =
    row.lng !== null && row.lng !== undefined
      ? parseFloat(String(row.lng))
      : NaN;
  const parsedPower =
    row.power_kw !== null && row.power_kw !== undefined
      ? parseFloat(String(row.power_kw))
      : NaN;
  const parsedPrice =
    row.price_per_hour !== null && row.price_per_hour !== undefined
      ? Math.round(Number(row.price_per_hour))
      : NaN;
  const cleanPhotoUrl =
    typeof row.photo_url === "string" && row.photo_url.trim().length > 0
      ? row.photo_url.trim()
      : null;

  return {
    title: row.title?.trim() || "EV Charger",
    address: row.address?.trim() || "Address unavailable",
    lat: Number.isFinite(parsedLat) ? parsedLat : null,
    lng: Number.isFinite(parsedLng) ? parsedLng : null,
    photo_url: cleanPhotoUrl,
    connector_type: row.connector_type ? String(row.connector_type) : null,
    power_kw: Number.isFinite(parsedPower) ? parsedPower : null,
    price_per_hour: Number.isFinite(parsedPrice) ? parsedPrice : null,
    is_available:
      typeof row.is_available === "boolean" ? row.is_available : null,
  };
}

export function normalizeBookingStatus(raw: string | null | undefined): BookingStatus {
  const normalized = (raw ?? "pending").trim().toLowerCase() as BookingStatus;
  return VALID_STATUSES.has(normalized) ? normalized : "pending";
}

export function normalizeBooking(
  row: BookingRow,
  profilesById?: ReadonlyMap<string, string>,
  options?: { omitPin?: boolean }
): NormalizedBooking {
  const charger = extractCharger(row.chargers);
  const parsedDuration = parseFloat(String(row.duration_hours));
  const parsedTotal = Math.round(Number(row.total_price));
  const rawPin =
    !options?.omitPin && typeof row.arrival_pin === "string"
      ? row.arrival_pin.trim()
      : "";
  const rawVerifiedAt =
    typeof row.pin_verified_at === "string" ? row.pin_verified_at.trim() : "";

  return {
    id: row.id,
    charger_id: row.charger_id,
    driver_id: row.driver_id,
    host_id: row.host_id,
    start_time: row.start_time,
    duration_hours: Number.isFinite(parsedDuration) ? parsedDuration : 1,
    total_price: Number.isFinite(parsedTotal) ? parsedTotal : 0,
    status: normalizeBookingStatus(row.status),
    arrival_pin: rawPin.length > 0 ? rawPin : null,
    pin_verified_at: rawVerifiedAt.length > 0 ? rawVerifiedAt : null,
    created_at: row.created_at ?? row.start_time,
    driver_name: profilesById?.get(row.driver_id) || "EV Driver",
    host_name: profilesById?.get(row.host_id) || "Charger Host",
    charger_title: charger.title,
    charger_address: charger.address,
    charger_lat: charger.lat,
    charger_lng: charger.lng,
    charger_photo_url: charger.photo_url,
    connector_type: charger.connector_type,
    power_kw: charger.power_kw,
    price_per_hour: charger.price_per_hour,
    charger_is_available: charger.is_available,
  };
}

/**
 * Fetches both incoming host bookings (host_id = userId) and driver bookings
 * (driver_id = userId) without multi-key PostgREST profile joins, then resolves
 * unique driver/host names via one clean query against public.profiles.
 */
export async function fetchUserBookingsWithProfiles(
  supabase: SupabaseClient,
  userId: string
): Promise<BookingsQueryResult> {
  const errors: string[] = [];

  const [hostResult, driverResult] = await Promise.all([
    supabase
      .from("bookings")
      .select(HOST_BOOKING_SELECT_QUERY)
      .eq("host_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("bookings")
      .select(BOOKING_SELECT_QUERY)
      .eq("driver_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  if (hostResult.error) {
    errors.push(`Incoming requests query failed: ${hostResult.error.message}`);
  }
  if (driverResult.error) {
    errors.push(`My bookings query failed: ${driverResult.error.message}`);
  }

  const hostRows = (hostResult.data as unknown as BookingRow[] | null) ?? [];
  const driverRows =
    (driverResult.data as unknown as BookingRow[] | null) ?? [];

  const uniqueUserIds = Array.from(
    new Set(
      [...hostRows, ...driverRows]
        .flatMap((row) => [row.driver_id, row.host_id])
        .filter((id): id is string => typeof id === "string" && id.length > 0)
    )
  );

  const profilesById = new Map<string, string>();
  if (uniqueUserIds.length > 0) {
    const { data: profilesData, error: profilesError } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", uniqueUserIds);

    if (profilesError) {
      errors.push(`Profiles lookup failed: ${profilesError.message}`);
    } else if (profilesData) {
      for (const profile of profilesData as {
        id: string;
        full_name?: string | null;
      }[]) {
        const cleanName = profile.full_name?.trim();
        if (profile.id && cleanName) {
          profilesById.set(profile.id, cleanName);
        }
      }
    }
  }

  return {
    hostBookings: hostRows.map((row) =>
      normalizeBooking(row, profilesById, { omitPin: true })
    ),
    driverBookings: driverRows.map((row) => normalizeBooking(row, profilesById)),
    error: errors.length > 0 ? errors.join(" · ") : null,
  };
}

export function formatBookingDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatBookingDuration(hours: number): string {
  if (!Number.isFinite(hours)) return "—";
  return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
}

export function formatPriceINR(amount: number): string {
  const rounded = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${rounded.toLocaleString("en-IN")}`;
}

export function formatRelativeTime(iso: string, nowMs: number = Date.now()): string {
  const timestamp = new Date(iso).getTime();
  if (Number.isNaN(timestamp)) return "";

  const diffSeconds = Math.floor((nowMs - timestamp) / 1000);
  if (diffSeconds < 45) return "Just now";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  const date = new Date(timestamp);
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

export interface BookingStatusMeta {
  label: string;
  className: string;
  dotClassName: string;
  cardAccentClassName: string;
}

export function getBookingStatusMeta(
  status: BookingStatus,
  perspective: "host" | "driver"
): BookingStatusMeta {
  switch (status) {
    case "pending":
      return {
        label: perspective === "driver" ? "Pending Approval" : "Pending",
        className:
          "border-amber-400/35 bg-amber-400/10 text-amber-200",
        dotClassName: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.85)] animate-pulse",
        cardAccentClassName: "border-amber-400/30 hover:border-amber-400/55",
      };
    case "accepted":
      return {
        label:
          perspective === "driver"
            ? "Accepted · Ready to Charge"
            : "Accepted",
        className:
          "border-[var(--volt)]/45 bg-[var(--volt)]/12 text-[var(--volt)]",
        dotClassName:
          "bg-[var(--volt)] shadow-[0_0_8px_rgba(163,230,53,0.9)]",
        cardAccentClassName:
          "border-[var(--volt)]/30 hover:border-[var(--volt)]/55",
      };
    case "declined":
      return {
        label: "Declined",
        className:
          "border-rose-400/35 bg-rose-500/10 text-rose-300",
        dotClassName: "bg-rose-400",
        cardAccentClassName: "",
      };
    case "completed":
      return {
        label: "Completed",
        className:
          "border-[var(--accent-2)]/35 bg-[var(--accent-2)]/10 text-[var(--accent-2)]",
        dotClassName: "bg-[var(--accent-2)]",
        cardAccentClassName: "",
      };
    case "cancelled":
    default:
      return {
        label: "Cancelled",
        className:
          "border-slate-500/35 bg-slate-500/12 text-slate-300",
        dotClassName: "bg-slate-400",
        cardAccentClassName: "",
      };
  }
}
