"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import L from "leaflet";
import {
  escapeHtml,
  formatDistanceKm,
  type GeoCoords,
  type MapCharger,
} from "@/lib/types/charger";

export interface FlyToRequest {
  lat: number;
  lng: number;
  zoom?: number;
  chargerId?: string;
  nonce: number;
}

interface ChargerLeafletMapProps {
  chargers: MapCharger[];
  userLocation: GeoCoords | null;
  currentUserId: string | null;
  selectedChargerId: string | null;
  flyToRequest: FlyToRequest | null;
  onSelectCharger: (charger: MapCharger) => void;
  onRequestCharge: (charger: MapCharger) => void;
}

const DEFAULT_CENTER: [number, number] = [12.9716, 77.5946]; // Bengaluru default
const DEFAULT_ZOOM = 12;

function createChargerPinIcon(charger: MapCharger, isSelected: boolean): L.DivIcon {
  const statusClass = charger.is_available
    ? "cg-pin-available"
    : "cg-pin-unavailable";
  const selectedClass = isSelected ? "is-selected" : "";
  const safeConnector = escapeHtml(charger.connector_type);

  const html = `
    <div class="cg-pin-wrap ${statusClass} ${selectedClass}" aria-label="${escapeHtml(charger.title)}">
      ${charger.is_available ? '<span class="cg-pin-pulse" aria-hidden="true"></span>' : ""}
      <div class="cg-pin-badge">
        <span class="cg-pin-dot" aria-hidden="true"></span>
        <span>${safeConnector}</span>
      </div>
      <div class="cg-pin-stem" aria-hidden="true"></div>
      <div class="cg-pin-anchor" aria-hidden="true"></div>
    </div>
  `;

  return L.divIcon({
    className: "cg-pin-icon",
    html,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    popupAnchor: [0, -44],
  });
}

function createUserBeaconIcon(): L.DivIcon {
  return L.divIcon({
    className: "cg-user-icon",
    html: `
      <div class="cg-user-wrap" aria-label="Your current location">
        <span class="cg-user-pulse" aria-hidden="true"></span>
        <span class="cg-user-dot" aria-hidden="true"></span>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function buildPopupHtml(
  charger: MapCharger,
  isOwnCharger: boolean
): string {
  const isDisabled = !charger.is_available || isOwnCharger;
  const buttonLabel = isOwnCharger
    ? "Your Charger"
    : !charger.is_available
      ? "Unavailable / Booked"
      : "Request Charge";

  const statusBadge = charger.is_available
    ? `<span style="display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:9999px;font-size:11px;font-weight:600;color:#bef264;background:rgba(163,230,53,0.12);border:1px solid rgba(163,230,53,0.38);">
         <span style="width:6px;height:6px;border-radius:9999px;background:#A3E635;box-shadow:0 0 6px #A3E635;"></span>
         Available
       </span>`
    : `<span style="display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:9999px;font-size:11px;font-weight:600;color:#94a3b8;background:rgba(100,116,139,0.16);border:1px solid rgba(100,116,139,0.35);">
         <span style="width:6px;height:6px;border-radius:9999px;background:#64748b;"></span>
         Unavailable / Booked
       </span>`;

  const distanceChip =
    typeof charger.distance_km === "number" && Number.isFinite(charger.distance_km)
      ? `<span style="display:inline-flex;align-items:center;gap:4px;font-family:var(--font-mono);font-size:11px;color:#22D3EE;background:rgba(34,211,238,0.1);border:1px solid rgba(34,211,238,0.28);padding:2px 7px;border-radius:6px;">
           ${escapeHtml(formatDistanceKm(charger.distance_km))} away
         </span>`
      : "";

  const safePhotoUrl =
    typeof charger.photo_url === "string" &&
    /^https?:\/\//i.test(charger.photo_url.trim())
      ? charger.photo_url.trim()
      : null;

  const photoBanner = safePhotoUrl
    ? `<img src="${escapeHtml(safePhotoUrl)}" alt="${escapeHtml(charger.title)}" onerror="this.style.display='none'" style="display:block;width:100%;height:128px;object-fit:cover;border-radius:15px 15px 0 0;border-bottom:1px solid #1F2D4A;background:#060A14;" />`
    : "";

  const btnStyle = isDisabled
    ? "width:100%;margin-top:12px;padding:9px 12px;border-radius:10px;font-size:12px;font-weight:600;background:#152038;color:#64748b;border:1px solid #1F2D4A;cursor:not-allowed;"
    : "width:100%;margin-top:12px;padding:9px 12px;border-radius:10px;font-size:12px;font-weight:600;color:#ffffff;border:1px solid rgba(34,211,238,0.35);background:linear-gradient(135deg,#2563eb 0%,#0891b2 100%);box-shadow:0 8px 20px -6px rgba(34,211,238,0.45);cursor:pointer;";

  return `
    <div style="font-family:var(--font-sans);overflow:hidden;border-radius:15px;">
      ${photoBanner}
      <div style="padding:14px 14px 13px 14px;">
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-right:26px;margin-bottom:8px;">
        ${statusBadge}
        ${distanceChip}
      </div>

      <h3 style="margin:0;font-family:var(--font-display);font-size:15px;font-weight:700;line-height:1.25;color:#F1F5FF;">
        ${escapeHtml(charger.title)}
      </h3>

      <p style="margin:4px 0 0 0;font-size:12px;color:#93A5C6;">
        Hosted by <span style="color:#E2E8F0;font-weight:500;">${escapeHtml(charger.host_name)}</span>
      </p>

      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:10px;">
        <span style="padding:3px 8px;border-radius:7px;font-size:11px;font-weight:600;font-family:var(--font-mono);color:#22D3EE;background:rgba(34,211,238,0.12);border:1px solid rgba(34,211,238,0.28);">
          ${escapeHtml(charger.connector_type)}
        </span>
        <span style="padding:3px 8px;border-radius:7px;font-size:11px;font-weight:600;font-family:var(--font-mono);color:#F1F5FF;background:#152038;border:1px solid #1F2D4A;">
          ${escapeHtml(String(charger.power_kw))} kW
        </span>
        <span style="margin-left:auto;font-family:var(--font-mono);font-size:13px;font-weight:700;color:#A3E635;">
          ₹${escapeHtml(String(charger.price_per_hour))}<span style="font-size:10px;font-weight:500;color:#93A5C6;">/hr</span>
        </span>
      </div>

      <button
        type="button"
        data-cg-request-id="${escapeHtml(charger.id)}"
        ${isDisabled ? "disabled" : ""}
        style="${btnStyle}"
      >
        ${escapeHtml(buttonLabel)}
      </button>
      </div>
    </div>
  `;
}

export default function ChargerLeafletMap({
  chargers,
  userLocation,
  currentUserId,
  selectedChargerId,
  flyToRequest,
  onSelectCharger,
  onRequestCharge,
}: ChargerLeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const markersByIdRef = useRef<Map<string, L.Marker>>(new Map());
  const userMarkerRef = useRef<L.Marker | null>(null);
  const hasFittedInitialBoundsRef = useRef(false);

  const chargersRef = useRef<MapCharger[]>(chargers);
  const selectedChargerIdRef = useRef<string | null>(selectedChargerId);
  const onSelectRef = useRef(onSelectCharger);
  const onRequestRef = useRef(onRequestCharge);

  useEffect(() => {
    chargersRef.current = chargers;
  }, [chargers]);

  useEffect(() => {
    selectedChargerIdRef.current = selectedChargerId;
  }, [selectedChargerId]);

  useEffect(() => {
    onSelectRef.current = onSelectCharger;
  }, [onSelectCharger]);

  useEffect(() => {
    onRequestRef.current = onRequestCharge;
  }, [onRequestCharge]);

  // 1. Initialize raw Leaflet map once with full cleanup (React 19 StrictMode safe)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: false,
      preferCanvas: true,
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);

   const cartoKey = process.env.NEXT_PUBLIC_CARTO_API_KEY?.trim();

// Quick sanity check in browser console — remove once tiles load
console.log("CARTO key loaded:", Boolean(cartoKey));

L.tileLayer(
  `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=${cartoKey}`,
  {
    attribution: "&copy; OpenStreetMap contributors, &copy; CARTO",
    subdomains: "abcd",
    maxZoom: 20,
  }
).addTo(map);

    const markerLayer = L.layerGroup().addTo(map);
    markerLayerRef.current = markerLayer;
    mapRef.current = map;

    const markersById = markersByIdRef.current;

    // Delegate popup button clicks on the popup container so live setPopupContent updates stay clickable
    const handlePopupOpen = (event: L.PopupEvent) => {
      const popupEl = event.popup.getElement();
      if (!popupEl) return;

      popupEl.onclick = (e) => {
        const target = e.target as HTMLElement | null;
        const btn = target?.closest<HTMLButtonElement>("[data-cg-request-id]");
        if (!btn || btn.disabled) return;
        e.preventDefault();
        e.stopPropagation();
        const targetId = btn.getAttribute("data-cg-request-id");
        if (!targetId) return;
        const found = chargersRef.current.find((c) => c.id === targetId);
        if (found && found.is_available) {
          onRequestRef.current(found);
        }
      };
    };

    map.on("popupopen", handlePopupOpen);

    // ResizeObserver keeps Leaflet tiles aligned when sidebar collapses/expands
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      map.off("popupopen", handlePopupOpen);
      userMarkerRef.current = null;
      markersById.clear();
      markerLayerRef.current = null;
      map.remove();
      mapRef.current = null;
      hasFittedInitialBoundsRef.current = false;
    };
  }, []);

  // 2. Sync charger markers & popups in place so live availability updates never close open popups
  useEffect(() => {
    const map = mapRef.current;
    const layer = markerLayerRef.current;
    if (!map || !layer) return;

    const markersById = markersByIdRef.current;
    const nextIds = new Set<string>();
    const validPoints: [number, number][] = [];

    for (const charger of chargers) {
      if (
        !Number.isFinite(charger.lat) ||
        !Number.isFinite(charger.lng)
      ) {
        continue;
      }

      nextIds.add(charger.id);
      const latLng: [number, number] = [charger.lat, charger.lng];
      validPoints.push(latLng);

      const isSelected = charger.id === selectedChargerIdRef.current;
      const isOwnCharger = Boolean(
        currentUserId && charger.host_id === currentUserId
      );
      const nextIcon = createChargerPinIcon(charger, isSelected);
      const nextZIndex = isSelected ? 600 : charger.is_available ? 200 : 0;
      const nextPopupHtml = buildPopupHtml(charger, isOwnCharger);

      const existing = markersById.get(charger.id);
      if (existing) {
        existing.setLatLng(latLng);
        existing.setIcon(nextIcon);
        existing.setZIndexOffset(nextZIndex);
        existing.setPopupContent(nextPopupHtml);
        existing.off("click");
        existing.on("click", () => {
          onSelectRef.current(charger);
        });
      } else {
        const marker = L.marker(latLng, {
          icon: nextIcon,
          zIndexOffset: nextZIndex,
        });

        marker.bindPopup(nextPopupHtml, {
          maxWidth: 300,
          minWidth: 248,
          autoPan: true,
          autoPanPaddingTopLeft: [24, 112],
          autoPanPaddingBottomRight: [24, 88],
          offset: [0, 0],
        });

        marker.on("click", () => {
          onSelectRef.current(charger);
        });

        marker.addTo(layer);
        markersById.set(charger.id, marker);
      }
    }

    // Remove markers no longer in the filtered list
    for (const [id, marker] of markersById.entries()) {
      if (!nextIds.has(id)) {
        layer.removeLayer(marker);
        markersById.delete(id);
      }
    }

    // Fit bounds once on first load when valid chargers exist
    if (!hasFittedInitialBoundsRef.current && validPoints.length > 0) {
      hasFittedInitialBoundsRef.current = true;
      if (validPoints.length === 1) {
        map.setView(validPoints[0], 14, { animate: false });
      } else {
        const bounds = L.latLngBounds(validPoints);
        map.fitBounds(bounds, {
          paddingTopLeft: [48, 120],
          paddingBottomRight: [48, 84],
          maxZoom: 14,
          animate: false,
        });
      }
    }
  }, [chargers, currentUserId]);

  // 2b. Update selected marker icon/z-index in place so open popups never close
  useEffect(() => {
    const markersById = markersByIdRef.current;
    for (const charger of chargersRef.current) {
      const marker = markersById.get(charger.id);
      if (!marker) continue;
      const isSelected = charger.id === selectedChargerId;
      marker.setIcon(createChargerPinIcon(charger, isSelected));
      marker.setZIndexOffset(isSelected ? 600 : charger.is_available ? 200 : 0);
    }
  }, [selectedChargerId]);

  // 3. Sync user location pulsing blue beacon
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!userLocation) {
      if (userMarkerRef.current) {
        userMarkerRef.current.remove();
        userMarkerRef.current = null;
      }
      return;
    }

    if (userMarkerRef.current) {
      userMarkerRef.current.setLatLng([userLocation.lat, userLocation.lng]);
    } else {
      userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], {
        icon: createUserBeaconIcon(),
        interactive: false,
        zIndexOffset: 1000,
      }).addTo(map);
    }
  }, [userLocation]);

  // 4. Smoothly fly to selected charger or user location
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyToRequest) return;

    const targetZoom = flyToRequest.zoom ?? Math.max(map.getZoom(), 14);
    map.flyTo([flyToRequest.lat, flyToRequest.lng], targetZoom, {
      duration: 0.9,
      easeLinearity: 0.25,
    });

    if (flyToRequest.chargerId) {
      const targetId = flyToRequest.chargerId;
      const openPopupAfterFly = () => {
        const marker = markersByIdRef.current.get(targetId);
        if (marker) {
          marker.openPopup();
        }
      };

      const timer = window.setTimeout(openPopupAfterFly, 350);
      return () => window.clearTimeout(timer);
    }
  }, [flyToRequest]);

  return (
    <div
      ref={containerRef}
      data-lenis-prevent
      className="w-full h-full bg-[var(--bg)]"
      aria-label="Interactive EV charger discovery map"
    />
  );
}
