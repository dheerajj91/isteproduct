import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Nav } from "./Nav";

export function Header() {
  return (
    <Container>
      <header className="flex h-22 items-center justify-between gap-3 max-nav:h-auto max-nav:py-2">
        <Link href="/" className="shrink-0">
          <Image
            src="/brand/logo.webp"
            alt="Mumbai Local home"
            width={64}
            height={64}
            priority
            className="size-16"
          />
        </Link>
        <Nav />
        <ButtonLink href="/places" className="max-nav:hidden">
          Submit a listing
        </ButtonLink>
      </header>
    </Container>
  );
}
