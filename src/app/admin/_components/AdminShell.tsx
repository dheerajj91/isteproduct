"use client";

import { CmsLink, confirmLeave } from "./CmsLink";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { api } from "../_lib/api";
import { FeedbackProvider } from "./feedback";
import { Icon, type IconName } from "./icons";

const NAV: { section: string; items: { href: string; label: string; icon: IconName }[] }[] = [
  { section: "", items: [{ href: "/admin", label: "Overview", icon: "home" }] },
  {
    section: "Content",
    items: [
      { href: "/admin/places", label: "Places", icon: "place" },
      { href: "/admin/events", label: "Events", icon: "event" },
      { href: "/admin/stories", label: "Stories", icon: "story" },
      { href: "/admin/alerts", label: "Alerts", icon: "alert" },
    ],
  },
  {
    section: "Library",
    items: [
      { href: "/admin/categories", label: "Categories", icon: "tag" },
      { href: "/admin/media", label: "Media", icon: "image" },
      { href: "/admin/enquiries", label: "Enquiries", icon: "inbox" },
    ],
  },
];

function Brand() {
  return (
    <CmsLink href="/admin" className="adm-brand">
      <span className="adm-brand-name">Mumbai Local</span>
      <span className="adm-brand-sub">Content studio</span>
    </CmsLink>
  );
}

export function AdminShell({ admin, children }: { admin: { name: string; email: string }; children: ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);


  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  async function signOut() {
    if (!confirmLeave()) return; // unsaved changes in the editor: ask first
    setSigningOut(true);
    await api("/api/admin/logout", { method: "POST" });
    // Full reload so no admin data stays in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload clears admin data from memory
    window.location.assign("/admin/login?signed_out=1");
  }

  return (
    <FeedbackProvider>
      <div className="adm-shell">
        <div className="adm-topbar">
          <Brand />
          <button
            type="button"
            className="adm-icon-btn"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="adm-sidebar"
            onClick={() => setMenuOpen(true)}
          >
            <Icon name="menu" />
          </button>
        </div>

        {menuOpen ? <div className="adm-scrim" onClick={() => setMenuOpen(false)} aria-hidden="true" /> : null}

        <aside id="adm-sidebar" className="adm-sidebar" data-open={menuOpen} aria-label="CMS navigation">
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
            <Brand />
            {menuOpen ? (
              <button type="button" className="adm-icon-btn" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
                <Icon name="close" />
              </button>
            ) : null}
          </div>

          <nav>
            {NAV.map((group) => (
              <div key={group.section || "main"}>
                {group.section ? <p className="adm-nav-label">{group.section}</p> : null}
                {group.items.map((item) => (
                  <CmsLink
                    key={item.href}
                    href={item.href}
                    className="adm-nav-link"
                    aria-current={isActive(item.href) ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    <Icon name={item.icon} />
                    {item.label}
                  </CmsLink>
                ))}
              </div>
            ))}
          </nav>

          <div className="adm-sidebar-foot">
            <div className="adm-user">
              <span className="adm-avatar" aria-hidden="true">
                {admin.name.slice(0, 1).toUpperCase()}
              </span>
              <div style={{ minWidth: 0 }}>
                <div className="adm-user-name">{admin.name}</div>
                <div className="adm-user-email">{admin.email}</div>
              </div>
            </div>
            <button type="button" className="adm-logout" onClick={signOut} disabled={signingOut}>
              <Icon name="logout" size={16} />
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </aside>

        <div className="adm-main">
          <div className="adm-main-inner">{children}</div>
        </div>
      </div>
    </FeedbackProvider>
  );
}
