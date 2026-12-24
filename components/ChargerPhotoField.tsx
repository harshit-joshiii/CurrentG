"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { AlertCircle, ImagePlus, Trash2, UploadCloud } from "lucide-react";
import {
  ALLOWED_CHARGER_PHOTO_TYPES,
  formatFileSize,
  validateChargerPhotoFile,
} from "@/lib/chargerStorage";
import { isSafeImageUrl } from "@/lib/types/charger";

interface ChargerPhotoFieldProps {
  id: string;
  label?: string;
  selectedFile: File | null;
  previewUrl: string | null;
  existingPhotoUrl?: string | null;
  disabled?: boolean;
  error?: string | null;
  onSelectFile: (file: File | null) => void;
  onRemoveExistingPhoto?: () => void;
  onError: (message: string | null) => void;
}

export function ChargerPhotoField({
  id,
  label = "Charger Photo",
  selectedFile,
  previewUrl,
  existingPhotoUrl = null,
  disabled = false,
  error = null,
  onSelectFile,
  onRemoveExistingPhoto,
  onError,
}: ChargerPhotoFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [brokenExistingUrl, setBrokenExistingUrl] = useState<string | null>(
    null
  );

  const safeExistingUrl =
    isSafeImageUrl(existingPhotoUrl) && brokenExistingUrl !== existingPhotoUrl
      ? existingPhotoUrl
      : null;
  const activePreviewUrl = previewUrl ?? safeExistingUrl;
  const hasNewFile = Boolean(selectedFile && previewUrl);

  function handleCandidateFile(file: File | undefined) {
    if (!file || disabled) return;
    const validationError = validateChargerPhotoFile(file);
    if (validationError) {
      onError(validationError);
      return;
    }
    onError(null);
    onSelectFile(file);
  }

  function handleInputChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    handleCandidateFile(file);
    // Reset so picking the same file again still triggers onChange
    e.target.value = "";
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    if (disabled) return;
    if (!dragging) setDragging(true);
  }

  function handleDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setDragging(false);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    handleCandidateFile(file);
  }

  function handleClear() {
    onError(null);
    if (hasNewFile) {
      onSelectFile(null);
    } else if (safeExistingUrl && onRemoveExistingPhoto) {
      onRemoveExistingPhoto();
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-sm font-medium text-[var(--fg)]"
        >
          {label}
          <span className="ml-1.5 text-xs font-normal text-[var(--fg-muted)]">
            (Optional)
          </span>
        </label>
        <span className="text-[11px] text-[var(--fg-muted)]">
          JPEG, PNG, WebP · Max 5 MB
        </span>
      </div>

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={ALLOWED_CHARGER_PHOTO_TYPES.join(",")}
        onChange={handleInputChange}
        disabled={disabled}
        className="sr-only"
      />

      {activePreviewUrl ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`relative overflow-hidden rounded-2xl border bg-[var(--bg)] transition-colors ${
            dragging
              ? "border-[var(--accent-2)] ring-2 ring-[var(--accent-2)]/35"
              : "border-[var(--border)]"
          }`}
        >
          <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-[var(--surface-subtle)]/40">
            <img
              src={activePreviewUrl}
              alt={selectedFile ? `Preview of ${selectedFile.name}` : "Current charger photo"}
              onError={() => {
                if (!hasNewFile && existingPhotoUrl) {
                  setBrokenExistingUrl(existingPhotoUrl);
                }
              }}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#060A14]/90 via-[#060A14]/45 to-transparent" />

            <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-2)]/35 bg-[#060A14]/75 backdrop-blur-md px-2.5 py-0.5 text-[11px] font-medium text-[var(--fg)] max-w-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--volt)] shrink-0" />
                  <span className="truncate max-w-[180px] sm:max-w-[260px]">
                    {hasNewFile && selectedFile
                      ? `${selectedFile.name} · ${formatFileSize(selectedFile.size)}`
                      : "Current charger photo"}
                  </span>
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  disabled={disabled}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[#0E1526]/90 backdrop-blur-md px-2.5 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent-2)]/60 hover:text-[var(--accent-2)] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  Replace
                </button>
                {(hasNewFile || onRemoveExistingPhoto) && (
                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={disabled}
                    aria-label={hasNewFile ? "Remove selected photo" : "Remove current photo"}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/15 backdrop-blur-md px-2.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/25 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          {dragging && (
            <div className="pointer-events-none absolute inset-0 bg-[#060A14]/70 backdrop-blur-xs flex items-center justify-center">
              <p className="text-sm font-semibold text-[var(--accent-2)]">
                Drop image to replace
              </p>
            </div>
          )}
        </div>
      ) : (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          onClick={() => {
            if (!disabled) inputRef.current?.click();
          }}
          onKeyDown={(e) => {
            if (disabled) return;
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`group flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed px-4 py-7 text-center transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-2)] ${
            dragging
              ? "border-[var(--accent-2)] bg-[var(--accent-2)]/10 shadow-[0_0_24px_-8px_rgba(34,211,238,0.45)]"
              : "border-[var(--border)] bg-[var(--bg)]/70 hover:border-[var(--accent-2)]/60 hover:bg-[var(--surface-subtle)]/40"
          } ${disabled ? "opacity-60 pointer-events-none" : ""}`}
        >
          <div
            className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors ${
              dragging
                ? "border-[var(--accent-2)]/50 bg-[var(--accent-2)]/15 text-[var(--accent-2)]"
                : "border-[var(--border)] bg-[var(--surface-subtle)]/80 text-[var(--fg-muted)] group-hover:text-[var(--accent-2)] group-hover:border-[var(--accent-2)]/40"
            }`}
          >
            <ImagePlus className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-[var(--fg)]">
              Drag &amp; drop a photo here, or{" "}
              <span className="text-[var(--accent-2)] underline underline-offset-2">
                browse files
              </span>
            </p>
            <p className="text-xs text-[var(--fg-muted)]">
              Help drivers spot your parking bay and socket faster
            </p>
          </div>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="text-xs text-red-400 flex items-center gap-1.5"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
