"use client";
// "use client" = this component runs in the browser too, because it
// reacts to clicks (opening the mobile menu) and to the current page.

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { header, navLinks, submitLink, type NavLink } from "@/content/site";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Doodle } from "@/components/ui/Doodle";

/** Is this link the page we're on? ("/" only matches the homepage exactly.) */
const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);

// The strip of tape on top of each sticker tab.
const tape =
  "before:absolute before:-top-[9px] before:left-1/2 before:h-3 before:w-[34px] before:-translate-x-1/2 before:-rotate-3 before:border before:border-dashed before:border-ink/30 before:bg-tape before:content-['']";

/** One taped "sticker" link, used in both the desktop bar and the mobile menu. */
function StickerTab({ link, active, mobile, onClick }: {
  link: NavLink; active: boolean; mobile?: boolean; onClick?: () => void;
}) {
  const tilt = active
    ? "-translate-y-[5px] rotate-0 bg-gold shadow-[4px_6px_0_var(--color-ink)]"
    : "bg-paper shadow-sticker -rotate-[1.6deg] even:rotate-[1.3deg] hover:-translate-y-[3px] hover:rotate-0";
  return (
    <Link
      href={link.href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`relative flex items-center gap-2 whitespace-nowrap rounded-md border-2 border-ink font-bold text-ink transition-transform ${tape} ${tilt} ${
        mobile ? "px-4 py-3 text-base" : "px-3 py-2 text-sm"
      }`}
    >
      <Doodle
        name={link.icon}
        className={mobile ? "h-[22px] w-[26px]" : "hidden h-[22px] w-[26px] 2xl:block"}
      />
      {link.label}
    </Link>
  );
}

function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-none stroke-current stroke-2">
      <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" strokeLinejoin="round" />
    </svg>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);

  // Close the mobile menu when Escape is pressed.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header id="top">
      <Container className="flex h-[76px] items-center justify-between gap-3 lg:h-[88px]">
        {/* Logo */}
        <Link href="/" onClick={close} className="shrink-0">
          <Image src="/logo.webp" alt="Mumbai Local home" width={64} height={64} preload className="h-14 w-14 lg:h-16 lg:w-16" />
        </Link>

        {/* Desktop links (laptop and wider) */}
        <nav aria-label="Main" className="hidden items-center gap-3 lg:flex xl:gap-4">
          {navLinks.map((link) => (
            <StickerTab key={link.href} link={link} active={isActive(pathname, link.href)} />
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* "My Local" saved list: looks right now, will work in a later step */}
          <button
            type="button"
            title="Coming soon"
            aria-label={`${header.myLocal}, 0 saved`}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border-2 border-indigo px-3 text-[15px] font-bold text-indigo hover:bg-paper"
          >
            <HeartIcon />
            <span className="hidden sm:inline">{header.myLocal}</span>
            <span aria-hidden="true" className="grid h-[22px] min-w-[22px] place-items-center rounded-full bg-gold px-1.5 text-xs text-ink">
              0
            </span>
          </button>

          {/* Wrapped in a div so "hidden" doesn't fight the Button's own display style */}
          <div className="hidden lg:block">
            <Button href={submitLink.href} size="sm" className="whitespace-nowrap xl:px-5 xl:py-3">
              {submitLink.label}
            </Button>
          </div>

          {/* Hamburger button (phones and tablets only) */}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? header.closeMenu : header.openMenu}
            className="grid h-11 w-11 cursor-pointer place-items-center rounded-lg border-2 border-ink bg-paper shadow-sticker lg:hidden"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6 stroke-ink stroke-[2.5]" strokeLinecap="round">
              {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </Container>

      {/* Mobile menu: opens below the header */}
      {menuOpen && (
        <nav id="mobile-menu" aria-label="Main" className="border-y-[3px] border-ink bg-paper lg:hidden">
          <Container className="grid gap-4 py-6 sm:grid-cols-2">
            {navLinks.map((link) => (
              <StickerTab key={link.href} link={link} mobile active={isActive(pathname, link.href)} onClick={close} />
            ))}
            <Link
              href={submitLink.href}
              onClick={close}
              className="rounded-lg border-2 border-verm-dark bg-verm-dark px-4 py-3 text-center font-bold text-white sm:col-span-2"
            >
              {submitLink.label}
            </Link>
          </Container>
        </nav>
      )}
    </header>
  );
}
