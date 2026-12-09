"use client";
// Runs in the browser: checks the form as you fill it in and sends it.

import { useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { submitPage as t } from "@/content/site";
import { submitListing } from "@/lib/browser-data";
import { useToday } from "@/lib/browser-store";
import {
  checkImages, ELSEWHERE, EMPTY_FORM, FIELD_ORDER, LIMITS, SUBMISSION_TYPES, toSubmission, validate,
  type Errors, type Field, type FormValues,
} from "@/lib/submit";
import type { SubmissionType } from "@/lib/types";

type Area = { slug: string; name: string };
type Props = { areas: Area[]; initialType?: string | null; initialArea?: string | null };

/* The design's form styles ("Spot something?" in design v16) */
const labelCls = "mb-1.5 block text-[15px] font-bold";
const inputCls =
  "w-full rounded-lg border-2 border-indigo bg-cream px-3 py-[11px] text-base text-ink aria-invalid:border-[3px] aria-invalid:border-error";
const hintCls = "mb-1.5 text-sm text-grey";
const errorCls = "mt-1.5 text-sm font-bold text-error before:content-['⚠_']";

/** id of the input for a field (the cursor jumps there when it has a problem). */
const idOf = (f: Field) => (f === "type" ? "sf-type-event" : `sf-${f}`);

/** Label + hint + the field + its error message, all linked for screen readers. */
function Row({ field, label, required, hint, counter, error, children }: {
  field: Field;
  label: string;
  required?: boolean;
  hint?: string;
  counter?: string;
  error?: string;
  children: (a11y: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean; "aria-required"?: boolean }) => ReactNode;
}) {
  const id = idOf(field);
  const describedBy = [hint && `${id}-hint`, counter && `${id}-count`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={labelCls}>
        {label} <span className="font-normal text-grey">{required ? t.required : t.optional}</span>
        {counter && <span id={`${id}-count`} className="float-right font-normal text-grey">{counter}</span>}
      </label>
      {hint && <p id={`${id}-hint`} className={hintCls}>{hint}</p>}
      {children({ id, "aria-describedby": describedBy || undefined, "aria-invalid": error ? true : undefined, "aria-required": required || undefined })}
      {error && <p id={`${id}-error`} className={errorCls}>{error}</p>}
    </div>
  );
}

export function SubmitForm({ areas, initialType = null, initialArea = null }: Props) {
  const today = useToday(); // null until running in the browser
  const startValues = (): FormValues => ({
    ...EMPTY_FORM,
    type: SUBMISSION_TYPES.includes(initialType as SubmissionType) ? (initialType as SubmissionType) : "",
    area: areas.some((a) => a.slug === initialArea) ? initialArea! : "",
  });
  const [values, setValues] = useState<FormValues>(startValues);
  const [images, setImages] = useState<File[]>([]);
  const [imageError, setImageError] = useState<string>();
  const [tried, setTried] = useState(false); // after the first "Send", errors update as you type
  const [attempt, setAttempt] = useState(0); // a new error summary on each failed "Send"
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sentBy, setSentBy] = useState<string | null>(null); // name shown in the thank-you box
  const honeypot = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const thanks = useRef<HTMLDivElement>(null);
  const summaryId = useId();

  const errors: Errors = tried ? validate(values, today) : {};
  if (imageError) errors.images = imageError;
  const problems = FIELD_ORDER.filter((f) => errors[f] && f !== "images");

  // Move the cursor to the thank-you box so screen readers read it.
  useEffect(() => {
    if (sentBy !== null) thanks.current?.focus();
  }, [sentBy]);

  const set = (field: keyof FormValues) => (value: string) => setValues((v) => ({ ...v, [field]: value }));
  const focusField = (f: Field) => document.getElementById(idOf(f))?.focus();

  const chooseImages = (list: FileList | null) => {
    const result = checkImages(images, [...(list ?? [])]);
    setImages(result.files);
    setImageError(result.error);
    if (fileInput.current) fileInput.current.value = ""; // so the same file can be chosen again
  };
  const removeImage = (i: number) => {
    setImages(images.filter((_, n) => n !== i));
    setImageError(undefined);
    fileInput.current?.focus();
  };

  const clearForm = () => {
    setValues({ ...EMPTY_FORM });
    setImages([]);
    setImageError(undefined);
    setTried(false);
    setFailed(false);
  };

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (sending) return;
    // Spam trap: people never see this field, bots fill it in. Pretend it worked, save nothing.
    // (Real spam protection, server checks and rate limiting belong to the backend.)
    if (honeypot.current?.value) {
      clearForm();
      setSentBy("");
      return;
    }
    const found = validate(values, today);
    const first = FIELD_ORDER.find((f) => found[f]);
    if (first) {
      setTried(true);
      setAttempt((a) => a + 1);
      focusField(first);
      return;
    }
    setSending(true);
    const result = await submitListing(toSubmission(values, images));
    setSending(false);
    if (!result.ok) {
      setFailed(true);
      return;
    }
    const name = values.name.trim();
    clearForm();
    setSentBy(name);
  };

  const isEvent = values.type === "event";
  const todayIso = today === null ? undefined : new Date(today * 864e5).toISOString().slice(0, 10);

  return (
    <div className="grid flex-[2_1_340px] gap-5">
      {sentBy !== null && (
        <div
          ref={thanks}
          tabIndex={-1}
          role="status"
          className="rounded-2xl border-2 border-indigo bg-paper p-[22px] text-ink shadow-[6px_6px_0_var(--color-indigo)]"
        >
          <h2 className="text-[28px]">{t.success.title(sentBy || "")}</h2>
          <p className="mt-1">{t.success.text}</p>
          <p className="mt-2 text-sm text-grey">{t.success.savedLocally}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => { setSentBy(null); focusField("name"); }}>
            {t.success.another}
          </Button>
        </div>
      )}

      <form
        noValidate
        onSubmit={onSubmit}
        aria-describedby={problems.length ? summaryId : undefined}
        className="relative grid gap-4 rounded-2xl border-2 border-indigo bg-paper p-[22px] text-ink shadow-[6px_6px_0_var(--color-indigo)]"
      >
        {/* Error summary: read out on each failed "Send"; each line jumps to its field */}
        {problems.length > 0 && (
          <div key={attempt} id={summaryId} role="alert" className="rounded-lg border-[3px] border-error bg-cream p-3.5">
            <p className="font-bold text-error">{t.errors.summary(problems.length)}</p>
            <ul className="mt-1 grid gap-1 text-sm">
              {problems.map((f) => (
                <li key={f} className="flex gap-2">
                  <span aria-hidden="true">•</span>
                  <button type="button" onClick={() => focusField(f)} className="cursor-pointer text-left underline underline-offset-2">
                    {errors[f]}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Spam trap (hidden from people and screen readers) */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            {t.honeypot} <input ref={honeypot} name="website" type="text" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <Row field="name" label={t.fields.name} required error={errors.name}>
          {(a) => <input {...a} type="text" autoComplete="name" maxLength={LIMITS.name.max + 20} value={values.name} onChange={(e) => set("name")(e.target.value)} className={inputCls} />}
        </Row>

        <div className="grid gap-4 sm:grid-cols-2">
          <Row field="email" label={t.fields.email} required error={errors.email}>
            {(a) => <input {...a} type="email" autoComplete="email" inputMode="email" value={values.email} onChange={(e) => set("email")(e.target.value)} className={inputCls} />}
          </Row>
          <Row field="phone" label={t.fields.phone} error={errors.phone}>
            {(a) => <input {...a} type="tel" autoComplete="tel" value={values.phone} onChange={(e) => set("phone")(e.target.value)} className={inputCls} />}
          </Row>
        </div>

        {/* Submission type: the design's chip-style radio buttons (arrow keys move between them) */}
        <fieldset aria-describedby={errors.type ? "sf-type-error" : undefined} className="min-w-0">
          <legend className={labelCls}>
            {t.fields.type} <span className="font-normal text-grey">{t.required}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {SUBMISSION_TYPES.map((type) => (
              <label key={type} className="relative">
                <input
                  id={`sf-type-${type}`}
                  type="radio"
                  name="type"
                  value={type}
                  checked={values.type === type}
                  onChange={() => set("type")(type)}
                  className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
                <span className="inline-flex min-h-11 items-center rounded-full border-2 border-sand bg-cream px-4 text-sm font-medium peer-checked:border-indigo peer-checked:bg-indigo peer-checked:text-white peer-checked:before:mr-1 peer-checked:before:content-['✓'] peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ink">
                  {t.types[type]}
                </span>
              </label>
            ))}
          </div>
          {errors.type && <p id="sf-type-error" className={errorCls}>{errors.type}</p>}
        </fieldset>

        <Row field="title" label={t.fields.title} required hint={t.fields.titleHint} counter={t.counter(values.title.length, LIMITS.title.max)} error={errors.title}>
          {(a) => <input {...a} type="text" maxLength={LIMITS.title.max} value={values.title} onChange={(e) => set("title")(e.target.value)} className={inputCls} />}
        </Row>

        <Row field="description" label={t.fields.description} required hint={t.fields.descriptionHint} counter={t.counter(values.description.length, LIMITS.description.max)} error={errors.description}>
          {(a) => <textarea {...a} rows={5} maxLength={LIMITS.description.max} value={values.description} onChange={(e) => set("description")(e.target.value)} className={inputCls} />}
        </Row>

        <Row field="links" label={t.fields.links} hint={t.fields.linksHint} error={errors.links}>
          {(a) => <textarea {...a} rows={3} inputMode="url" placeholder="https://" value={values.links} onChange={(e) => set("links")(e.target.value)} className={inputCls} />}
        </Row>

        <Row field="area" label={t.fields.area} required error={errors.area}>
          {(a) => (
            <select {...a} value={values.area} onChange={(e) => set("area")(e.target.value)} className={inputCls}>
              <option value="">{t.fields.areaChoose}</option>
              {areas.map((ar) => <option key={ar.slug} value={ar.slug}>{ar.name}</option>)}
              <option value={ELSEWHERE}>{t.fields.areaElsewhere}</option>
            </select>
          )}
        </Row>

        {/* Only for events */}
        {isEvent && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Row field="eventDate" label={t.fields.eventDate} required error={errors.eventDate}>
              {(a) => <input {...a} type="date" min={todayIso} value={values.eventDate} onChange={(e) => set("eventDate")(e.target.value)} className={inputCls} />}
            </Row>
            <Row field="eventTime" label={t.fields.eventTime} required error={errors.eventTime}>
              {(a) => <input {...a} type="time" value={values.eventTime} onChange={(e) => set("eventTime")(e.target.value)} className={inputCls} />}
            </Row>
          </div>
        )}

        <Row field="images" label={t.fields.images} hint={t.fields.imagesHint} error={errors.images}>
          {(a) => (
            <input
              {...a}
              ref={fileInput}
              type="file"
              multiple
              accept={LIMITS.imageTypes.join(",")}
              disabled={images.length >= LIMITS.images}
              onChange={(e) => chooseImages(e.target.files)}
              className="block w-full text-sm file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-lg file:border-2 file:border-indigo file:bg-transparent file:px-4 file:font-bold file:text-indigo disabled:opacity-60"
            />
          )}
        </Row>
        {images.length > 0 && (
          <ul className="-mt-2 grid gap-2">
            {images.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-cream px-3 py-1.5 text-sm">
                <span className="min-w-0 truncate">{f.name} · {Math.max(1, Math.round(f.size / 1024))} KB</span>
                <button type="button" aria-label={t.fields.remove(f.name)} onClick={() => removeImage(i)} className="min-h-11 shrink-0 cursor-pointer px-2 font-bold text-verm-dark underline">
                  {t.fields.removeShort}
                </button>
              </li>
            ))}
          </ul>
        )}

        {failed && <p role="alert" className={errorCls}>{t.errors.failed}</p>}

        <Button type="submit" variant="dark" disabled={sending} className="justify-self-start disabled:opacity-70">
          {sending ? t.sending : t.send}
        </Button>
      </form>
    </div>
  );
}

/** Same, but reads ?type=place and ?area=bandra from the address (from the Places and area pages). */
export function SubmitFormFromUrl(props: Props) {
  const params = useSearchParams();
  return <SubmitForm {...props} initialType={params.get("type")} initialArea={params.get("area")} />;
}
