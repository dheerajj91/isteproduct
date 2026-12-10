import type { NextRequest } from "next/server";

import { requireAdmin } from "@/lib/api/admin-auth";
import { fail, handle, ok, pageMeta, ParamError, readPagination, serverError } from "@/lib/api/http";
import { findImageReferences } from "@/lib/api/image-cleanup";
import {
  IMAGE_FOLDERS,
  IMAGE_TYPES,
  type ImageFolder,
  isValidMediaPath,
  MAX_IMAGE_BYTES,
  mediaUrl,
  sniffImageType,
} from "@/lib/api/images";
import { MEDIA_BUCKET } from "@/lib/supabase/env";

// Images live in the public-read "media" bucket. Storage RLS lets only the
// admin upload, list and delete, and every request here uses the admin's own
// session. The bucket itself also enforces 5 MiB and the four image types.

function readFolder(value: unknown): ImageFolder {
  if (typeof value === "string" && (IMAGE_FOLDERS as readonly string[]).includes(value)) {
    return value as ImageFolder;
  }
  throw new ParamError("folder", `"folder" must be one of: ${IMAGE_FOLDERS.join(", ")}.`);
}

// POST /api/admin/images   multipart/form-data: file=<image>, folder=places|events|stories|areas|misc
// Returns { path, url }. Save `path` on the content, e.g. PATCH a place with
// { "image_path": path }. The URL is for previews.
export const POST = handle("POST /api/admin/images", async (request: NextRequest) => {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("multipart/form-data")) {
    return fail(415, "unsupported_media_type", "Send the image as multipart/form-data with a \"file\" field.");
  }
  // Reject huge bodies before reading them (file + a little form overhead).
  if (Number(request.headers.get("content-length") ?? "0") > MAX_IMAGE_BYTES + 64 * 1024) {
    return fail(413, "payload_too_large", "Images must be 5 MB or smaller.");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "invalid_request", "The upload could not be read as a form.");
  }

  const folder = readFolder(form.get("folder") ?? "misc");
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return fail(400, "validation_failed", "Attach an image in the \"file\" field.", {
      fields: { file: "An image file is required." },
    });
  }
  if (file.size > MAX_IMAGE_BYTES) return fail(413, "payload_too_large", "Images must be 5 MB or smaller.");

  // Trust the file's bytes, not its name or the browser's claimed type.
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffImageType(bytes);
  if (!mime) {
    return fail(415, "unsupported_media_type", "Only JPEG, PNG, WebP and AVIF images are allowed.");
  }

  const path = `${folder}/${crypto.randomUUID()}.${IMAGE_TYPES[mime]}`;
  const { error } = await auth.supabase.storage.from(MEDIA_BUCKET).upload(path, bytes, {
    contentType: mime,
    cacheControl: "31536000", // file names are unique, so browsers may cache for a year
    upsert: false,
  });
  if (error) {
    const status = "statusCode" in error ? String(error.statusCode) : "";
    if (status === "403") return fail(403, "forbidden", "You are not allowed to upload images.");
    if (status === "413") return fail(413, "payload_too_large", "Images must be 5 MB or smaller.");
    return serverError("POST /api/admin/images", error);
  }

  return ok({ path, url: mediaUrl(path), content_type: mime, size: bytes.length }, { status: 201 });
});

// GET /api/admin/images?folder=places&page=&limit=
// Lists uploaded images in one folder, newest first.
export const GET = handle("GET /api/admin/images", async (request: NextRequest) => {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  const params = request.nextUrl.searchParams;
  const folder = readFolder(params.get("folder"));
  const page = readPagination(params, 50, 100);

  const { data, error } = await auth.supabase.storage.from(MEDIA_BUCKET).list(folder, {
    limit: page.limit,
    offset: page.from,
    sortBy: { column: "created_at", order: "desc" },
  });
  if (error) return serverError("GET /api/admin/images", error);

  const images = data
    .filter((o) => o.id !== null) // skip sub-folders
    .map((o) => ({
      path: `${folder}/${o.name}`,
      url: mediaUrl(`${folder}/${o.name}`),
      size: (o.metadata?.size as number | undefined) ?? null,
      content_type: (o.metadata?.mimetype as string | undefined) ?? null,
      created_at: o.created_at,
    }));
  // Storage does not return a total; "total" here is the number on this page.
  return ok(images, { meta: { ...pageMeta(page, images.length), total_pages: null } });
});

// DELETE /api/admin/images?path=places/abc.webp
// Refuses (409) while any content still uses the image, so pages never end up
// with broken images. Replaced images are cleaned up automatically by PATCH.
export const DELETE = handle("DELETE /api/admin/images", async (request: NextRequest) => {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  const path = request.nextUrl.searchParams.get("path") ?? "";
  if (!isValidMediaPath(path)) throw new ParamError("path", '"path" is not a valid image path.');

  const refs = await findImageReferences(auth.supabase, path);
  if (refs.length > 0) {
    return fail(409, "conflict", "This image is still used by content. Replace it there first.", {
      used_by: refs,
    });
  }

  const { data, error } = await auth.supabase.storage.from(MEDIA_BUCKET).remove([path]);
  if (error) return serverError("DELETE /api/admin/images", error);
  if (!data || data.length === 0) return fail(404, "not_found", "Image not found.");
  return ok({ path, deleted: true });
});
