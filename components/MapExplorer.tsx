"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  PlugZap,
  Search,
  X,
  Zap,
} from "lucide-react";
import type { FlyToRequest } from "@/components/ChargerLeafletMap";
import { BookingDrawer } from "@/components/BookingDrawer";
import { MapRadarLoader } from "@/components/MapRadarLoader";
import { createClient } from "@/lib/supabase/client";
import {
  formatDistanceKm,
  haversineDistanceKm,
  isSafeImageUrl,
  type ChargerRecord,
  type ConnectorType,
  type GeoCoords,
  type MapCharger,
  type MapCurrentUser,
} from "@/lib/types/charger";

function SidebarChargerPhoto({
  photoUrl,
  title,
}: {
  photoUrl?: string | null;
  title: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (!isSafeImageUrl(photoUrl) || failedUrl === photoUrl) return null;

  return (
    <div className="mb-3 h-32 w-full overflow-hidden rounded-xl border border-[var(--border)]/80 bg-[var(--surface-subtle)]/40">
      <img
        src={photoUrl}
        alt={title}
        loading="lazy"
        onError={() => setFailedUrl(photoUrl)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}

// Strictly inside Client Component so ssr: false works cleanly in Next.js App Router
const ChargerLeafletMap = dynamic(
  () => import("@/components/ChargerLeafletMap"),
  {
    ssr: false,
    loading: () => <MapRadarLoader />,
  }
);

type ConnectorFilter = "All" | ConnectorType;

const CONNECTOR_FILTERS: ConnectorFilter[] = ["All", "15A", "Type-2", "CCS2"];

interface MapExplorerProps {
  initialChargers: MapCharger[];
  currentUser: MapCurrentUser | null;
  loadError?: string | null;
}

export function MapExplorer({
  initialChargers,
  currentUser,
  loadError = null,
}: MapExplorerProps) {
  const [liveOverrides, setLiveOverrides] = useState<
    Record<string, Partial<MapCharger>>
  >({});
  const [searchQuery, setSearchQuery] = useState("");
  const [connectorFilter, setConnectorFilter] =
    useState<ConnectorFilter>("All");
  const [availableOnly, setAvailableOnly] = useState(false);

  const [userLocation, setUserLocation] = useState<GeoCoords | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const [selectedChargerId, setSelectedChargerId] = useState<string | null>(
    null
  );
  const [bookingChargerId, setBookingChargerId] = useState<string | null>(null);
  const [flyToRequest, setFlyToRequest] = useState<FlyToRequest | null>(null);
  const flyNonceRef = useRef(1);

  const searchParams = useSearchParams();
  const locateParam = searchParams.get("locate");
  const autoLocatedRef = useRef(false);
  const [filtersHighlighted, setFiltersHighlighted] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Subscribe to Realtime UPDATE events on public.chargers for live availability locking
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel("map-chargers-availability")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "chargers",
        },
        (payload) => {
          const updated = payload.new as Partial<ChargerRecord> & {
            id?: string;
          };
          if (!updated?.id) return;

          const patch: Partial<MapCharger> = {};
          if (typeof updated.title === "string") patch.title = updated.title;
          if (typeof updated.address === "string")
            patch.address = updated.address;
          if (updated.lat !== undefined)
            patch.lat = parseFloat(String(updated.lat));
          if (updated.lng !== undefined)
            patch.lng = parseFloat(String(updated.lng));
          if (updated.connector_type !== undefined)
            patch.connector_type = updated.connector_type;
          if (updated.power_kw !== undefined)
            patch.power_kw = parseFloat(String(updated.power_kw));
          if (updated.price_per_hour !== undefined)
            patch.price_per_hour = Math.round(Number(updated.price_per_hour));
          if (typeof updated.is_available === "boolean")
            patch.is_available = updated.is_available;
          if ("photo_url" in updated)
            patch.photo_url =
              typeof updated.photo_url === "string" &&
              updated.photo_url.trim().length > 0
                ? updated.photo_url.trim()
                : null;

          setLiveOverrides((prev) => ({
            ...prev,
            [updated.id!]: {
              ...prev[updated.id!],
              ...patch,
            },
          }));
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  // Merge live Realtime overrides onto SSR chargers
  const chargers = useMemo(
    () =>
      initialChargers.map((item) => {
        const override = liveOverrides[item.id];
        return override ? { ...item, ...override } : item;
      }),
    [initialChargers, liveOverrides]
  );

  // Attach Haversine distance & sort nearest-first when user location is known
  const enrichedChargers = useMemo(() => {
    const withDistance = chargers.map((charger) => {
      const distance_km = userLocation
        ? haversineDistanceKm(userLocation, {
            lat: charger.lat,
            lng: charger.lng,
          })
        : null;
      return { ...charger, distance_km };
    });

    if (userLocation) {
      withDistance.sort((a, b) => {
        const da = a.distance_km ?? Number.POSITIVE_INFINITY;
        const db = b.distance_km ?? Number.POSITIVE_INFINITY;
        return da - db;
      });
    }

    return withDistance;
  }, [chargers, userLocation]);

  const bookingCharger = useMemo(
    () =>
      bookingChargerId
        ? enrichedChargers.find((c) => c.id === bookingChargerId) ?? null
        : null,
    [bookingChargerId, enrichedChargers]
  );

  // Apply search, connector, and availability filters
  const filteredChargers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedChargers.filter((charger) => {
      if (availableOnly && !charger.is_available) return false;
      if (
        connectorFilter !== "All" &&
        charger.connector_type !== connectorFilter
      ) {
        return false;
      }
      if (q) {
        const matchTitle = charger.title.toLowerCase().includes(q);
        const matchAddress = charger.address.toLowerCase().includes(q);
        const matchHost = charger.host_name.toLowerCase().includes(q);
        if (!matchTitle && !matchAddress && !matchHost) return false;
      }
      return true;
    });
  }, [enrichedChargers, availableOnly, connectorFilter, searchQuery]);

  const availableCount = useMemo(
    () => filteredChargers.filter((c) => c.is_available).length,
    [filteredChargers]
  );

  const handleLocateMe = useCallback(() => {
    setGeoError(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError("Geolocation is not supported in this browser.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords: GeoCoords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setUserLocation(coords);
        flyNonceRef.current += 1;
        setFlyToRequest({
          lat: coords.lat,
          lng: coords.lng,
          zoom: 14,
          nonce: flyNonceRef.current,
        });
        setLocating(false);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError(
            "Location access denied. Enable permissions to sort by nearest."
          );
        } else {
          setGeoError("Unable to fetch your location right now.");
        }
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  // Automatically trigger Locate Me when arriving via /map?locate=1
  useEffect(() => {
    if (locateParam !== "1" || autoLocatedRef.current) return;
    autoLocatedRef.current = true;
    const timer = window.setTimeout(() => {
      handleLocateMe();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [locateParam, handleLocateMe]);

  // Briefly spotlight the filter bar when arriving via /map#filters
  useEffect(() => {
    if (typeof window === "undefined") return;
    let clearTimer: number | undefined;

    const triggerHighlight = () => {
      if (window.location.hash !== "#filters") return;
      setFiltersHighlighted(true);
      if (clearTimer) window.clearTimeout(clearTimer);
      clearTimer = window.setTimeout(() => setFiltersHighlighted(false), 1800);
    };

    const initTimer = window.setTimeout(triggerHighlight, 0);
    window.addEventListener("hashchange", triggerHighlight);

    return () => {
      window.clearTimeout(initTimer);
      if (clearTimer) window.clearTimeout(clearTimer);
      window.removeEventListener("hashchange", triggerHighlight);
    };
  }, []);

  const handleCardSelect = useCallback((charger: MapCharger) => {
    setSelectedChargerId(charger.id);
    flyNonceRef.current += 1;
    setFlyToRequest({
      lat: charger.lat,
      lng: charger.lng,
      zoom: 15,
      chargerId: charger.id,
      nonce: flyNonceRef.current,
    });
    // Collapse mobile bottom drawer so user sees the pin & popup clearly
    setMobileDrawerOpen(false);
  }, []);

  const handlePinSelect = useCallback((charger: MapCharger) => {
    setSelectedChargerId(charger.id);
  }, []);

  const handleRequestCharge = useCallback((charger: MapCharger) => {
    setSelectedChargerId(charger.id);
    setBookingChargerId(charger.id);
  }, []);

  const renderChargerList = () => {
    if (loadError) {
      return (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-300 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Couldn&apos;t load chargers</p>
            <p className="mt-1 text-red-300/85">{loadError}</p>
          </div>
        </div>
      );
    }

    if (filteredChargers.length === 0) {
      return (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg)]/50 p-6 text-center space-y-2">
          <div className="w-10 h-10 mx-auto rounded-xl bg-[var(--surface-subtle)] flex items-center justify-center text-[var(--fg-muted)]">
            <PlugZap className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-[var(--fg)]">
            No matching chargers
          </p>
          <p className="text-xs text-[var(--fg-muted)]">
            Try clearing filters or searching another neighborhood.
          </p>
          {(searchQuery || connectorFilter !== "All" || availableOnly) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setConnectorFilter("All");
                setAvailableOnly(false);
              }}
              className="mt-2 inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--accent-2)] hover:border-[var(--accent-2)]/50 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      );
    }

    return filteredChargers.map((charger) => {
      const isSelected = charger.id === selectedChargerId;
      const isOwnCharger = Boolean(
        currentUser && charger.host_id === currentUser.id
      );
      const isDisabled = !charger.is_available || isOwnCharger;

      return (
        <article
          key={charger.id}
          role="button"
          tabIndex={0}
          onClick={() => handleCardSelect(charger)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleCardSelect(charger);
            }
          }}
          className={`group rounded-2xl border p-3.5 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-2)] ${
            isSelected
              ? "bg-[var(--surface-subtle)]/90 border-[var(--accent-2)]/70 shadow-[0_0_24px_-8px_rgba(34,211,238,0.45)]"
              : "bg-[var(--bg)]/70 border-[var(--border)] hover:border-[var(--accent)]/60 hover:bg-[var(--surface-subtle)]/55"
          }`}
        >
          <SidebarChargerPhoto
            photoUrl={charger.photo_url}
            title={charger.title}
          />

          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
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
                  {charger.is_available ? "Available" : "Unavailable / Booked"}
                </span>

                {typeof charger.distance_km === "number" && (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-[var(--accent-2)]">
                    <Navigation className="w-2.5 h-2.5" />
                    {formatDistanceKm(charger.distance_km)}
                  </span>
                )}
              </div>

              <h3 className="mt-1.5 font-display text-sm font-bold text-[var(--fg)] truncate group-hover:text-[var(--accent-2)] transition-colors">
                {charger.title}
              </h3>

              <p className="mt-0.5 text-[11px] text-[var(--fg-muted)] flex items-start gap-1">
                <MapPin className="w-3 h-3 shrink-0 mt-0.5 opacity-80" />
                <span className="line-clamp-1">{charger.address}</span>
              </p>

              <p className="mt-1 text-[11px] text-[var(--fg-muted)]">
                Host:{" "}
                <span className="text-[var(--fg)]/90 font-medium">
                  {charger.host_name}
                </span>
              </p>
            </div>

            <div className="shrink-0 text-right">
              <div className="font-mono text-sm font-bold text-[var(--volt)]">
                ₹{charger.price_per_hour}
              </div>
              <div className="text-[10px] text-[var(--fg-muted)]">/hr</div>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[var(--border)]/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="rounded-md bg-[var(--accent-2)]/10 border border-[var(--accent-2)]/25 px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-2)]">
                {charger.connector_type}
              </span>
              <span className="rounded-md bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--fg)]">
                {charger.power_kw} kW
              </span>
            </div>

            <button
              type="button"
              disabled={isDisabled}
              onClick={(e) => {
                e.stopPropagation();
                handleRequestCharge(charger);
              }}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                isDisabled
                  ? "bg-[var(--surface)] border border-[var(--border)] text-[var(--fg-muted)] opacity-60 cursor-not-allowed"
                  : "btn-primary-gradient cursor-pointer"
              }`}
            >
              {isOwnCharger
                ? "Your Spot"
                : !charger.is_available
                  ? "Unavailable"
                  : "Request"}
            </button>
          </div>
        </article>
      );
    });
  };

  return (
    <div className="relative flex w-full h-[calc(100dvh-4rem)] overflow-hidden bg-[var(--bg)]">
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        className={`hidden lg:flex relative z-20 flex-col h-full bg-[var(--surface)]/95 border-r border-[var(--border)] backdrop-blur-md transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] shrink-0 ${
          sidebarOpen ? "w-[368px]" : "w-0 border-r-0"
        }`}
      >
        {sidebarOpen && (
          <div className="flex flex-col h-full w-[368px] overflow-hidden">
            {/* Sidebar Header */}
            <div className="px-4 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-2 shrink-0">
              <div>
                <h1 className="font-display text-base font-bold text-[var(--fg)] flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[var(--volt)] fill-current" />
                  Nearby Chargers
                </h1>
                <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                  {filteredChargers.length} listed ·{" "}
                  <span className="text-[var(--volt)] font-medium">
                    {availableCount} available
                  </span>
                  {userLocation && (
                    <span className="text-[var(--accent-2)]">
                      {" "}
                      · Sorted nearest
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Scrollable List */}
            <div
              data-lenis-prevent
              className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-2.5"
            >
              {renderChargerList()}
            </div>
          </div>
        )}

        {/* Collapse / Expand Edge Pill */}
        <button
          type="button"
          onClick={() => setSidebarOpen((prev) => !prev)}
          aria-label={sidebarOpen ? "Collapse charger list" : "Expand charger list"}
          title={sidebarOpen ? "Collapse list" : "Show nearby chargers"}
          className="hidden lg:flex absolute top-1/2 -right-7 -translate-y-1/2 z-30 w-7 h-14 items-center justify-center rounded-r-xl bg-[var(--surface)]/95 border border-l-0 border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--accent-2)] hover:bg-[var(--surface-subtle)] shadow-[6px_0_20px_rgba(0,0,0,0.45)] backdrop-blur-md transition-colors cursor-pointer"
        >
          {sidebarOpen ? (
            <ChevronLeft className="w-4 h-4" />
          ) : (
            <ChevronRight className="w-4 h-4" />
          )}
        </button>
      </aside>

      {/* Main Map Area */}
      <div className="relative flex-1 min-w-0 h-full">
        {/* Top Floating Glass Control Bar */}
        <div className="absolute top-3 inset-x-3 z-20 pointer-events-none flex flex-col gap-2 items-center lg:items-start">
          <div
            id="filters"
            className={`pointer-events-auto w-full max-w-4xl scroll-mt-20 rounded-2xl bg-[var(--surface)]/82 backdrop-blur-xl border p-2 sm:p-2.5 flex flex-col md:flex-row md:items-center gap-2 transition-all duration-300 ${
              filtersHighlighted
                ? "border-[var(--accent-2)]/85 shadow-[0_14px_36px_-12px_rgba(0,0,0,0.8),0_0_24px_-4px_rgba(34,211,238,0.45)] ring-1 ring-[var(--accent-2)]/50"
                : "border-[var(--border)] shadow-[0_14px_36px_-12px_rgba(0,0,0,0.8),0_0_0_1px_rgba(34,211,238,0.1)]"
            }`}
          >
            {/* Row 1: Search + Locate Me on mobile */}
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <div className="relative flex-1 min-w-0">
                <Search className="pointer-events-none w-4 h-4 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title, area, or host…"
                  aria-label="Search chargers by title or address"
                  className="w-full h-9 rounded-xl bg-[var(--bg)]/85 border border-[var(--border)] pl-9 pr-8 text-xs sm:text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/75 focus:outline-none focus:ring-2 focus:ring-[var(--accent-2)]/60 focus:border-[var(--accent-2)] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Mobile Locate Me icon button */}
              <button
                type="button"
                onClick={handleLocateMe}
                disabled={locating}
                title="Locate Me"
                aria-label="Locate Me and sort chargers by nearest"
                className={`md:hidden shrink-0 h-9 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  userLocation
                    ? "border-[var(--accent)]/70 bg-[var(--accent)]/15 text-[#93c5fd]"
                    : "border-[var(--border)] bg-[var(--bg)]/85 text-[var(--fg)] hover:border-[var(--accent-2)]/60"
                }`}
              >
                {locating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LocateFixed className="w-3.5 h-3.5" />
                )}
                <span className="sr-only sm:not-sr-only">Locate</span>
              </button>
            </div>

            {/* Row 2: Connector Pills + Available Only + Desktop Locate Me */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 md:pb-0">
              <div
                role="group"
                aria-label="Filter by connector type"
                className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg)]/75 border border-[var(--border)] p-0.5 shrink-0"
              >
                {CONNECTOR_FILTERS.map((type) => {
                  const active = connectorFilter === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setConnectorFilter(type)}
                      aria-pressed={active}
                      className={`h-8 px-2.5 rounded-lg text-[11px] sm:text-xs font-mono font-semibold whitespace-nowrap transition-all cursor-pointer ${
                        active
                          ? "bg-[var(--accent-2)]/18 text-[var(--accent-2)] border border-[var(--accent-2)]/40 shadow-[0_0_12px_rgba(34,211,238,0.2)]"
                          : "text-[var(--fg-muted)] hover:text-[var(--fg)] border border-transparent"
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>

              {/* Available Only Toggle */}
              <button
                type="button"
                onClick={() => setAvailableOnly((prev) => !prev)}
                aria-pressed={availableOnly}
                className={`shrink-0 h-9 px-2.5 sm:px-3 rounded-xl border text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                  availableOnly
                    ? "border-[var(--volt)]/55 bg-[var(--volt)]/14 text-[var(--volt)] shadow-[0_0_14px_rgba(163,230,53,0.18)]"
                    : "border-[var(--border)] bg-[var(--bg)]/85 text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent)]/50"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    availableOnly
                      ? "bg-[var(--volt)] shadow-[0_0_6px_var(--volt)]"
                      : "bg-slate-500"
                  }`}
                />
                Available Only
              </button>

              {/* Desktop Locate Me Button */}
              <button
                type="button"
                onClick={handleLocateMe}
                disabled={locating}
                className={`hidden md:inline-flex shrink-0 h-9 px-3 rounded-xl border text-xs font-semibold items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                  userLocation
                    ? "border-[var(--accent)]/70 bg-[var(--accent)]/18 text-[#93c5fd] shadow-[0_0_14px_rgba(59,130,246,0.28)]"
                    : "border-[var(--border)] bg-[var(--bg)]/85 text-[var(--fg)] hover:border-[var(--accent-2)]/60 hover:text-[var(--accent-2)]"
                }`}
              >
                {locating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LocateFixed className="w-3.5 h-3.5" />
                )}
                {locating ? "Locating…" : "Locate Me"}
              </button>
            </div>
          </div>

          {/* Geolocation Error Toast */}
          <AnimatePresence>
            {geoError && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-amber-500/35 bg-[var(--surface)]/92 backdrop-blur-md px-3 py-1.5 text-[11px] text-amber-200 shadow-lg"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{geoError}</span>
                <button
                  type="button"
                  onClick={() => setGeoError(null)}
                  aria-label="Dismiss error"
                  className="ml-1 text-amber-200/70 hover:text-amber-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Interactive Leaflet Map Canvas */}
        <ChargerLeafletMap
          chargers={filteredChargers}
          userLocation={userLocation}
          currentUserId={currentUser?.id ?? null}
          selectedChargerId={selectedChargerId}
          flyToRequest={flyToRequest}
          onSelectCharger={handlePinSelect}
          onRequestCharge={handleRequestCharge}
        />

        {/* Mobile Bottom Drawer (375px optimized) */}
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 pointer-events-none flex flex-col">
          <motion.div
            initial={false}
            animate={{
              y: 0,
            }}
            className="pointer-events-auto bg-[var(--surface)]/96 backdrop-blur-xl border-t border-[var(--border)] rounded-t-2xl shadow-[0_-14px_40px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden"
          >
            {/* Peek Handle / Toggle Bar */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen((prev) => !prev)}
              aria-expanded={mobileDrawerOpen}
              className="w-full px-4 py-3 flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <span className="w-10 h-1 rounded-full bg-[var(--border)]" />
              <div className="w-full flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[var(--volt)] fill-current" />
                  <span className="font-display text-sm font-bold text-[var(--fg)]">
                    {filteredChargers.length} Nearby{" "}
                    {filteredChargers.length === 1 ? "Charger" : "Chargers"}
                  </span>
                  <span className="rounded-full bg-[var(--volt)]/12 border border-[var(--volt)]/35 px-2 py-0.5 text-[10px] font-semibold text-[var(--volt)]">
                    {availableCount} live
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-2)]">
                  {mobileDrawerOpen ? (
                    <>
                      Map <ChevronDown className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      List <ChevronUp className="w-4 h-4" />
                    </>
                  )}
                </span>
              </div>
            </button>

            {/* Expandable Mobile List */}
            <AnimatePresence initial={false}>
              {mobileDrawerOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "56dvh", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  data-lenis-prevent
                  className="overflow-y-auto px-3.5 pb-5 space-y-2.5 border-t border-[var(--border)]/70 pt-3"
                >
                  {renderChargerList()}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>

      {/* Live Booking Request Slide-Over Drawer */}
      <BookingDrawer
        charger={bookingCharger}
        currentUser={currentUser}
        onClose={() => setBookingChargerId(null)}
      />
    </div>
  );
}
