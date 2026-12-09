import type { ComponentProps } from "react";

/** Centred page-width wrapper (the prototype's `.w`). */
export function Container({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`mx-auto w-full max-w-page px-6 ${className}`} {...props} />;
}
