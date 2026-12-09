"use client";
// "use client" = this component runs in the browser too, because it
// highlights the tab of the page we're on.

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { header, navLinks, submitLink, type NavLink } from "@/content/site";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Doodle } from "@/components/ui/Doodle";
import { MyLocalNavButton } from "@/components/mylocal/PlanCardParts";

/*
  The design's navigation: taped "sticker" tabs.
  - Desktop (861px and wider): the tabs sit in the top bar.
  - Phones (860px and narrower): the SAME tabs become a bar fixed to the
    bottom of the screen; the top only shows the logo and "My Local".
  "desk:" / "max-desk:" classes switch between the two (see globals.css).
*/

/** Is this link the page we're on? ("/" only matches the homepage exactly.) */
const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);

// The strip of tape on top of each tab (smaller on phones).
const tape =
  "before:absolute before:-top-[9px] before:left-1/2 before:h-3 before:w-[34px] before:-translate-x-1/2 before:-rotate-3 before:border before:border-dashed before:border-ink/30 before:bg-tape before:content-[''] " +
  "max-desk:before:-top-2 max-desk:before:w-[22px]";

function StickerTab({ link, active }: { link: NavLink; active: boolean }) {
  const look = active
    ? "-translate-y-[7px] rotate-0 bg-gold shadow-[4px_6px_0_var(--color-ink)]"
    : "bg-paper -rotate-[1.6deg] even:rotate-[1.3deg] hover:-translate-y-[3px] hover:rotate-0 shadow-sticker max-desk:shadow-[2px_2px_0_var(--color-ink)]";
  return (
    <Link
      href={link.href}
      aria-current={active ? "page" : undefined}
      className={`relative flex items-center whitespace-nowrap rounded-md border-2 border-ink font-bold text-ink transition-transform ${tape} ${look} ` +
        // phone: icon above the label, tabs share the width
        "max-desk:max-w-24 max-desk:flex-1 max-desk:flex-col max-desk:gap-0.5 max-desk:p-1.5 max-desk:text-xs " +
        // desktop
        "desk:gap-[7px] desk:py-2 desk:pr-4 desk:pl-[11px] desk:text-sm"}
    >
      <Doodle name={link.icon} className="h-[22px] w-[26px] desk:hidden xl:block" />
      {link.label}
    </Link>
  );
}

export function Navbar() {
  const pathname = usePathname();

  return (
    // tabIndex -1: the footer's "Back to top" can move keyboard focus here
    <header id="top" tabIndex={-1} className="outline-none">
      <Container className="flex h-[76px] items-center justify-between gap-3 desk:h-[88px]">
        {/* Logo */}
        <Link href="/" className="shrink-0">
          <Image src="/logo.webp" alt="Mumbai Local home" width={64} height={64} preload className="h-14 w-14 desk:h-16 desk:w-16" />
        </Link>

        {/* The tabs: top bar on desktop, fixed bottom bar on phones */}
        <nav
          aria-label="Main"
          className="z-60 flex items-center gap-3 xl:gap-4 max-desk:fixed max-desk:inset-x-0 max-desk:bottom-0 max-desk:justify-around max-desk:gap-1.5 max-desk:border-t-[3px] max-desk:border-ink max-desk:bg-paper max-desk:px-2.5 max-desk:pt-3.5 max-desk:pb-[calc(8px+env(safe-area-inset-bottom,0px))]"
        >
          {navLinks.map((link) => (
            <StickerTab key={link.href} link={link} active={isActive(pathname, link.href)} />
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* "My Local": opens the saved-places panel; the number is how many are saved */}
          <MyLocalNavButton label={header.myLocal} />

          {/* Desktop only (like the design). On phones it's in the footer.
              Wrapped in a div so "hidden" doesn't fight the Button's own display style. */}
          <div className="hidden desk:block">
            <Button href={submitLink.href} size="sm" className="whitespace-nowrap xl:px-5 xl:py-3">
              {submitLink.label}
            </Button>
          </div>
        </div>
      </Container>
    </header>
  );
}
