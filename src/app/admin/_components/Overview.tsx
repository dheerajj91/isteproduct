"use client";

import { CmsLink } from "./CmsLink";
import { useEffect, useState } from "react";

import { api } from "../_lib/api";
import { timeAgo } from "../_lib/format";
import { KINDS, STATUSES, titleOf, type KindKey, type Row, type Status } from "../_lib/kinds";
import { Icon, type IconName } from "./icons";
import { ButtonLink, EmptyState, PageHeader, StatusBadge } from "./ui";

type Counts = Record<KindKey, Record<Status, number>>;
type Enquiry = { id: string; name: string; email: string; phone: string | null; subject: string | null; created_at: string };
type Recent = { kind: KindKey; row: Row };

const KIND_KEYS: KindKey[] = ["places", "events", "stories", "alerts"];
const ICONS: Record<KindKey, IconName> = { places: "place", events: "event", stories: "story", alerts: "alert" };

export function Overview() {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [enquiries, setEnquiries] = useState<{ list: Enquiry[]; total: number } | null>(null);
  const [recent, setRecent] = useState<Recent[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // Counts: one tiny request per kind and status (limit=1, read meta.total).
    Promise.all(
      KIND_KEYS.flatMap((kind) =>
        STATUSES.map((status) =>
          api<Row[]>(`/api/admin/${kind}?status=${status}&limit=1`).then(
            (r) => [kind, status, r.ok ? (r.meta?.total ?? 0) : null] as const,
          ),
        ),
      ),
    ).then((results) => {
      if (results.some(([, , n]) => n === null)) setFailed(true);
      const c = Object.fromEntries(KIND_KEYS.map((k) => [k, { draft: 0, published: 0, archived: 0 }])) as Counts;
      for (const [kind, status, n] of results) c[kind][status] = n ?? 0;
      setCounts(c);
    });

    api<Enquiry[]>("/api/admin/enquiries?status=new&limit=6").then((r) =>
      r.ok ? setEnquiries({ list: r.data, total: r.meta?.total ?? r.data.length }) : setFailed(true),
    );

    // Recently edited: the newest few of each kind, merged.
    Promise.all(
      (["places", "stories", "alerts"] as KindKey[]).map((kind) =>
        api<Row[]>(`/api/admin/${kind}?limit=6`).then((r) => (r.ok ? r.data.map((row) => ({ kind, row })) : [])),
      ),
    ).then((lists) =>
      setRecent(
        lists
          .flat()
          .sort((a, b) => b.row.updated_at.localeCompare(a.row.updated_at))
          .slice(0, 8),
      ),
    );
  }, []);

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Good to see you"
        description="What's live on Mumbai Local right now, and what's waiting for you."
      />

      <div className="adm-quick">
        {KIND_KEYS.map((k) => (
          <ButtonLink key={k} href={`/admin/${k}/new`} icon="plus" size="sm">
            New {KINDS[k].singular.toLowerCase()}
          </ButtonLink>
        ))}
      </div>

      {failed ? (
        <div className="adm-alert adm-alert-error" role="alert" style={{ marginBottom: 18 }}>
          Some numbers could not be loaded. Refresh to try again.
        </div>
      ) : null}

      <section className="adm-stats" aria-label="Content counts">
        {KIND_KEYS.map((k) => {
          const c = counts?.[k];
          const total = c ? c.draft + c.published + c.archived : 0;
          return (
            <CmsLink key={k} href={`/admin/${k}`} className="adm-card adm-stat">
              <span className="adm-stat-top">
                {KINDS[k].label}
                <Icon name={ICONS[k]} size={17} />
              </span>
              {c ? (
                <>
                  <span className="adm-stat-num">{total}</span>
                  <span className="adm-stat-bar" aria-hidden="true">
                    {total > 0
                      ? STATUSES.map((s) => (
                          <span key={s} className={`adm-bg-${s}`} style={{ width: `${(c[s] / total) * 100}%` }} />
                        ))
                      : null}
                  </span>
                  <span className="adm-stat-legend">
                    {STATUSES.map((s) => (
                      <span key={s}>
                        <span className={`adm-dot adm-bg-${s}`} />
                        {c[s]} {s}
                      </span>
                    ))}
                  </span>
                </>
              ) : (
                <>
                  <span className="adm-skeleton" style={{ height: 40, width: 60 }} />
                  <span className="adm-skeleton" style={{ height: 6 }} />
                </>
              )}
            </CmsLink>
          );
        })}
      </section>

      <div className="adm-grid-2">
        <section className="adm-card" aria-labelledby="recent-enquiries">
          <div className="adm-card-head">
            <h2 id="recent-enquiries" className="adm-card-title">
              New enquiries {enquiries ? <span style={{ color: "var(--muted)" }}>· {enquiries.total}</span> : null}
            </h2>
            <CmsLink href="/admin/enquiries" className="adm-card-link">
              View all
            </CmsLink>
          </div>
          {enquiries === null ? (
            <div className="adm-card-pad">
              <div className="adm-skeleton" style={{ height: 14, width: "70%" }} />
            </div>
          ) : enquiries.list.length === 0 ? (
            <EmptyState title="No enquiries yet">
              <p style={{ margin: 0 }}>Messages sent through the website&apos;s enquiry form appear here.</p>
            </EmptyState>
          ) : (
            <ul className="adm-feed">
              {enquiries.list.map((e) => (
                <li key={e.id}>
                  <div className="adm-feed-item">
                    <span className="adm-avatar" style={{ background: "#e6ece9", color: "#24453c" }} aria-hidden="true">
                      {e.name.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="adm-feed-main">
                      <div className="adm-feed-title">{e.name}</div>
                      <div className="adm-feed-sub">
                        {e.subject ? <>{e.subject} · </> : null}<a href={`mailto:${e.email}`}>{e.email}</a>
                      </div>
                    </div>
                    <span className="adm-feed-time">{timeAgo(e.created_at)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="adm-card" aria-labelledby="recent-edits">
          <div className="adm-card-head">
            <h2 id="recent-edits" className="adm-card-title">
              Recently edited
            </h2>
          </div>
          {recent === null ? (
            <div className="adm-card-pad">
              <div className="adm-skeleton" style={{ height: 14, width: "70%" }} />
            </div>
          ) : recent.length === 0 ? (
            <EmptyState title="Nothing here yet">
              <p style={{ margin: 0 }}>Create a place, story or alert to get started.</p>
            </EmptyState>
          ) : (
            <ul className="adm-feed">
              {recent.map(({ kind, row }) => (
                <li key={`${kind}-${row.id}`}>
                  <CmsLink href={`/admin/${kind}/${row.id}`} className="adm-feed-item">
                    <Icon name={ICONS[kind]} size={17} />
                    <div className="adm-feed-main">
                      <div className="adm-feed-title">{titleOf(KINDS[kind], row)}</div>
                      <div className="adm-feed-sub">
                        {KINDS[kind].singular} · edited {timeAgo(row.updated_at)}
                      </div>
                    </div>
                    <StatusBadge status={row.status} />
                  </CmsLink>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
