import type { ReactNode } from "react";
import { Doodle, type DoodleName } from "@/components/icons/Doodle";
import { Container } from "./Container";

type PageIntroProps = {
  title: string;
  lede: ReactNode;
  doodle: DoodleName;
  /** Optional large Devanagari word shown above the title */
  kicker?: string;
  children?: ReactNode;
};

/** Page heading block: title with doodle, lede, and optional extra content. */
export function PageIntro({ title, lede, doodle, kicker, children }: PageIntroProps) {
  return (
    <Container className="py-16 nav:py-20">
      {kicker && (
        <p lang="mr" className="font-deva text-6xl leading-none text-accent nav:text-7xl">
          {kicker}
        </p>
      )}
      <h1 className="mt-4 flex items-center gap-3 text-4xl nav:text-5xl">
        {title}
        <Doodle name={doodle} className="size-11 shrink-0 text-body" />
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">{lede}</p>
      {children}
    </Container>
  );
}
