import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SITE } from "@/lib/site";
import { BackToTop } from "./BackToTop";

/* The footer keeps its indigo colours in every phase, so it uses fixed brand colours. */
export function Footer() {
  return (
    <footer className="bg-indigo pt-14 pb-9 text-cream">
      <Container className="flex flex-col items-center gap-3.5 text-center">
        <p className="font-display text-[30px] font-extrabold">
          Mumbai <span lang="mr" className="font-deva font-normal text-gold">लोकल</span>
        </p>
        <p className="font-hand text-[26px] font-bold text-gold">Dadar pe utarna hai.</p>
        <div className="flex flex-wrap items-center justify-center gap-x-[22px] gap-y-3.5">
          <ButtonLink href="/places">Submit a listing</ButtonLink>
          <a
            href={`mailto:${SITE.contactEmail}`}
            className="font-bold underline underline-offset-4"
          >
            Contact
          </a>
          <BackToTop />
        </div>
        <p className="text-[13px] opacity-85">Last train at 12:47 am. Miss it and it&apos;s an auto, bhai.</p>
      </Container>
    </footer>
  );
}
