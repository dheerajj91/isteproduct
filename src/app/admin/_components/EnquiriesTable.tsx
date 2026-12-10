"use client";

import { useEffect, useState } from "react";

import { api, type ApiMeta } from "../_lib/api";
import { formatDateTime } from "../_lib/format";
import { useFeedback } from "./feedback";
import { Button, EmptyState, ErrorNote, PageHeader, Pagination } from "./ui";

type Enquiry = { id: string; name: string; email: string; phone: string; created_at: string };

export function EnquiriesTable() {
  const { toast } = useFeedback();
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Enquiry[] | null>(null);
  const [meta, setMeta] = useState<ApiMeta>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Enquiry[]>(`/api/admin/enquiries?page=${page}&limit=25`).then((r) => {
      if (r.ok) {
        setRows(r.data);
        setMeta(r.meta);
      } else setError(r.error.message);
    });
  }, [page]);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied.");
    } catch {
      toast("Could not copy. Select the text instead.", "error");
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Enquiries"
        description="Messages from the website's enquiry form, newest first. They contain personal details: keep them private."
      />
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <div className="adm-card adm-table-wrap">
        {rows === null ? (
          <div className="adm-card-pad">
            <div className="adm-skeleton" style={{ height: 14, width: "60%" }} />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState title="No enquiries yet">
            <p style={{ margin: 0 }}>When visitors send the enquiry form, their messages will appear here.</p>
          </EmptyState>
        ) : (
          <table className="adm-table">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Email</th>
                <th scope="col">Phone</th>
                <th scope="col">Received</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <td style={{ fontWeight: 600 }}>{e.name}</td>
                  <td>
                    <a href={`mailto:${e.email}`}>{e.email}</a>{" "}
                    <Button size="sm" variant="ghost" icon="copy" aria-label={`Copy ${e.email}`} onClick={() => copy(e.email)} />
                  </td>
                  <td>
                    <a href={`tel:${e.phone.replace(/[^\d+]/g, "")}`}>{e.phone}</a>
                  </td>
                  <td style={{ color: "var(--muted)", whiteSpace: "nowrap" }}>{formatDateTime(e.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <Pagination meta={meta} onPage={setPage} />
      </div>
    </>
  );
}
