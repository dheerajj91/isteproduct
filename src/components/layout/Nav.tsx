"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Doodle } from "@/components/icons/Doodle";
import { NAV_ITEMS, type NavItem } from "@/lib/site";
import styles from "./Nav.module.css";

function isActive(pathname: string, href: NavItem["href"]) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Main navigation: tape-stuck stickers on desktop, a fixed bottom bar on mobile. */
export function Nav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className={styles.nav}>
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={styles.link}
          aria-current={isActive(pathname, item.href) ? "page" : undefined}
        >
          <Doodle name={item.doodle} className={styles.icon} />
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
