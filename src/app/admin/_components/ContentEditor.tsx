"use client";

import { CmsLink, hasUnsavedChanges, setUnsavedChanges } from "./CmsLink";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import { api } from "../_lib/api";
import { formatDateTime, fromLocalInput, toLocalInput } from "../_lib/format";
import { KINDS, STATUS_LABEL, STATUSES, titleOf, type Field as FieldDef, type KindKey, type Row, type Status } from "../_lib/kinds";
import { useFeedback } from "./feedback";
import { useAreas } from "./hooks";
import { ImageField, type Uploaded } from "./ImageField";
import { Button, EmptyState, ErrorNote, Field, PageHeader, StatusBadge } from "./ui";

type Values = Record<string, unknown> & { status: Status };
type Option = { id: string; name: string; slug: string; status?: Status };

/** Form values for a new record, or for an existing one. */
function toValues(fields: FieldDef[], row: Row | null, imageUrlField?: string): Values {
  const values: Values = { status: row?.status ?? "draft" };
  for (const f of fields) {
    const raw = row?.[f.name];
    switch (f.type) {
      case "datetime":
        values[f.name] = toLocalInput(raw as string | null);
        break;
      case "categories":
        values[f.name] = (row?.categories ?? []).map((c) => c.id);
        break;
      case "image":
        values[f.name] =
          raw && imageUrlField ? ({ path: raw as string, url: row?.[imageUrlField] as string } satisfies Uploaded) : null;
        break;
      case "select":
        // With emptyLabel, null shows as the empty choice ("Not known").
        values[f.name] = (raw as string) ?? (f.emptyLabel !== undefined ? "" : (f.options[0]?.value ?? ""));
        break;
      case "yesno":
        values[f.name] = raw === true ? "yes" : raw === false ? "no" : "";
        break;
      default:
        values[f.name] = (raw as string | null) ?? "";
    }
  }
  return values;
}

/** Turns form values into the JSON body the admin API expects. */
function toPayload(fields: FieldDef[], values: Values, isNew: boolean) {
  const body: Record<string, unknown> = { status: values.status };
  for (const f of fields) {
    const v = values[f.name];
    switch (f.type) {
      case "title":
        body[f.name] = String(v).trim();
        break;
      case "slug": {
        const slug = String(v).trim();
        if (slug || !isNew) body[f.name] = slug; // empty on create: the API builds one
        break;
      }
      case "markdown":
        body[f.name] = String(v);
        break;
      case "text":
      case "textarea": {
        const text = String(v).trim();
        body[f.name] = text || (f.required ? "" : null);
        break;
      }
      case "url":
      case "area":
      case "venue":
      case "topic":
        body[f.name] = String(v).trim() || null;
        break;
      case "datetime":
        body[f.name] = fromLocalInput(String(v));
        break;
      case "select":
        body[f.name] = f.emptyLabel !== undefined && v === "" ? null : v;
        break;
      case "yesno":
        body[f.name] = v === "yes" ? true : v === "no" ? false : null;
        break;
      case "categories":
        body.category_ids = v;
        break;
      case "image":
        body[f.name] = (v as Uploaded | null)?.path ?? null;
        break;
    }
  }
  return body;
}

export function ContentEditor({ kindKey, id }: { kindKey: KindKey; id?: string }) {
  const kind = KINDS[kindKey];
  const fields = useMemo(() => [...kind.main, ...kind.side], [kind]);
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const areas = useAreas();
  const isNew = !id;

  const [row, setRow] = useState<Row | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "missing" | "error">(isNew ? "ready" : "loading");
  const [values, setValues] = useState<Values>(() => toValues(fields, null));
  const [saved, setSaved] = useState<Values>(() => toValues(fields, null));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sessionEnded, setSessionEnded] = useState(false);
  // This form only: Next.js may keep the previous CMS page hidden in the page too.
  const formRef = useRef<HTMLFormElement>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [categories, setCategories] = useState<Option[]>([]);
  const [venues, setVenues] = useState<Option[]>([]);
  const [topics, setTopics] = useState<Option[]>([]);

  const categoryField = fields.find((f) => f.type === "categories");
  const hasVenue = fields.some((f) => f.type === "venue");
  const hasTopic = fields.some((f) => f.type === "topic");

  // Load the record being edited.
  useEffect(() => {
    if (!id) return;
    api<Row>(`/api/admin/${kind.key}/${id}`).then((r) => {
      if (r.ok) {
        const v = toValues(fields, r.data, kind.imageUrlField);
        setRow(r.data);
        setValues(v);
        setSaved(v);
        setLoadState("ready");
      } else {
        setLoadState(r.status === 404 || r.status === 400 ? "missing" : "error");
      }
    });
  }, [id, kind, fields]);

  // Options for the category chips and the venue menu.
  useEffect(() => {
    if (categoryField?.type === "categories") {
      api<Option[]>(`/api/admin/categories?type=${categoryField.categoryType}&limit=100`).then(
        (r) => r.ok && setCategories(r.data),
      );
    }
    if (hasVenue) {
      api<Option[]>("/api/admin/places?limit=100").then((r) => r.ok && setVenues(r.data));
    }
    if (hasTopic) {
      api<Option[]>("/api/admin/topics?limit=100").then((r) => r.ok && setTopics(r.data));
    }
  }, [categoryField, hasVenue, hasTopic]);

  const dirty = JSON.stringify(values) !== JSON.stringify(saved);

  // Unsaved changes: CMS links ask before leaving (see CmsLink.tsx), and the
  // browser asks before the tab is closed or reloaded, so work isn't lost by accident.
  useEffect(() => {
    setUnsavedChanges(dirty);
    if (!dirty) return;
    // Skipped if the editor already said "leave" (e.g. Sign out), so they aren't asked twice.
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges()) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      setUnsavedChanges(false);
    };
  }, [dirty]);
  const set = (name: string, value: unknown) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => {
      if (!e[name]) return e;
      const rest = { ...e };
      delete rest[name];
      return rest;
    });
  };

  async function save(event?: FormEvent, statusOverride?: Status) {
    event?.preventDefault();
    const next = statusOverride ? { ...values, status: statusOverride } : values;
    setSaving(true);
    setFormError(null);
    setSessionEnded(false);
    const body = toPayload(fields, next, isNew);
    // redirectOnSignOut: false = if the session has ended, stay here so the text isn't lost.
    const result = isNew
      ? await api<Row>(`/api/admin/${kind.key}`, { method: "POST", json: body, redirectOnSignOut: false })
      : await api<Row>(`/api/admin/${kind.key}/${id}`, { method: "PATCH", json: body, redirectOnSignOut: false });
    setSaving(false);

    if (!result.ok && result.status === 401) {
      setSessionEnded(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (!result.ok) {
      const fieldErrors = { ...(result.error.details?.fields ?? {}) };
      if (fieldErrors.category_ids && categoryField) fieldErrors[categoryField.name] = fieldErrors.category_ids;
      setErrors(fieldErrors);
      setFormError(
        result.status === 409
          ? "Another item already uses this slug, or a linked item no longer exists. Change the slug and try again."
          : fieldErrors._ ?? result.error.message,
      );
      // Bring the first field with a problem into view (long forms on a phone).
      requestAnimationFrame(() => {
        const first = formRef.current?.querySelector<HTMLElement>("[aria-invalid=\"true\"]");
        if (first) first.focus();
        else window.scrollTo({ top: 0, behavior: "smooth" });
      });
      return;
    }

    if (isNew) {
      toast(`${kind.singular} created.`);
      router.replace(`/admin/${kind.key}/${result.data.id}`);
      return;
    }
    const v = toValues(fields, result.data, kind.imageUrlField);
    setRow(result.data);
    setValues(v);
    setSaved(v);
    setErrors({});
    toast(statusOverride ? `${kind.singular} ${STATUS_LABEL[statusOverride].toLowerCase()}.` : "Changes saved.");
  }

  async function remove() {
    if (!row) return;
    const ok = await confirm({
      title: `Delete this ${kind.singular.toLowerCase()}?`,
      message: (
        <>
          <strong>{titleOf(kind, row)}</strong> will be deleted permanently, along with its image if nothing else uses
          it. To hide it but keep it, archive it instead.
        </>
      ),
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    setDeleting(true);
    const result = await api(`/api/admin/${kind.key}/${row.id}`, { method: "DELETE" });
    setDeleting(false);
    if (!result.ok) return toast(result.error.message, "error");
    toast(`Deleted “${titleOf(kind, row)}”.`);
    router.replace(`/admin/${kind.key}`);
  }

  const back = { href: `/admin/${kind.key}`, label: `All ${kind.label.toLowerCase()}` };

  if (loadState === "missing") {
    return (
      <>
        <PageHeader back={back} title="Not found" />
        <EmptyState title={`This ${kind.singular.toLowerCase()} doesn't exist`}>
          <p style={{ margin: 0 }}>It may have been deleted.</p>
        </EmptyState>
      </>
    );
  }
  if (loadState === "error") {
    return (
      <>
        <PageHeader back={back} title={kind.singular} />
        <ErrorNote>Could not load this {kind.singular.toLowerCase()}. Refresh to try again.</ErrorNote>
      </>
    );
  }
  if (loadState === "loading") {
    return (
      <>
        <PageHeader back={back} title="Loading…" />
        <div className="adm-card adm-card-pad">
          <div className="adm-skeleton" style={{ height: 40, width: "60%" }} />
        </div>
      </>
    );
  }

  const renderField = (f: FieldDef) => {
    const fid = `f-${f.name}`;
    // The API names the database column ("google_maps_url must be …"); show the field's label instead.
    const err = errors[f.name]?.replace(/^[a-z_]+\b/, (word) => (word === f.name || word.includes("_") ? f.label : word));
    const common = {
      id: fid,
      "aria-invalid": err ? true : undefined,
      "aria-describedby": err ? `${fid}-error` : undefined,
    } as const;
    const str = (values[f.name] as string) ?? "";

    switch (f.type) {
      case "title":
        return (
          <Field key={f.name} label={f.label} htmlFor={fid} error={err}>
            <input
              {...common}
              className="adm-input adm-input-title"
              required
              maxLength={f.max}
              value={str}
              onChange={(e) => set(f.name, e.target.value)}
            />
          </Field>
        );
      case "slug":
        return (
          <Field
            key={f.name}
            label={f.label}
            htmlFor={fid}
            optional={isNew}
            error={err}
            help={
              isNew
                ? "Leave empty to build it from the title. Lowercase letters, numbers and hyphens."
                : saved.status === "published"
                  ? "Careful: changing it changes the page's web address, so links people already shared will stop working."
                  : "Changing it changes the page's web address."
            }
          >
            <div className="adm-input-prefix">
              <span>{kind.publicPath ?? `/${kind.key}`}/</span>
              <input
                {...common}
                className="adm-input"
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                value={str}
                placeholder={isNew ? "built-from-the-title" : undefined}
                onChange={(e) => set(f.name, e.target.value.toLowerCase())}
              />
            </div>
          </Field>
        );
      case "text":
        return (
          <Field key={f.name} label={f.label} htmlFor={fid} optional={!f.required} error={err} help={f.help}>
            <input
              {...common}
              className="adm-input"
              maxLength={f.max}
              placeholder={f.placeholder}
              value={str}
              onChange={(e) => set(f.name, e.target.value)}
            />
          </Field>
        );
      case "textarea":
        return (
          <Field key={f.name} label={f.label} htmlFor={fid} optional={!f.required} error={err} help={f.help}>
            <textarea
              {...common}
              className="adm-textarea"
              rows={f.rows}
              maxLength={f.max}
              required={f.required}
              value={str}
              onChange={(e) => set(f.name, e.target.value)}
            />
            <span className="adm-count">
              {str.length} / {f.max}
            </span>
          </Field>
        );
      case "markdown":
        return (
          <Field
            key={f.name}
            label={f.label}
            htmlFor={fid}
            error={err}
            help={
              <>
                Written in Markdown: <code># Heading</code>, <code>**bold**</code>, <code>*italic*</code>,{" "}
                <code>[link](https://…)</code>, <code>- list item</code>.
              </>
            }
          >
            <textarea
              {...common}
              className="adm-textarea adm-textarea-md"
              rows={18}
              maxLength={f.max}
              value={str}
              onChange={(e) => set(f.name, e.target.value)}
            />
            <span className="adm-count">{str.trim() ? str.trim().split(/\s+/).length : 0} words</span>
          </Field>
        );
      case "url":
        return (
          <Field key={f.name} label={f.label} htmlFor={fid} optional error={err} help={f.help}>
            <input
              {...common}
              className="adm-input"
              type="url"
              placeholder={f.placeholder}
              value={str}
              onChange={(e) => set(f.name, e.target.value)}
            />
          </Field>
        );
      case "datetime":
        return (
          <Field key={f.name} label={f.label} htmlFor={fid} optional={!f.required} error={err} help={f.help}>
            <input
              {...common}
              className="adm-input"
              type="datetime-local"
              required={f.required}
              value={str}
              onChange={(e) => set(f.name, e.target.value)}
            />
          </Field>
        );
      case "area":
        return (
          <Field key={f.name} label={f.label} htmlFor={fid} optional={!f.required} error={err} help={f.help}>
            <select
              {...common}
              className="adm-select"
              required={f.required}
              value={str}
              onChange={(e) => set(f.name, e.target.value)}
            >
              <option value="">{f.required ? "Choose an area…" : (f.emptyLabel ?? "None")}</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </Field>
        );
      case "topic":
        return (
          <Field key={f.name} label={f.label} htmlFor={fid} optional error={err} help={f.help}>
            <select {...common} className="adm-select" value={str} onChange={(e) => set(f.name, e.target.value)}>
              <option value="">No topic</option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </Field>
        );
      case "venue":
        return (
          <Field
            key={f.name}
            label={f.label}
            htmlFor={fid}
            optional
            error={err}
            help="A place from the Places section. Only shown publicly if that place is published."
          >
            <select {...common} className="adm-select" value={str} onChange={(e) => set(f.name, e.target.value)}>
              <option value="">No venue</option>
              {venues.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.status && p.status !== "published" ? ` (${STATUS_LABEL[p.status].toLowerCase()})` : ""}
                </option>
              ))}
            </select>
          </Field>
        );
      case "select":
        return (
          <Field
            key={f.name}
            label={f.label}
            htmlFor={fid}
            optional={f.emptyLabel !== undefined}
            error={err}
            help={f.help}
          >
            <select {...common} className="adm-select" value={str} onChange={(e) => set(f.name, e.target.value)}>
              {f.emptyLabel !== undefined ? <option value="">{f.emptyLabel}</option> : null}
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>
        );
      case "yesno":
        return (
          <fieldset
            key={f.name}
            className="adm-field"
            style={{ border: 0, padding: 0, margin: 0 }}
            aria-describedby={err ? `${fid}-error` : undefined}
          >
            <legend className="adm-label" style={{ marginBottom: 6 }}>
              {f.label}
              <span className="adm-label-opt">Optional</span>
            </legend>
            <div className="adm-segment">
              {(
                [
                  ["yes", "Yes"],
                  ["no", "No"],
                  ["", "Not known"],
                ] as const
              ).map(([value, label]) => (
                <label key={value || "unknown"}>
                  <input
                    type="radio"
                    name={f.name}
                    value={value}
                    checked={str === value}
                    onChange={() => set(f.name, value)}
                  />
                  {label}
                </label>
              ))}
            </div>
            {f.help ? <p className="adm-help">{f.help}</p> : null}
            {err ? (
              <p id={`${fid}-error`} className="adm-error">
                {err}
              </p>
            ) : null}
          </fieldset>
        );
      case "categories": {
        const selected = (values[f.name] as string[]) ?? [];
        return (
          <fieldset key={f.name} className="adm-field" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="adm-label" style={{ marginBottom: 6 }}>
              {f.label}
              <span className="adm-label-opt">Optional</span>
            </legend>
            {categories.length ? (
              <div className="adm-checks">
                {categories.map((c) => (
                  <label key={c.id} className="adm-chip">
                    <input
                      type="checkbox"
                      checked={selected.includes(c.id)}
                      onChange={(e) =>
                        set(f.name, e.target.checked ? [...selected, c.id] : selected.filter((x) => x !== c.id))
                      }
                    />
                    {c.name}
                  </label>
                ))}
              </div>
            ) : (
              <p className="adm-help">
                No {f.categoryType} categories yet. <CmsLink href="/admin/categories">Create some</CmsLink>.
              </p>
            )}
            {err ? <p className="adm-error">{err}</p> : null}
          </fieldset>
        );
      }
      case "image":
        return (
          <Field key={f.name} label={f.label} htmlFor={fid} optional error={err}>
            <ImageField
              id={fid}
              folder={f.folder}
              value={values[f.name] as Uploaded | null}
              onChange={(image) => set(f.name, image)}
            />
          </Field>
        );
    }
  };

  const title = isNew ? `New ${kind.singular.toLowerCase()}` : titleOf(kind, row!);
  const expired = kind.key === "alerts" && row?.expires_at && new Date(row.expires_at as string) < new Date();

  return (
    <form ref={formRef} onSubmit={(e) => save(e)}>
      <PageHeader
        back={back}
        eyebrow={isNew ? kind.label : `${kind.singular} · ${STATUS_LABEL[saved.status]}`}
        title={title}
        actions={
          <div className="adm-form-bar">
            {dirty ? <span className="adm-dirty">Unsaved changes</span> : null}
            {!isNew ? (
              <Button variant="danger-ghost" icon="trash" busy={deleting} onClick={remove}>
                Delete
              </Button>
            ) : null}
            <Button type="submit" variant="primary" busy={saving} disabled={!isNew && !dirty}>
              {isNew ? `Create ${kind.singular.toLowerCase()}` : "Save changes"}
            </Button>
          </div>
        }
      />

      {sessionEnded ? (
        <ErrorNote>
          Your session has ended, so nothing was saved. Your changes are still here:{" "}
          <a href="/admin/login" target="_blank" rel="noopener">
            sign in again in a new tab
          </a>
          , then come back and press Save.
        </ErrorNote>
      ) : null}
      {formError ? <ErrorNote>{formError}</ErrorNote> : null}

      <div className="adm-form-grid" style={{ marginTop: formError || sessionEnded ? 16 : 0 }}>
        <div className="adm-card adm-card-pad adm-form-col">{kind.main.map(renderField)}</div>

        <div className="adm-side-sticky">
          <div className="adm-card adm-card-pad adm-form-col">
            <fieldset className="adm-field" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="adm-label" style={{ marginBottom: 6 }}>
                Status
              </legend>
              <div className="adm-segment">
                {STATUSES.map((s) => (
                  <label key={s}>
                    <input
                      type="radio"
                      name="status"
                      value={s}
                      checked={values.status === s}
                      onChange={() => set("status", s)}
                    />
                    {STATUS_LABEL[s]}
                  </label>
                ))}
              </div>
              <p className="adm-help">
                {values.status === "published"
                  ? "Visible on the website once saved."
                  : values.status === "draft"
                    ? "Only you can see drafts."
                    : "Hidden from the website, kept here for reference."}
              </p>
            </fieldset>
            {!isNew && saved.status !== "published" ? (
              <Button variant="secondary" icon="check" busy={saving} onClick={() => save(undefined, "published")}>
                Save &amp; publish
              </Button>
            ) : null}
            {row ? (
              <dl className="adm-meta-list">
                <div>
                  <dt>Status</dt>
                  <dd>
                    <StatusBadge status={row.status} />
                  </dd>
                </div>
                {saved.status === "published" && kind.publicPath && row.slug ? (
                  <div>
                    <dt>Website</dt>
                    <dd>
                      <a href={`${kind.publicPath}/${row.slug as string}`} target="_blank" rel="noopener">
                        View on website ↗
                      </a>
                    </dd>
                  </div>
                ) : null}
                {expired ? (
                  <div>
                    <dt>Website</dt>
                    <dd>Expired: not shown</dd>
                  </div>
                ) : null}
                {row.published_at ? (
                  <div>
                    <dt>First published</dt>
                    <dd>{formatDateTime(row.published_at as string)}</dd>
                  </div>
                ) : null}
                <div>
                  <dt>Created</dt>
                  <dd>{formatDateTime(row.created_at)}</dd>
                </div>
                <div>
                  <dt>Last edited</dt>
                  <dd>{formatDateTime(row.updated_at)}</dd>
                </div>
              </dl>
            ) : null}
          </div>

          {kind.side.length ? <div className="adm-card adm-card-pad adm-form-col">{kind.side.map(renderField)}</div> : null}
        </div>
      </div>
    </form>
  );
}
