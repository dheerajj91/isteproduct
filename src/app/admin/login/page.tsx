import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="adm-login">
      <section className="adm-login-art" aria-hidden="true">
        <div className="adm-brand" style={{ padding: 0 }}>
          <span className="adm-brand-name">Mumbai Local</span>
          <span className="adm-brand-sub">Content studio</span>
        </div>
        <p className="adm-login-quote">
          Every lane has a story. <em>Publish it.</em>
        </p>
        <p style={{ position: "relative", zIndex: 1, color: "var(--sidebar-muted)", margin: 0, fontSize: 13 }}>
          Private area for the site administrator.
        </p>
      </section>
      <section className="adm-login-panel">
        <Suspense>
          <LoginForm />
        </Suspense>
      </section>
    </div>
  );
}
