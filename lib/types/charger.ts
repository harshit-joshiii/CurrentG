export type ConnectorType = "15A" | "Type-2" | "CCS2";

export interface ChargerRecord {
  id: string;
  host_id: string;
  title: string;
  address: string;
  lat: number;
  lng: number;
  connector_type: ConnectorType;
  power_kw: number;
  price_per_hour: number;
  is_available: boolean;
  photo_url?: string | null;
  created_at?: string;
  profiles?: { full_name?: string | null } | { full_name?: string | null }[] | null;
}

export interface ChargerAccessDetails {
  charger_id: string;
  host_phone: string | null;
  access_notes: string | null;
}

export interface MapCharger {
  id: string;
  host_id: string;
  title: string;
  address: string;
  lat: number;
  lng: number;
  connector_type: ConnectorType;
  power_kw: number;
  price_per_hour: number;
  is_available: boolean;
  photo_url: string | null;
  created_at?: string;
  host_name: string;
  distance_km?: number | null;
}

export interface MapCurrentUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
}

export interface GeoCoords {
  lat: number;
  lng: number;
}

export function normalizeCharger(row: ChargerRecord): MapCharger {
  let hostName = "Verified Host";
  if (Array.isArray(row.profiles)) {
    const candidate = row.profiles[0]?.full_name?.trim();
    if (candidate) hostName = candidate;
  } else if (row.profiles && typeof row.profiles === "object") {
    const candidate = row.profiles.full_name?.trim();
    if (candidate) hostName = candidate;
  }

  return {
    id: row.id,
    host_id: row.host_id,
    title: row.title,
    address: row.address,
    lat: parseFloat(String(row.lat)),
    lng: parseFloat(String(row.lng)),
    connector_type: row.connector_type,
    power_kw: parseFloat(String(row.power_kw)),
    price_per_hour: Math.round(Number(row.price_per_hour)),
    is_available: Boolean(row.is_available),
    photo_url:
      typeof row.photo_url === "string" && row.photo_url.trim().length > 0
        ? row.photo_url.trim()
        : null,
    created_at: row.created_at,
    host_name: hostName,
  };
}

export function isSafeImageUrl(url: string | null | undefined): url is string {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) || /^blob:/i.test(trimmed);
}

/**
 * Great-circle distance between two coordinates in kilometers (Haversine formula).
 */
export function haversineDistanceKm(
  a: GeoCoords,
  b: GeoCoords
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return R * c;
}

export function formatDistanceKm(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

export function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
