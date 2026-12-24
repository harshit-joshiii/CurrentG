import type { SupabaseClient } from "@supabase/supabase-js";

export const CHARGER_PHOTOS_BUCKET = "charger-photos";
export const ALLOWED_CHARGER_PHOTO_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export const MAX_CHARGER_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function validateChargerPhotoFile(file: File): string | null {
  if (
    !ALLOWED_CHARGER_PHOTO_TYPES.includes(
      file.type as (typeof ALLOWED_CHARGER_PHOTO_TYPES)[number]
    )
  ) {
    return "Please choose a JPEG, PNG, or WebP image.";
  }

  if (file.size <= 0) {
    return "The selected image file appears to be empty.";
  }

  if (file.size > MAX_CHARGER_PHOTO_BYTES) {
    return "Charger photo must be 5 MB or smaller.";
  }

  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function sanitizeFileName(rawName: string, mimeType?: string): string {
  const baseNameOnly = rawName.split(/[/\\]/).pop() ?? "";
  const lastDot = baseNameOnly.lastIndexOf(".");
  const rawBase = lastDot > 0 ? baseNameOnly.slice(0, lastDot) : baseNameOnly;
  const rawExt = lastDot > 0 ? baseNameOnly.slice(lastDot + 1) : "";

  const cleanBase = rawBase
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-_]+|[-_]+$/g, "")
    .slice(0, 64);

  const cleanExt = rawExt.toLowerCase().replace(/[^a-z0-9]/g, "");
  const allowedExt = ["jpg", "jpeg", "png", "webp"].includes(cleanExt)
    ? cleanExt
    : (mimeType && MIME_TO_EXT[mimeType]) || "jpg";

  return `${cleanBase || "charger"}.${allowedExt}`;
}

export function extractChargerPhotoPath(
  publicUrl: string | null | undefined
): string | null {
  if (typeof publicUrl !== "string" || !publicUrl.trim()) return null;

  const marker = `/storage/v1/object/public/${CHARGER_PHOTOS_BUCKET}/`;
  try {
    const parsed = new URL(publicUrl);
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return null;
    const rawPath = parsed.pathname.slice(idx + marker.length);
    const decoded = decodeURIComponent(rawPath).replace(/^\/+/, "");
    return decoded || null;
  } catch {
    const idx = publicUrl.indexOf(marker);
    if (idx === -1) return null;
    const withoutQuery = publicUrl.slice(idx + marker.length).split(/[?#]/)[0];
    try {
      const decoded = decodeURIComponent(withoutQuery).replace(/^\/+/, "");
      return decoded || null;
    } catch {
      return withoutQuery.replace(/^\/+/, "") || null;
    }
  }
}

export async function uploadChargerPhoto(
  supabase: SupabaseClient,
  userId: string,
  file: File
): Promise<{
  publicUrl: string | null;
  path: string | null;
  error: string | null;
}> {
  const validationError = validateChargerPhotoFile(file);
  if (validationError) {
    return { publicUrl: null, path: null, error: validationError };
  }

  const sanitizedName = sanitizeFileName(file.name, file.type);
  const path = `${userId}/${Date.now()}-${sanitizedName}`;

  const { error: uploadError } = await supabase.storage
    .from(CHARGER_PHOTOS_BUCKET)
    .upload(path, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return { publicUrl: null, path: null, error: uploadError.message };
  }

  const { data } = supabase.storage
    .from(CHARGER_PHOTOS_BUCKET)
    .getPublicUrl(path);

  if (!data?.publicUrl) {
    return {
      publicUrl: null,
      path,
      error: "Photo uploaded, but its public URL could not be generated.",
    };
  }

  return { publicUrl: data.publicUrl, path, error: null };
}

export async function removeChargerPhotoByPath(
  supabase: SupabaseClient,
  path: string | null | undefined
): Promise<{ error: string | null }> {
  if (!path) return { error: null };

  const { error } = await supabase.storage
    .from(CHARGER_PHOTOS_BUCKET)
    .remove([path]);

  return { error: error ? error.message : null };
}

export async function removeChargerPhotoByUrl(
  supabase: SupabaseClient,
  publicUrl: string | null | undefined
): Promise<{ error: string | null }> {
  const path = extractChargerPhotoPath(publicUrl);
  if (!path) return { error: null };
  return removeChargerPhotoByPath(supabase, path);
}
