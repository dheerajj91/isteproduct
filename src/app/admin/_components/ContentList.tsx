"use client";

import { CmsLink } from "./CmsLink";
import { useCallback, useEffect, useState } from "react";

import { api, qs, type ApiMeta } from "../_lib/api";
import { timeAgo } from "../_lib/format";
import { KINDS, STATUS_LABEL, STATUSES, titleOf, type KindKey, type Row, type Status } from "../_lib/kinds";
import { useFeedback } from "./feedback";
import { Icon } from "./icons";
import { Badge, Button, ButtonLink, EmptyState, ErrorNote, PageHeader, Pagination, SkeletonRows, StatusBadge } from "./ui";
import { useAreas, useDebounced } from "./hooks";

const PAGE_SIZE = 20;

export function ContentList({ kindKey }: { kindKey: KindKey }) {
  const kind = KINDS[kindKey];
  const { toast, confirm } = useFeedback();
  const areas = useAreas();

  const [query, setQuery] = useState("");
  const q = useDebounced(query.trim(), 300);
  const [status, setStatus] = useState<Status | "">("");
  const [area, setArea] = useState("");
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState<Row[] | null>(null);
  const [meta, setMeta] = useState<ApiMeta>();
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await api<Row[]>(
      `/api/admin/${kind.key}${qs({ q, status, area, page, limit: PAGE_SIZE })}`,
    );
    if (result.ok) {
      // Deleting the last item of the last page leaves an empty page: step back.
      if (result.data.length === 0 && page > 1) return setPage(page - 1);
      setRows(result.data);
      setMeta(result.meta);
      setError(null);
    } else if (result.status === 400 && result.error.details?.param === "page" && page > 1) {
      setPage(1);
    } else {
      setError(result.error.message);
    }
  }, [kind.key, q, status, area, page]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetching on filter change
    load();
  }, [load]);

  // Filters start again from page 1.
  const filter = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  async function changeStatus(row: Row, next: Status) {
    setBusyId(row.id);
    const result = await api(`/api/admin/${kind.key}/${row.id}`, { method: "PATCH", json: { status: next } });
    setBusyId(null);
    if (!result.ok) return toast(result.error.message, "error");
    toast(`“${titleOf(kind, row)}” is now ${STATUS_LABEL[next].toLowerCase()}.`);
    load();
  }

  async function remove(row: Row) {
    const ok = await confirm({
      title: `Delete this ${kind.singular.toLowerCase()}?`,
      message: (
        <>
          <strong>{titleOf(kind, row)}</strong> will be deleted permanently. To hide it but keep it, archive it instead.
        </>
      ),
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    setBusyId(row.id);
    const result = await api(`/api/admin/${kind.key}/${row.id}`, { method: "DELETE" });
    setBusyId(null);
    if (!result.ok) return toast(result.error.message, "error");
    toast(`Deleted “${titleOf(kind, row)}”.`);
    load();
  }

  const filtered = Boolean(q || status || area);

  return (
    <>
      <PageHeader
        eyebrow="Content"
        title={kind.label}
        description={kind.description}
        actions={
          <ButtonLink href={`/admin/${kind.key}/new`} variant="primary" icon="plus">
            New {kind.singular.toLowerCase()}
          </ButtonLink>
        }
      />

      <div className="adm-toolbar">
        <div className="adm-search">
          <Icon name="search" size={16} />
          <input
            className="adm-input"
            type="search"
            placeholder={`Search ${kind.label.toLowerCase()}…`}
            aria-label={`Search ${kind.label.toLowerCase()}`}
            value={query}
            onChange={(e) => filter(setQuery)(e.target.value)}
          />
        </div>
        <div className="adm-tabs" role="group" aria-label="Filter by status">
          {(["", ...STATUSES] as const).map((s) => (
            <button
              key={s || "all"}
              type="button"
              className="adm-tab"
              aria-pressed={status === s}
              onClick={() => filter(setStatus)(s)}
            >
              {s ? STATUS_LABEL[s] : "All"}
            </button>
          ))}
        </div>
        <select
          className="adm-select"
          style={{ width: "auto" }}
          aria-label="Filter by area"
          value={area}
          onChange={(e) => filter(setArea)(e.target.value)}
        >
          <option value="">All areas</option>
          {areas.map((a) => (
            <option key={a.id} value={a.slug}>
              {a.name}
            </option>
          ))}
        </select>
      </div>

      {error ? <ErrorNote>{error}</ErrorNote> : null}

      <div className="adm-card adm-table-wrap">
        {rows === null ? (
          <SkeletonRows />
        ) : rows.length === 0 ? (
          <EmptyState title={filtered ? "Nothing matches" : `No ${kind.label.toLowerCase()} yet`}>
            {filtered ? (
              <p style={{ margin: 0 }}>Try another search or filter.</p>
            ) : (
              <ButtonLink href={`/admin/${kind.key}/new`} variant="primary" icon="plus">
                Create the first one
              </ButtonLink>
            )}
          </EmptyState>
        ) : (
          <ul className="adm-rows">
            {rows.map((row) => {
              const image = kind.imageUrlField ? (row[kind.imageUrlField] as string | null) : null;
              const busy = busyId === row.id;
              return (
                <li key={row.id} className="adm-row">
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- CMS thumbnails from storage
                    <img className="adm-thumb" src={image} alt="" loading="lazy" />
                  ) : (
                    <div className="adm-thumb">
                      <Icon name={kind.key === "alerts" ? "alert" : "image"} size={18} />
                    </div>
                  )}
                  <div style={{ minWidth: 0 }}>
                    <CmsLink href={`/admin/${kind.key}/${row.id}`} className="adm-row-title">
                      {titleOf(kind, row)}
                    </CmsLink>
                    <div className="adm-row-meta">
                      {kind.key === "alerts" ? <Badge tone={row.severity as string}>{String(row.severity)}</Badge> : null}
                      {kind.summary(row).filter(Boolean).map((part, i) => (
                        <span key={i}>{part}</span>
                      ))}
                    </div>
                  </div>
                  <div className="adm-row-side">
                    <StatusBadge status={row.status} />
                    <span title={row.updated_at}>Edited {timeAgo(row.updated_at)}</span>
                  </div>
                  <div className="adm-row-actions">
                    {row.status === "published" ? (
                      <Button size="sm" variant="ghost" icon="eyeOff" busy={busy} onClick={() => changeStatus(row, "draft")}>
                        Unpublish
                      </Button>
                    ) : (
                      <Button size="sm" variant="ghost" icon="check" busy={busy} onClick={() => changeStatus(row, "published")}>
                        Publish
                      </Button>
                    )}
                    {row.status !== "archived" ? (
                      <Button size="sm" variant="ghost" icon="archive" disabled={busy} onClick={() => changeStatus(row, "archived")}>
                        Archive
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="danger-ghost"
                      icon="trash"
                      disabled={busy}
                      aria-label={`Delete ${titleOf(kind, row)}`}
                      onClick={() => remove(row)}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination meta={meta} onPage={setPage} />
      </div>
    </>
  );
}
