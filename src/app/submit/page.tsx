import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SubmitForm, SubmitFormFromUrl } from "@/components/submit/SubmitForm";
import { Container } from "@/components/ui/Container";
import { Doodle } from "@/components/ui/Doodle";
import { submitPage as t } from "@/content/site";
import { getNeighbourhoods } from "@/lib/data";

export const metadata: Metadata = { title: "Submit a listing · Mumbai Local – मुंबई" };

/*
  SUBMIT A LISTING (PRD 5.4), styled like the design's "Spot something?"
  gold band. The form is in src/components/submit/; it sends everything to
  submitListing() in the data-access layer. Editors review every submission.
*/
export default async function SubmitPage() {
  const areas = (await getNeighbourhoods()).map((n) => ({ slug: n.slug, name: n.name }));

  return (
    <>
      <Container className="pt-3 pb-6">
        <Link href="/" className="inline-flex min-h-11 items-center font-bold text-verm-dark underline underline-offset-4">
          {t.backToMap}
        </Link>
      </Container>

      <section aria-labelledby="submit-title" className="bg-gold py-14 text-ink [&_:focus-visible]:outline-ink">
        <Container className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-[420px] flex-[1_1_260px]">
            <h1 id="submit-title" className="mb-3 flex items-center gap-3 text-[36px] text-ink">
              {t.title}
              <Doodle name="star" className="h-10 w-10 shrink-0" />
            </h1>
            <p>{t.intro}</p>
            <p className="mt-2.5 text-sm">{t.privacy}</p>
          </div>

          {/* The page is built ahead of time; the browser then reads ?type= and ?area= */}
          <Suspense fallback={<SubmitForm areas={areas} />}>
            <SubmitFormFromUrl areas={areas} />
          </Suspense>
        </Container>
      </section>
    </>
  );
}
