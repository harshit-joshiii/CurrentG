"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  LocateFixed,
  MapPin,
  PlugZap,
  Plus,
  Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { ConnectorType } from "@/lib/types/charger";

export type { ConnectorType };

export type HostCharger = {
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
  created_at?: string;
};

type HostChargersPanelProps = {
  userId: string;
  initialChargers: HostCharger[];
  initialLoadError?: string | null;
};

const CONNECTOR_TYPES: ConnectorType[] = ["15A", "Type-2", "CCS2"];

export function HostChargersPanel({
  userId,
  initialChargers,
  initialLoadError = null,
}: HostChargersPanelProps) {
  const [chargers, setChargers] = useState<HostCharger[]>(initialChargers);
  const [title, setTitle] = useState("");
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [connectorType, setConnectorType] = useState<ConnectorType>("Type-2");
  const [powerKw, setPowerKw] = useState("7.4");
  const [pricePerHour, setPricePerHour] = useState("150");

  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(initialLoadError);

  function handleUseMyLocation() {
    setGeoError(null);

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError("Geolocation is not supported by your browser.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(6));
        setLongitude(position.coords.longitude.toFixed(6));
        setLocating(false);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError(
            "Location permission denied. Please allow access or enter coordinates manually."
          );
        } else {
          setGeoError("Unable to detect your location. Please enter coordinates manually.");
        }
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const trimmedTitle = title.trim();
    const trimmedAddress = address.trim();
    const trimmedLat = latitude.trim();
    const trimmedLng = longitude.trim();
    const parsedLat = parseFloat(trimmedLat);
    const parsedLng = parseFloat(trimmedLng);
    const parsedPower = parseFloat(powerKw.trim());
    const trimmedPrice = pricePerHour.trim();
    const parsedPrice = Math.round(Number(trimmedPrice));

    if (!trimmedTitle || !trimmedAddress) {
      setFormError("Please provide both a charger title and address.");
      return;
    }

    if (
      !trimmedLat ||
      !trimmedLng ||
      !Number.isFinite(parsedLat) ||
      !Number.isFinite(Number(trimmedLat)) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      !Number.isFinite(parsedLng) ||
      !Number.isFinite(Number(trimmedLng)) ||
      parsedLng < -180 ||
      parsedLng > 180
    ) {
      setFormError("Please enter valid latitude (-90 to 90) and longitude (-180 to 180) coordinates.");
      return;
    }

    if (!CONNECTOR_TYPES.includes(connectorType)) {
      setFormError("Please select a valid connector type (15A, Type-2, or CCS2).");
      return;
    }

    if (!Number.isFinite(parsedPower) || parsedPower <= 0) {
      setFormError("Power (kW) must be greater than 0.");
      return;
    }

    if (!trimmedPrice || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFormError("Price per hour must be 0 or greater.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("chargers")
        .insert({
          host_id: userId,
          title: trimmedTitle,
          address: trimmedAddress,
          lat: parsedLat,
          lng: parsedLng,
          connector_type: connectorType,
          power_kw: parsedPower,
          price_per_hour: parsedPrice,
          is_available: true,
        })
        .select("*")
        .single();

      if (error) {
        setFormError(error.message);
        return;
      }

      if (data) {
        setChargers((prev) => [data as HostCharger, ...prev]);
      }

      setTitle("");
      setAddress("");
      setLatitude("");
      setLongitude("");
      setConnectorType("Type-2");
      setPowerKw("7.4");
      setPricePerHour("150");
      setListError(null);
      setFormSuccess("Charger listed successfully and marked as Available.");
    } catch {
      setFormError("Failed to list your charger. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleAvailability(charger: HostCharger) {
    setListError(null);
    setTogglingId(charger.id);
    const nextValue = !charger.is_available;

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("chargers")
        .update({ is_available: nextValue })
        .eq("id", charger.id)
        .eq("host_id", userId);

      if (error) {
        setListError(error.message);
        return;
      }

      setChargers((prev) =>
        prev.map((item) =>
          item.id === charger.id ? { ...item, is_available: nextValue } : item
        )
      );
    } catch {
      setListError("Failed to update charger availability. Please try again.");
    } finally {
      setTogglingId(null);
    }
  }

  const availableCount = chargers.filter((c) => c.is_available).length;

  return (
    <div className="space-y-8">
      {/* List Your Charger Form */}
      <section className="surface-card rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl accent-chip flex items-center justify-center shrink-0">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[var(--fg)]">
                List Your Charger
              </h2>
              <p className="text-sm text-[var(--fg-muted)]">
                Add your home or commercial socket so nearby EV drivers can book it.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="charger-title"
                className="block text-sm font-medium text-[var(--fg)]"
              >
                Title
              </label>
              <input
                id="charger-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Indiranagar Driveway Type-2"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] dark:bg-[var(--surface-subtle)]/60 px-3.5 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-[var(--accent)] transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="charger-address"
                className="block text-sm font-medium text-[var(--fg)]"
              >
                Address
              </label>
              <input
                id="charger-address"
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street, neighborhood, city"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] dark:bg-[var(--surface-subtle)]/60 px-3.5 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-[var(--accent)] transition-colors"
              />
            </div>
          </div>

          {/* Coordinates + Geolocation */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-[var(--fg)]">
                Coordinates
              </span>
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={locating}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] dark:bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)]/60 hover-accent-label transition-colors disabled:opacity-60 cursor-pointer"
              >
                {locating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LocateFixed className="w-3.5 h-3.5" />
                )}
                {locating ? "Detecting location…" : "Use My Current Location"}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="charger-latitude"
                  className="block text-xs font-medium text-[var(--fg-muted)]"
                >
                  Latitude
                </label>
                <input
                  id="charger-latitude"
                  type="number"
                  step="any"
                  required
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="12.971599"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] dark:bg-[var(--surface-subtle)]/60 px-3.5 py-2.5 text-sm font-mono text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-[var(--accent)] transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="charger-longitude"
                  className="block text-xs font-medium text-[var(--fg-muted)]"
                >
                  Longitude
                </label>
                <input
                  id="charger-longitude"
                  type="number"
                  step="any"
                  required
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="77.594566"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] dark:bg-[var(--surface-subtle)]/60 px-3.5 py-2.5 text-sm font-mono text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-[var(--accent)] transition-colors"
                />
              </div>
            </div>

            {geoError && (
              <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{geoError}</span>
              </p>
            )}
          </div>

          {/* Connector, Power, Price */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="connector-type"
                className="block text-sm font-medium text-[var(--fg)]"
              >
                Connector Type
              </label>
              <select
                id="connector-type"
                value={connectorType}
                onChange={(e) =>
                  setConnectorType(e.target.value as ConnectorType)
                }
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] dark:bg-[var(--surface-subtle)]/60 px-3.5 py-2.5 text-sm text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-[var(--accent)] transition-colors"
              >
                {CONNECTOR_TYPES.map((type) => (
                  <option
                    key={type}
                    value={type}
                    className="bg-[var(--surface)] text-[var(--fg)]"
                  >
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="power-kw"
                className="block text-sm font-medium text-[var(--fg)]"
              >
                Power (kW)
              </label>
              <input
                id="power-kw"
                type="number"
                step="0.1"
                min="0.5"
                required
                value={powerKw}
                onChange={(e) => setPowerKw(e.target.value)}
                placeholder="7.4"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] dark:bg-[var(--surface-subtle)]/60 px-3.5 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-[var(--accent)] transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="price-per-hour"
                className="block text-sm font-medium text-[var(--fg)]"
              >
                Price per Hour (₹)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-[var(--fg-muted)]">
                  ₹
                </span>
                <input
                  id="price-per-hour"
                  type="number"
                  step="1"
                  min="0"
                  required
                  value={pricePerHour}
                  onChange={(e) => setPricePerHour(e.target.value)}
                  placeholder="150"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] dark:bg-[var(--surface-subtle)]/60 pl-8 pr-3.5 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-[var(--accent)] transition-colors"
                />
              </div>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>{formError}</p>
            </div>
          )}

          {formSuccess && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-800 dark:text-emerald-200"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
              <p>{formSuccess}</p>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary-gradient w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Publishing…
                </>
              ) : (
                <>
                  <PlugZap className="w-4 h-4" />
                  List Charger
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Host's Listed Chargers */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-[var(--fg)]">
              Your Chargers
            </h2>
            <p className="text-sm text-[var(--fg-muted)]">
              {chargers.length === 0
                ? "You haven't listed any chargers yet."
                : `${availableCount} of ${chargers.length} available for booking`}
            </p>
          </div>
        </div>

        {listError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <p>{listError}</p>
          </div>
        )}

        {chargers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/60 dark:bg-[var(--surface)]/40 p-8 text-center">
            <div className="w-10 h-10 rounded-xl bg-[var(--surface-subtle)] flex items-center justify-center mx-auto mb-3 text-[var(--fg-muted)]">
              <Zap className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-[var(--fg)]">
              No chargers listed yet
            </p>
            <p className="mt-1 text-xs text-[var(--fg-muted)]">
              Use the form above to publish your first EV charging spot.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {chargers.map((charger) => {
              const isUpdating = togglingId === charger.id;
              return (
                <article
                  key={charger.id}
                  className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-[var(--fg)] truncate">
                          {charger.title}
                        </h3>
                        <p className="mt-1 text-xs text-[var(--fg-muted)] flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span className="line-clamp-2">{charger.address}</span>
                        </p>
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium border ${
                          charger.is_available
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)]"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            charger.is_available
                              ? "bg-emerald-500 dark:bg-emerald-400"
                              : "bg-[var(--fg-muted)]"
                          }`}
                        />
                        {charger.is_available ? "Available" : "Unavailable"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] px-2.5 py-1 font-medium text-[var(--fg)]">
                        {charger.connector_type}
                      </span>
                      <span className="rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] px-2.5 py-1 font-medium text-[var(--fg)]">
                        {charger.power_kw} kW
                      </span>
                      <span className="rounded-lg accent-chip px-2.5 py-1 font-semibold">
                        ₹{charger.price_per_hour}/hr
                      </span>
                    </div>

                    <p className="text-[11px] font-mono text-[var(--fg-muted)]">
                      {Number(charger.lat).toFixed(5)},{" "}
                      {Number(charger.lng).toFixed(5)}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[var(--fg-muted)]">
                      Booking status
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleAvailability(charger)}
                      disabled={isUpdating}
                      aria-pressed={charger.is_available}
                      className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors disabled:opacity-60 cursor-pointer ${
                        charger.is_available
                          ? "border-[var(--border)] bg-[var(--bg)] dark:bg-[var(--surface-subtle)] text-[var(--fg)] hover:border-amber-500/40 hover:text-amber-700 dark:hover:text-amber-300"
                          : "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15"
                      }`}
                    >
                      {isUpdating && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      )}
                      {charger.is_available
                        ? "Mark Unavailable"
                        : "Mark Available"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
