import "server-only";

import { getSupabaseUrl, MEDIA_BUCKET } from "@/lib/supabase/env";

/**
 * Public URL of an image stored in the "media" bucket. The database stores
 * only the object path (e.g. "places/2026/3f2c....webp"), never a URL.
 */
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${getSupabaseUrl()}/storage/v1/object/public/${MEDIA_BUCKET}/${encoded}`;
}

/** Folders an image can be uploaded to. One per kind of content. */
export const IMAGE_FOLDERS = ["places", "events", "stories", "areas", "misc"] as const;
export type ImageFolder = (typeof IMAGE_FOLDERS)[number];

/** Same limits as the bucket itself (see the migration). */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const IMAGE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
} as const;
export type ImageMime = keyof typeof IMAGE_TYPES;

/**
 * Detects the real image type from the first bytes of the file. The browser's
 * claimed MIME type is not trusted on its own.
 */
export function sniffImageType(bytes: Uint8Array): ImageMime | null {
  const at = (i: number) => bytes[i];
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));

  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return "image/jpeg";
  if (at(0) === 0x89 && ascii(1, 4) === "PNG" && at(4) === 0x0d && at(5) === 0x0a) return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(8, 12))) return "image/avif";
  return null;
}

/**
 * Valid object path in the media bucket: a known folder, then safe
 * characters only. No "..", no leading slash.
 */
export function isValidMediaPath(path: string): boolean {
  if (path.length > 300 || path.includes("..") || path.includes("//")) return false;
  const [folder] = path.split("/");
  return (
    (IMAGE_FOLDERS as readonly string[]).includes(folder ?? "") &&
    /^[a-z]+\/[A-Za-z0-9._/-]+$/.test(path)
  );
}
