import Link from "next/link";
import { placeholderPages } from "@/content/site";
import { Container } from "@/components/ui/Container";
import { Doodle, type DoodleName } from "@/components/ui/Doodle";
import { SectionHeading } from "@/components/ui/SectionHeading";

/** A simple "coming soon" page, used until each real page is built. */
export function PlaceholderPage({ title, text, doodle }: { title: string; text: string; doodle: DoodleName }) {
  return (
    <Container className="pt-3 pb-20">
      <Link href="/" className="inline-flex min-h-11 items-center font-bold text-verm-dark underline underline-offset-4">
        {placeholderPages.backLink}
      </Link>
      <div className="mt-8">
        <SectionHeading level={1} title={title} />
        <p className="max-w-[50ch] text-lg">{text}</p>
        <div className="mt-10 flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-line bg-paper px-4 py-12 text-center">
          <Doodle name={doodle} className="h-16 w-16 text-ink" />
          <p className="font-display text-[22px] font-bold text-indigo">{placeholderPages.comingSoon}</p>
        </div>
      </div>
    </Container>
  );
}
