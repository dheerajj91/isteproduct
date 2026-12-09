import { brand, footer, submitLink } from "@/content/site";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export function Footer() {
  return (
    <footer className="mt-auto bg-indigo pt-14 pb-9 text-cream">
      <Container className="flex flex-col items-center gap-3.5 text-center">
        <p className="font-display text-[30px] font-extrabold">
          Mumbai <span className="font-marathi font-normal text-gold">{brand.marathiLocal}</span>
        </p>
        <p className="font-hand text-[26px] text-gold">{footer.dropOff}</p>

        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3.5">
          <Button href={submitLink.href}>{submitLink.label}</Button>
          <a href={footer.contact.href} className="text-sm font-bold underline underline-offset-4">
            {footer.contact.label}
          </a>
          <Button href="#top" variant="light">
            <span aria-hidden="true">↑</span>
            {footer.backToTop}
          </Button>
        </div>

        <p className="text-[13px] opacity-85">{footer.lastTrain}</p>
      </Container>
    </footer>
  );
}
