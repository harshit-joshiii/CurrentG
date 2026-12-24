"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  Loader2,
  LocateFixed,
  Lock,
  Save,
  X,
} from "lucide-react";
import { ChargerPhotoField } from "@/components/ChargerPhotoField";
import {
  removeChargerPhotoByPath,
  removeChargerPhotoByUrl,
  uploadChargerPhoto,
} from "@/lib/chargerStorage";
import { createClient } from "@/lib/supabase/client";
import type { ConnectorType } from "@/lib/types/charger";

export type EditableHostCharger = {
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
};

const CONNECTOR_TYPES: ConnectorType[] = ["15A", "Type-2", "CCS2"];

interface EditChargerModalProps {
  charger: EditableHostCharger | null;
  userId: string;
  onClose: () => void;
  onSaved: (updated: EditableHostCharger) => void;
}

export function EditChargerModal({
  charger,
  userId,
  onClose,
  onSaved,
}: EditChargerModalProps) {
  useEffect(() => {
    if (!charger) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [charger, onClose]);

  return (
    <AnimatePresence>
      {charger && (
        <div
          key="edit-charger-modal-overlay"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-charger-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#060A14]/80 backdrop-blur-sm"
          />

          <EditChargerModalForm
            key={charger.id}
            charger={charger}
            userId={userId}
            onClose={onClose}
            onSaved={onSaved}
          />
        </div>
      )}
    </AnimatePresence>
  );
}

function EditChargerModalForm({
  charger,
  userId,
  onClose,
  onSaved,
}: {
  charger: EditableHostCharger;
  userId: string;
  onClose: () => void;
  onSaved: (updated: EditableHostCharger) => void;
}) {
  const [title, setTitle] = useState(charger.title);
  const [address, setAddress] = useState(charger.address);
  const [latitude, setLatitude] = useState(String(charger.lat));
  const [longitude, setLongitude] = useState(String(charger.lng));
  const [connectorType, setConnectorType] = useState<ConnectorType>(
    charger.connector_type
  );
  const [powerKw, setPowerKw] = useState(String(charger.power_kw));
  const [pricePerHour, setPricePerHour] = useState(
    String(charger.price_per_hour)
  );

  const [existingPhotoUrl, setExistingPhotoUrl] = useState<string | null>(
    charger.photo_url ?? null
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [hostPhone, setHostPhone] = useState("");
  const [accessNotes, setAccessNotes] = useState("");
  const [loadingAccess, setLoadingAccess] = useState(true);
  const [accessLoadError, setAccessLoadError] = useState<string | null>(null);

  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Clean up local object URL preview on unmount
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  // Load private access details for this charger
  useEffect(() => {
    let active = true;
    const supabase = createClient();

    async function loadAccessDetails() {
      try {
        const { data, error } = await supabase
          .from("charger_access_details")
          .select("host_phone, access_notes")
          .eq("charger_id", charger.id)
          .maybeSingle();

        if (!active) return;

        if (error) {
          setAccessLoadError(error.message);
        } else if (data) {
          const row = data as {
            host_phone?: string | null;
            access_notes?: string | null;
          };
          setHostPhone(row.host_phone ?? "");
          setAccessNotes(row.access_notes ?? "");
        }
      } catch (err) {
        if (!active) return;
        setAccessLoadError(
          err instanceof Error
            ? err.message
            : "Could not load private access instructions."
        );
      } finally {
        if (active) setLoadingAccess(false);
      }
    }

    void loadAccessDetails();

    return () => {
      active = false;
    };
  }, [charger.id]);

  function handleSelectFile(file: File | null) {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    if (!file) {
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }

    const nextPreview = URL.createObjectURL(file);
    previewUrlRef.current = nextPreview;
    setSelectedFile(file);
    setPreviewUrl(nextPreview);
  }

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
          setGeoError(
            "Unable to detect your location. Please enter coordinates manually."
          );
        }
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaveError(null);
    setPhotoError(null);

    const trimmedTitle = title.trim();
    const trimmedAddress = address.trim();
    const trimmedLat = latitude.trim();
    const trimmedLng = longitude.trim();
    const parsedLat = parseFloat(trimmedLat);
    const parsedLng = parseFloat(trimmedLng);
    const parsedPower = parseFloat(powerKw.trim());
    const trimmedPrice = pricePerHour.trim();
    const parsedPrice = Math.round(Number(trimmedPrice));
    const trimmedHostPhone = hostPhone.trim();
    const trimmedAccessNotes = accessNotes.trim();

    if (!trimmedTitle || !trimmedAddress) {
      setSaveError("Please provide both a charger title and address.");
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
      setSaveError(
        "Please enter valid latitude (-90 to 90) and longitude (-180 to 180) coordinates."
      );
      return;
    }

    if (!CONNECTOR_TYPES.includes(connectorType)) {
      setSaveError(
        "Please select a valid connector type (15A, Type-2, or CCS2)."
      );
      return;
    }

    if (!Number.isFinite(parsedPower) || parsedPower <= 0) {
      setSaveError("Power (kW) must be greater than 0.");
      return;
    }

    if (!trimmedPrice || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setSaveError("Price per hour must be 0 or greater.");
      return;
    }

    setSaving(true);
    const supabase = createClient();
    let uploadedPath: string | null = null;
    const originalPhotoUrl = charger.photo_url ?? null;

    try {
      let nextPhotoUrl: string | null = existingPhotoUrl;

      if (selectedFile) {
        const uploadResult = await uploadChargerPhoto(
          supabase,
          userId,
          selectedFile
        );
        if (uploadResult.error || !uploadResult.publicUrl) {
          setPhotoError(uploadResult.error ?? "Photo upload failed.");
          setSaveError(
            uploadResult.error ?? "Failed to upload the new charger photo."
          );
          return;
        }
        nextPhotoUrl = uploadResult.publicUrl;
        uploadedPath = uploadResult.path;
      }

      const { data: updatedCharger, error: updateError } = await supabase
        .from("chargers")
        .update({
          title: trimmedTitle,
          address: trimmedAddress,
          lat: parsedLat,
          lng: parsedLng,
          connector_type: connectorType,
          power_kw: parsedPower,
          price_per_hour: parsedPrice,
          photo_url: nextPhotoUrl,
        })
        .eq("id", charger.id)
        .eq("host_id", userId)
        .select("*")
        .single();

      if (updateError) {
        if (uploadedPath) {
          await removeChargerPhotoByPath(supabase, uploadedPath);
        }
        setSaveError(updateError.message);
        return;
      }

      // If old photo was replaced or removed, clean it up from storage
      if (originalPhotoUrl && originalPhotoUrl !== nextPhotoUrl) {
        const { error: cleanupError } = await removeChargerPhotoByUrl(
          supabase,
          originalPhotoUrl
        );
        if (cleanupError) {
          console.warn("Could not remove previous charger photo:", cleanupError);
        }
      }

      const normalizedUpdated = (updatedCharger ?? {
        ...charger,
        title: trimmedTitle,
        address: trimmedAddress,
        lat: parsedLat,
        lng: parsedLng,
        connector_type: connectorType,
        power_kw: parsedPower,
        price_per_hour: parsedPrice,
        photo_url: nextPhotoUrl,
      }) as EditableHostCharger;

      // Refresh parent state immediately for saved charger details
      onSaved(normalizedUpdated);

      // Update private access details
      const { error: accessError } = await supabase
        .from("charger_access_details")
        .upsert(
          {
            charger_id: charger.id,
            host_phone: trimmedHostPhone || null,
            access_notes: trimmedAccessNotes || null,
          },
          { onConflict: "charger_id" }
        );

      if (accessError) {
        setSaveError(
          `Charger details updated, but private contact/parking notes failed to save: ${accessError.message}`
        );
        return;
      }

      onClose();
    } catch (err) {
      if (uploadedPath) {
        await removeChargerPhotoByPath(supabase, uploadedPath);
      }
      setSaveError(
        err instanceof Error
          ? err.message
          : "Failed to save changes. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 10 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      data-lenis-prevent
      className="relative z-10 w-full max-w-2xl max-h-[90dvh] rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_24px_64px_-16px_rgba(0,0,0,0.88),0_0_0_1px_rgba(34,211,238,0.14)] flex flex-col overflow-hidden"
    >
      {/* Modal Header */}
      <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[var(--border)] bg-[var(--surface)]/95 shrink-0">
        <div className="min-w-0">
          <h2
            id="edit-charger-modal-title"
            className="font-display text-lg font-bold text-[var(--fg)] truncate"
          >
            Edit Charger
          </h2>
          <p className="mt-0.5 text-xs text-[var(--fg-muted)] truncate">
            Update listing details, photo, and private access notes for{" "}
            <span className="text-[var(--fg)]/90">{charger.title}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          aria-label="Close edit modal"
          className="p-2 rounded-lg border border-[var(--border)] bg-[var(--bg)]/60 text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent-2)]/50 transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Modal Form Body */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col min-h-0 flex-1 overflow-hidden"
      >
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {/* Charger Photo */}
          <ChargerPhotoField
            id={`edit-charger-photo-${charger.id}`}
            selectedFile={selectedFile}
            previewUrl={previewUrl}
            existingPhotoUrl={existingPhotoUrl}
            disabled={saving}
            error={photoError}
            onSelectFile={handleSelectFile}
            onRemoveExistingPhoto={
              existingPhotoUrl ? () => setExistingPhotoUrl(null) : undefined
            }
            onError={setPhotoError}
          />

          {/* Title & Address */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="edit-charger-title"
                className="block text-sm font-medium text-[var(--fg)]"
              >
                Title
              </label>
              <input
                id="edit-charger-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--accent-2)] focus:border-[var(--accent-2)] transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="edit-charger-address"
                className="block text-sm font-medium text-[var(--fg)]"
              >
                Address
              </label>
              <input
                id="edit-charger-address"
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--accent-2)] focus:border-[var(--accent-2)] transition-colors"
              />
            </div>
          </div>

          {/* Coordinates */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-[var(--fg)]">
                Coordinates
              </span>
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={locating || saving}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent-2)]/60 hover:text-[var(--accent-2)] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {locating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LocateFixed className="w-3.5 h-3.5" />
                )}
                {locating ? "Detecting…" : "Use My Current Location"}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label
                  htmlFor="edit-charger-lat"
                  className="block text-xs font-medium text-[var(--fg-muted)]"
                >
                  Latitude
                </label>
                <input
                  id="edit-charger-lat"
                  type="number"
                  step="any"
                  required
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-mono text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-2)] focus:border-[var(--accent-2)] transition-colors"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="edit-charger-lng"
                  className="block text-xs font-medium text-[var(--fg-muted)]"
                >
                  Longitude
                </label>
                <input
                  id="edit-charger-lng"
                  type="number"
                  step="any"
                  required
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-mono text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-2)] focus:border-[var(--accent-2)] transition-colors"
                />
              </div>
            </div>
            {geoError && (
              <p className="text-xs text-red-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{geoError}</span>
              </p>
            )}
          </div>

          {/* Connector, Power, Price */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="edit-connector-type"
                className="block text-sm font-medium text-[var(--fg)]"
              >
                Connector Type
              </label>
              <select
                id="edit-connector-type"
                value={connectorType}
                onChange={(e) =>
                  setConnectorType(e.target.value as ConnectorType)
                }
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-2)] focus:border-[var(--accent-2)] transition-colors"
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
                htmlFor="edit-power-kw"
                className="block text-sm font-medium text-[var(--fg)]"
              >
                Power (kW)
              </label>
              <input
                id="edit-power-kw"
                type="number"
                step="0.1"
                min="0.5"
                required
                value={powerKw}
                onChange={(e) => setPowerKw(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-2)] focus:border-[var(--accent-2)] transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="edit-price-per-hour"
                className="block text-sm font-medium text-[var(--fg)]"
              >
                Price per Hour (₹)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-[var(--fg-muted)]">
                  ₹
                </span>
                <input
                  id="edit-price-per-hour"
                  type="number"
                  step="1"
                  min="0"
                  required
                  value={pricePerHour}
                  onChange={(e) => setPricePerHour(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3.5 py-2.5 text-sm text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-2)] focus:border-[var(--accent-2)] transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Private Contact & Parking Instructions */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 p-4 space-y-4">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center text-[var(--accent-2)] shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[var(--fg)]">
                  Private Contact &amp; Access Notes
                </h3>
                <p className="text-xs text-[var(--fg-muted)]">
                  Only revealed to drivers after you accept their booking
                </p>
              </div>
            </div>

            {accessLoadError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <p>Could not load saved private notes: {accessLoadError}</p>
              </div>
            )}

            {loadingAccess ? (
              <div className="flex items-center gap-2 text-xs text-[var(--fg-muted)] py-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-2)]" />
                Loading private contact &amp; parking notes…
              </div>
            ) : (
              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="edit-host-phone"
                    className="block text-xs font-medium text-[var(--fg)]"
                  >
                    Host Phone / WhatsApp Number
                  </label>
                  <input
                    id="edit-host-phone"
                    type="tel"
                    value={hostPhone}
                    onChange={(e) => setHostPhone(e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--accent-2)] focus:border-[var(--accent-2)] transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="edit-access-notes"
                    className="block text-xs font-medium text-[var(--fg)]"
                  >
                    Gate / Parking Instructions
                  </label>
                  <textarea
                    id="edit-access-notes"
                    rows={3}
                    value={accessNotes}
                    onChange={(e) => setAccessNotes(e.target.value)}
                    placeholder="e.g. Ring bell at flat 4B, socket is on the right pillar"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--accent-2)] focus:border-[var(--accent-2)] transition-colors resize-none"
                  />
                </div>
              </div>
            )}
          </div>

          {saveError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>{saveError}</p>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-5 sm:px-6 py-4 border-t border-[var(--border)] bg-[var(--surface)]/95 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-sm font-medium text-[var(--fg)] hover:border-[var(--accent-2)]/50 transition-colors disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || loadingAccess}
            className="btn-primary-gradient inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving…
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
