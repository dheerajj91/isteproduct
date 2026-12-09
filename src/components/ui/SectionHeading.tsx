import Link from "next/link";
import { Doodle, type DoodleName } from "./Doodle";

/*
  A section title, with an optional doodle after it and an optional
  link on the right (e.g. "Read all stories →").
  Use level={1} when it's the main heading of a page.
*/
type Props = {
  title: string;
  id?: string;
  level?: 1 | 2;
  doodle?: DoodleName;
  link?: { label: string; href: string };
};

export function SectionHeading({ title, id, level = 2, doodle, link }: Props) {
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <Heading id={id} className="flex items-center gap-3 text-[32px] md:text-[40px]">
        {title}
        {doodle && <Doodle name={doodle} filled className="h-10 w-10" />}
      </Heading>
      {link && (
        <Link
          href={link.href}
          className="text-sm font-bold text-verm-dark underline underline-offset-4"
        >
          {link.label}
        </Link>
      )}
    </div>
  );
}
