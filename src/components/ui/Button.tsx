import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

/*
  The design's buttons in one place.
  - Give it `href` and it becomes a link; without `href` it's a <button>.
  - variant: the colour style. size: md (default) or sm.
  - ariaLabel: a fuller name for screen readers, when the visible text alone
    isn't enough (e.g. "Get directions to X (opens in a new tab)").
*/
const variants = {
  primary: "bg-verm-dark border-verm-dark text-white",
  outline: "bg-transparent border-indigo text-indigo",
  dark: "bg-ink border-ink text-white",
  light: "bg-transparent border-cream text-cream", // on dark backgrounds
};

const sizes = {
  md: "px-7 py-3.5 text-[15px]",
  sm: "px-4 py-2.5 text-sm",
};

type Props = {
  children: ReactNode;
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  className?: string;
  href?: string;
  ariaLabel?: string;
} & Omit<ComponentProps<"button">, "className" | "children">;

export function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  href,
  ariaLabel,
  ...buttonProps
}: Props) {
  const classes = `inline-flex items-center justify-center gap-2 rounded-lg border-2 font-bold leading-tight cursor-pointer ${variants[variant]} ${sizes[size]} ${className}`;

  // Links to other websites (e.g. a booking site) open in a new tab.
  if (href?.startsWith("http")) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={ariaLabel} className={classes}>
        {children}
      </a>
    );
  }
  if (href) {
    return (
      <Link href={href} aria-label={ariaLabel} className={classes}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" aria-label={ariaLabel} className={classes} {...buttonProps}>
      {children}
    </button>
  );
}
