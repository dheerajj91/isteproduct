"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { Button, Field } from "../_components/ui";
import { api } from "../_lib/api";

/** Only allow redirects back into the CMS (never to another site). */
function safeNext(value: string | null) {
  return value && value.startsWith("/admin") && !value.startsWith("//") && !value.startsWith("/admin/login")
    ? value
    : "/admin";
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const notAdmin = params.get("error") === "not_admin";
  const signedOut = params.get("signed_out") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Already signed in as the admin? Skip the form.
  useEffect(() => {
    if (notAdmin) return;
    let cancelled = false;
    fetch("/api/admin/me", { cache: "no-store" }).then((res) => {
      if (!cancelled && res.ok) router.replace(next);
    });
    return () => {
      cancelled = true;
    };
  }, [next, notAdmin, router]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const result = await api("/api/admin/login", { method: "POST", json: { email, password } });
    if (result.ok) {
      router.replace(next);
      router.refresh();
      return;
    }
    setBusy(false);
    setError(
      result.status === 401
        ? "That email and password don't match."
        : result.status === 403
          ? "This account isn't the site administrator."
          : result.error.message,
    );
  }

  return (
    <form className="adm-login-form" onSubmit={onSubmit} noValidate>
      <div>
        <p className="adm-eyebrow">Content studio</p>
        <h1 className="adm-page-title">Sign in</h1>
        <p className="adm-page-desc">Use the administrator account to manage Mumbai Local.</p>
      </div>

      {notAdmin ? (
        <div className="adm-alert adm-alert-warn" role="alert">
          You&apos;re signed in with an account that isn&apos;t the site administrator. Sign in with the admin account.
        </div>
      ) : null}
      {signedOut ? <div className="adm-alert adm-alert-info">You&apos;ve been signed out.</div> : null}
      {error ? (
        <div className="adm-alert adm-alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <Field label="Email" htmlFor="email">
        <input
          id="email"
          className="adm-input"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>
      <Field label="Password" htmlFor="password">
        <input
          id="password"
          className="adm-input"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      <Button type="submit" variant="primary" block busy={busy} disabled={!email || !password}>
        Sign in
      </Button>
    </form>
  );
}
