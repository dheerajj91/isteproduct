import Link from "next/link";
import type { ComponentProps } from "react";

export type ButtonVariant = "primary" | "outline" | "outline-light";

const BASE =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 px-7 py-[15px] text-[15px] font-bold transition-colors";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "border-action bg-action text-action-text",
  outline: "border-heading bg-transparent text-heading hover:bg-surface-raised",
  /* For dark, fixed-colour areas such as the footer */
  "outline-light": "border-cream bg-transparent text-cream hover:bg-cream/10",
};

export function buttonClasses(variant: ButtonVariant = "primary", className = "") {
  return `${BASE} ${VARIANTS[variant]} ${className}`;
}

type ButtonLinkProps = ComponentProps<typeof Link> & { variant?: ButtonVariant };

/** A link styled as a button (navigation). */
export function ButtonLink({ variant, className, ...props }: ButtonLinkProps) {
  return <Link className={buttonClasses(variant, className)} {...props} />;
}
