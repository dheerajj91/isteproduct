"use client";

import { useEffect, useRef, useState } from "react";

import { api } from "../_lib/api";
import { formatBytes } from "../_lib/format";
import { useFeedback } from "./feedback";
import { Button } from "./ui";

export type Folder = "places" | "events" | "stories" | "areas" | "misc";
export type MediaItem = { path: string; url: string; size: number | null; content_type: string | null; created_at: string };
export type Uploaded = { path: string; url: string };

export const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";
const MAX_BYTES = 5 * 1024 * 1024;

/** Uploads one image through POST /api/admin/images. */
export async function uploadImage(file: File, folder: Folder) {
  if (file.size > MAX_BYTES) {
    return { ok: false as const, message: `${file.name} is larger than 5 MB.` };
  }
  const form = new FormData();
  form.set("file", file);
  form.set("folder", folder);
  const result = await api<Uploaded>("/api/admin/images", { method: "POST", form });
  if (result.ok) return { ok: true as const, image: result.data };
  const message =
    result.status === 415
      ? `${file.name}: only JPEG, PNG, WebP or AVIF images are allowed.`
      : result.status === 413
        ? `${file.name} is larger than 5 MB.`
        : result.error.message;
  return { ok: false as const, message };
}

/**
 * Image picker for a content form: upload a new image, reuse one from the
 * media library, or remove it. The path is saved when the form is saved.
 */
export function ImageField({
  id,
  folder,
  value,
  onChange,
}: {
  id: string;
  folder: Folder;
  value: Uploaded | null;
  onChange: (image: Uploaded | null) => void;
}) {
  const { toast } = useFeedback();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    const result = await uploadImage(file, folder);
    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
    if (!result.ok) return toast(result.message, "error");
    onChange(result.image);
    toast("Image uploaded. Save to keep it.");
  }

  return (
    <div className="adm-image-field">
      <div className="adm-image-preview">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element -- preview of a storage image
          <img src={value.url} alt="Selected image" />
        ) : (
          <span>No image</span>
        )}
      </div>
      <div className="adm-image-actions">
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <Button size="sm" icon="upload" busy={uploading} onClick={() => inputRef.current?.click()}>
          {value ? "Replace" : "Upload"}
        </Button>
        <Button size="sm" icon="image" onClick={() => setLibraryOpen(true)}>
          Library
        </Button>
        {value ? (
          <Button size="sm" variant="danger-ghost" onClick={() => onChange(null)}>
            Remove
          </Button>
        ) : null}
      </div>
      <p className="adm-help">JPEG, PNG, WebP or AVIF, up to 5 MB.</p>
      {libraryOpen ? (
        <MediaPicker
          folder={folder}
          onClose={() => setLibraryOpen(false)}
          onPick={(image) => {
            onChange(image);
            setLibraryOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}

/** Modal grid of already-uploaded images in one folder. */
function MediaPicker({
  folder,
  onPick,
  onClose,
}: {
  folder: Folder;
  onPick: (image: Uploaded) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
    api<MediaItem[]>(`/api/admin/images?folder=${folder}&limit=100`).then((r) =>
      r.ok ? setItems(r.data) : setError(r.error.message),
    );
  }, [folder]);

  return (
    <dialog
      ref={dialogRef}
      className="adm-dialog adm-dialog-wide"
      aria-labelledby="adm-picker-title"
      onClose={onClose}
    >
      <div className="adm-dialog-body">
        <h2 id="adm-picker-title" className="adm-dialog-title">
          Choose an image <span style={{ color: "var(--muted)", fontSize: 16 }}>· {folder}</span>
        </h2>
        <div className="adm-dialog-scroll">
          {error ? <div className="adm-alert adm-alert-error">{error}</div> : null}
          {items === null && !error ? <p className="adm-help">Loading…</p> : null}
          {items?.length === 0 ? (
            <p className="adm-help">No images in this folder yet. Upload one from the form or the Media page.</p>
          ) : null}
          {items?.length ? (
            <div className="adm-media-grid">
              {items.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  className="adm-card adm-media-card adm-media-pick"
                  onClick={() => onPick({ path: item.path, url: item.url })}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- storage thumbnail */}
                  <img src={item.url} alt="" loading="lazy" />
                  <span className="adm-media-info">
                    <span className="adm-media-name">{item.path.split("/").pop()}</span>
                    <span>{formatBytes(item.size)}</span>
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <div className="adm-dialog-foot">
        <Button onClick={() => dialogRef.current?.close()}>Close</Button>
      </div>
    </dialog>
  );
}
