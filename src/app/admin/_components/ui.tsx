"use client";

import { CmsLink } from "./CmsLink";
import type { ComponentProps, ReactNode } from "react";

import type { ApiMeta } from "../_lib/api";
import { STATUS_LABEL, type Status } from "../_lib/kinds";
import { Icon, type IconName } from "./icons";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "danger-ghost";

const btnClass = (variant: Variant, size?: "sm", block?: boolean, extra?: string) =>
  ["adm-btn", `adm-btn-${variant}`, size === "sm" && "adm-btn-sm", block && "adm-btn-block", extra]
    .filter(Boolean)
    .join(" ");

export function Button({
  variant = "secondary",
  size,
  block,
  icon,
  busy,
  children,
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: "sm"; block?: boolean; icon?: IconName; busy?: boolean }) {
  return (
    <button
      type="button"
      className={btnClass(variant, size, block, className)}
      disabled={busy || props.disabled}
      aria-busy={busy || undefined}
      {...props}
    >
      {busy ? <span className="adm-spinner" /> : icon ? <Icon name={icon} size={16} /> : null}
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "secondary",
  size,
  icon,
  children,
}: {
  href: string;
  variant?: Variant;
  size?: "sm";
  icon?: IconName;
  children: ReactNode;
}) {
  return (
    <CmsLink href={href} className={btnClass(variant, size)}>
      {icon ? <Icon name={icon} size={16} /> : null}
      {children}
    </CmsLink>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  back,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="adm-page-head">
      <div>
        {back ? (
          <CmsLink href={back.href} className="adm-back">
            <Icon name="back" size={15} />
            {back.label}
          </CmsLink>
        ) : null}
        {eyebrow ? <p className="adm-eyebrow">{eyebrow}</p> : null}
        <h1 className="adm-page-title">{title}</h1>
        {description ? <p className="adm-page-desc">{description}</p> : null}
      </div>
      {actions ? <div className="adm-page-actions">{actions}</div> : null}
    </header>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`adm-badge adm-badge-${status}`}>{STATUS_LABEL[status]}</span>;
}

export function Badge({ tone = "muted", children }: { tone?: string; children: ReactNode }) {
  return <span className={`adm-badge adm-badge-plain adm-badge-${tone}`}>{children}</span>;
}

export function Pagination({ meta, onPage }: { meta?: ApiMeta; onPage: (page: number) => void }) {
  if (!meta || !meta.total_pages || meta.total_pages <= 1) {
    return meta && meta.total > 0 ? (
      <div className="adm-pager">
        <span>
          {meta.total} {meta.total === 1 ? "item" : "items"}
        </span>
      </div>
    ) : null;
  }
  const first = (meta.page - 1) * meta.limit + 1;
  const last = Math.min(meta.page * meta.limit, meta.total);
  return (
    <nav className="adm-pager" aria-label="Pagination">
      <span>
        {first}–{last} of {meta.total}
      </span>
      <div className="adm-pager-buttons">
        <Button size="sm" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>
          Previous
        </Button>
        <Button size="sm" disabled={meta.page >= meta.total_pages} onClick={() => onPage(meta.page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="adm-empty">
      <p className="adm-empty-title">{title}</p>
      {children}
    </div>
  );
}

export function SkeletonRows({ count = 5 }: { count?: number }) {
  return (
    <ul className="adm-rows" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="adm-row">
          <div className="adm-thumb adm-skeleton" />
          <div style={{ display: "grid", gap: 6 }}>
            <div className="adm-skeleton" style={{ height: 14, width: "45%" }} />
            <div className="adm-skeleton" style={{ height: 11, width: "30%" }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div className="adm-alert adm-alert-error" role="alert">
      {children}
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  optional,
  help,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  optional?: boolean;
  help?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="adm-field">
      <label className="adm-label" htmlFor={htmlFor}>
        {label}
        {optional ? <span className="adm-label-opt">Optional</span> : null}
      </label>
      {children}
      {error ? (
        <p className="adm-error" id={htmlFor ? `${htmlFor}-error` : undefined}>
          {error}
        </p>
      ) : help ? (
        <p className="adm-help">{help}</p>
      ) : null}
    </div>
  );
}
