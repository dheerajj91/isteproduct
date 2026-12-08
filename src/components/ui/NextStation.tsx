import Link from "next/link";
import { Container } from "./Container";

/** The design's "Agla station: … →" link at the bottom right of a page. */
export function NextStation({ label, href }: { label: string; href: string }) {
  return (
    <Container className="pt-7 pb-11 text-right">
      <Link
        href={href}
        className="font-display text-xl font-bold text-indigo underline decoration-gold decoration-4 underline-offset-[6px]"
      >
        {label}
      </Link>
    </Container>
  );
}
