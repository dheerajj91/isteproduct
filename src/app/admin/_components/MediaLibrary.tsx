"use client";

import { CmsLink } from "./CmsLink";
import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";

import { api } from "../_lib/api";
import { formatBytes, formatDate } from "../_lib/format";
import { useFeedback } from "./feedback";
import { ACCEPT, uploadImage, type Folder, type MediaItem } from "./ImageField";
import { Button, EmptyState, ErrorNote, PageHeader } from "./ui";

const FOLDERS: { key: Folder; label: string }[] = [
  { key: "places", label: "Places" },
  { key: "events", label: "Events" },
  { key: "stories", label: "Stories" },
  { key: "areas", label: "Areas" },
  { key: "misc", label: "Other" },
];
const PAGE_SIZE = 48;
const USED_BY_LABEL: Record<string, string> = { places: "place", events: "event", stories: "story" };

export function MediaLibrary() {
  const { toast, confirm } = useFeedback();
  const inputRef = useRef<HTMLInputElement>(null);
  const [folder, setFolder] = useState<Folder>("places");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(0);
  const [over, setOver] = useState(false);

  const load = useCallback(async () => {
    const r = await api<MediaItem[]>(`/api/admin/images?folder=${folder}&page=${page}&limit=${PAGE_SIZE}`);
    if (r.ok) {
      setItems(r.data);
      setError(null);
    } else setError(r.error.message);
  }, [folder, page]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch when folder/page changes
    load();
  }, [load]);

  async function upload(files: FileList | File[]) {
    const list = Array.from(files);
    if (!list.length) return;
    setUploading(list.length);
    let done = 0;
    for (const file of list) {
      const r = await uploadImage(file, folder);
      if (r.ok) done++;
      else toast(r.message, "error");
      setUploading((n) => n - 1);
    }
    if (inputRef.current) inputRef.current.value = "";
    if (done) toast(`Uploaded ${done} image${done === 1 ? "" : "s"}.`);
    setPage(1);
    load();
  }

  async function remove(item: MediaItem) {
    const ok = await confirm({
      title: "Delete this image?",
      message: "It will be removed from storage permanently. Images still used by content can't be deleted.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    const r = await api(`/api/admin/images?path=${encodeURIComponent(item.path)}`, { method: "DELETE" });
    if (r.ok) {
      toast("Image deleted.");
      return load();
    }
    const usedBy = r.error.details?.used_by;
    if (r.status === 409 && usedBy?.length) {
      await confirm({
        title: "This image is in use",
        message: (
          <>
            <p style={{ marginTop: 0 }}>Replace or remove it on these items first:</p>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {usedBy.map((u) => (
                <li key={u.table + u.id}>
                  {u.table === "areas" ? (
                    "An area image"
                  ) : (
                    <CmsLink href={`/admin/${u.table}/${u.id}`}>
                      Open the {USED_BY_LABEL[u.table] ?? "item"}
                    </CmsLink>
                  )}
                </li>
              ))}
            </ul>
          </>
        ),
        confirmLabel: "OK",
      });
      return;
    }
    toast(r.error.message, "error");
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast("Image URL copied.");
    } catch {
      toast("Could not copy the URL.", "error");
    }
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    upload(e.dataTransfer.files);
  };

  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Media"
        description="Every uploaded image, by folder. Images used by content are cleaned up automatically when replaced."
        actions={
          <Button variant="primary" icon="upload" busy={uploading > 0} onClick={() => inputRef.current?.click()}>
            {uploading > 0 ? `Uploading ${uploading}…` : "Upload images"}
          </Button>
        }
      />
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        multiple
        className="sr-only"
        aria-label="Upload images"
        onChange={(e) => e.target.files && upload(e.target.files)}
      />

      <div className="adm-toolbar">
        <div className="adm-tabs" role="tablist" aria-label="Folders">
          {FOLDERS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              className="adm-tab"
              aria-selected={folder === f.key}
              onClick={() => {
                setFolder(f.key);
                setPage(1);
                setItems(null);
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className="adm-dropzone"
        data-over={over}
        style={{ marginBottom: 18 }}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        <strong>Drop images here</strong>
        <span>
          They go into the <em>{FOLDERS.find((f) => f.key === folder)?.label}</em> folder · JPEG, PNG, WebP or AVIF, up
          to 5 MB each
        </span>
      </div>

      {error ? <ErrorNote>{error}</ErrorNote> : null}

      {items === null ? (
        <div className="adm-media-grid">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="adm-skeleton" style={{ aspectRatio: "4 / 3" }} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="adm-card">
          <EmptyState title={page > 1 ? "No more images" : "No images in this folder"} />
        </div>
      ) : (
        <div className="adm-media-grid">
          {items.map((item) => (
            <div key={item.path} className="adm-card adm-media-card">
              <a href={item.url} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element -- storage thumbnail */}
                <img src={item.url} alt={item.path} loading="lazy" />
              </a>
              <div className="adm-media-info">
                <span className="adm-media-name" title={item.path}>
                  {item.path.split("/").pop()}
                </span>
                <span>
                  {formatBytes(item.size)} · {formatDate(item.created_at)}
                </span>
              </div>
              <div className="adm-media-actions">
                <Button size="sm" variant="ghost" icon="copy" onClick={() => copy(item.url)}>
                  Copy URL
                </Button>
                <Button
                  size="sm"
                  variant="danger-ghost"
                  icon="trash"
                  aria-label={`Delete ${item.path}`}
                  onClick={() => remove(item)}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {items && (page > 1 || items.length === PAGE_SIZE) ? (
        <div className="adm-pager" style={{ borderTop: 0, padding: "16px 0" }}>
          <span>Page {page}</span>
          <div className="adm-pager-buttons">
            <Button size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Previous
            </Button>
            <Button size="sm" disabled={items.length < PAGE_SIZE} onClick={() => setPage(page + 1)}>
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
