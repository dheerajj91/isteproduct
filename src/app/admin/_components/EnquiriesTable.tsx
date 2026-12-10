"use client";

import { useEffect, useState } from "react";

import { api, type ApiMeta } from "../_lib/api";
import { formatDateTime } from "../_lib/format";
import { useFeedback } from "./feedback";
import { Button, EmptyState, ErrorNote, PageHeader, Pagination } from "./ui";

type EnquiryStatus = "new" | "in_review" | "closed";
type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  enquiry_type: "place" | "event" | "news" | "other";
  subject: string | null;
  message: string | null;
  links: string[];
  event_date: string | null;
  event_time: string | null;
  status: EnquiryStatus;
  created_at: string;
  area: { id: string; name: string; slug: string } | null;
};

const STATUS_LABEL: Record<EnquiryStatus, string> = { new: "New", in_review: "In review", closed: "Closed" };
const TYPE_LABEL: Record<Enquiry["enquiry_type"], string> = {
  place: "Place suggestion",
  event: "Event suggestion",
  news: "News or story tip",
  other: "Enquiry",
};
const FILTERS: { value: EnquiryStatus | ""; label: string }[] = [
  { value: "new", label: "New" },
  { value: "in_review", label: "In review" },
  { value: "closed", label: "Closed" },
  { value: "", label: "All" },
];

/** Only http(s) links become clickable (the API already refuses anything else). */
const safeLink = (href: string) => /^https?:\/\//i.test(href);

export function EnquiriesTable() {
  const { toast } = useFeedback();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<EnquiryStatus | "">("new");
  const [rows, setRows] = useState<Enquiry[] | null>(null);
  const [meta, setMeta] = useState<ApiMeta>();
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    const status = filter ? `&status=${filter}` : "";
    api<Enquiry[]>(`/api/admin/enquiries?page=${page}&limit=25${status}`).then((r) => {
      if (r.ok) {
        setRows(r.data);
        setMeta(r.meta);
        setError(null);
      } else setError(r.error.message);
    });
  }, [page, filter]);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied.");
    } catch {
      toast("Could not copy. Select the text instead.", "error");
    }
  }

  async function setStatus(e: Enquiry, status: EnquiryStatus) {
    setSavingId(e.id);
    const r = await api<{ status: EnquiryStatus }>(`/api/admin/enquiries/${e.id}`, { method: "PATCH", json: { status } });
    setSavingId(null);
    if (!r.ok) return toast(r.error.message, "error");
    toast(`Marked as ${STATUS_LABEL[status].toLowerCase()}.`);
    // Leave the list as it is (so the row doesn't jump away); the filter applies on the next load.
    setRows((list) => list?.map((x) => (x.id === e.id ? { ...x, status } : x)) ?? null);
  }

  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Enquiries"
        description="Suggestions and messages from the website's “Spot something?” form, newest first. They contain personal details: keep them private. Reviewing a suggestion never publishes anything: if you decide to feature it, create the place, event or story yourself."
      />
      <div role="group" aria-label="Show enquiries" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
        {FILTERS.map((f) => (
          <Button
            key={f.label}
            size="sm"
            variant={filter === f.value ? "primary" : "ghost"}
            aria-pressed={filter === f.value}
            onClick={() => {
              setFilter(f.value);
              setPage(1);
              setRows(null);
            }}
          >
            {f.label}
          </Button>
        ))}
      </div>
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <div className="adm-card">
        {rows === null ? (
          <div className="adm-card-pad">
            <div className="adm-skeleton" style={{ height: 14, width: "60%" }} />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState title={filter ? `No ${STATUS_LABEL[filter].toLowerCase()} enquiries` : "No enquiries yet"}>
            <p style={{ margin: 0 }}>When visitors send the form, their suggestions will appear here.</p>
          </EmptyState>
        ) : (
          <ul className="adm-feed">
            {rows.map((e) => (
              <li key={e.id}>
                <article className="adm-card-pad" style={{ display: "grid", gap: 6 }} aria-labelledby={`enq-${e.id}`}>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between" }}>
                    <div>
                      <div className="adm-feed-sub">
                        {TYPE_LABEL[e.enquiry_type]}
                        {e.area ? ` · ${e.area.name}` : ""} · {formatDateTime(e.created_at)}
                      </div>
                      <h2 id={`enq-${e.id}`} className="adm-feed-title" style={{ margin: 0 }}>
                        {e.subject || "(no title)"}
                      </h2>
                    </div>
                    <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <span className="adm-feed-sub">Status</span>
                      <select
                        className="adm-select"
                        value={e.status}
                        disabled={savingId === e.id}
                        onChange={(ev) => setStatus(e, ev.target.value as EnquiryStatus)}
                      >
                        {(Object.keys(STATUS_LABEL) as EnquiryStatus[]).map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABEL[s]}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {e.message ? <p style={{ margin: 0, whiteSpace: "pre-line" }}>{e.message}</p> : null}
                  {e.event_date ? (
                    <p className="adm-feed-sub" style={{ margin: 0 }}>
                      Event date: {e.event_date}
                      {e.event_time ? ` at ${e.event_time.slice(0, 5)}` : ""}
                    </p>
                  ) : null}
                  {e.links.length > 0 ? (
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      {e.links.map((l) =>
                        safeLink(l) ? (
                          <li key={l}>
                            <a href={l} target="_blank" rel="noopener noreferrer nofollow">
                              {l}
                            </a>
                          </li>
                        ) : (
                          <li key={l}>{l}</li>
                        ),
                      )}
                    </ul>
                  ) : null}
                  <div className="adm-feed-sub" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                    <strong style={{ color: "var(--ink, inherit)" }}>{e.name}</strong>
                    <span>
                      <a href={`mailto:${e.email}`}>{e.email}</a>{" "}
                      <Button size="sm" variant="ghost" icon="copy" aria-label={`Copy ${e.email}`} onClick={() => copy(e.email)} />
                    </span>
                    {e.phone ? <a href={`tel:${e.phone.replace(/[^\d+]/g, "")}`}>{e.phone}</a> : null}
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
        <Pagination meta={meta} onPage={setPage} />
      </div>
    </>
  );
}
