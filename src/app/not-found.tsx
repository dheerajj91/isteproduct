import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Doodle } from "@/components/ui/Doodle";
import { notFoundPage as t } from "@/content/site";

export const metadata: Metadata = { title: "Page not found · Mumbai Local – मुंबई" };

/*
  PAGE NOT FOUND: shown for any address that doesn't exist.
  Uses the site's own look (cream page, indigo heading) instead of Next.js's
  plain black page, and keeps the header and footer so you can get back.
*/
export default function NotFound() {
  return (
    <Container className="py-20 text-center">
      <Doodle name="taxi" className="mx-auto mb-3 h-[54px] w-[72px]" />
      <h1 className="mb-3 text-[36px]">{t.title}</h1>
      <p className="mx-auto mb-6 max-w-[420px]">{t.text}</p>
      <Button href="/">{t.back}</Button>
    </Container>
  );
}
