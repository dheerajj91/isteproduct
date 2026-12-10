"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

/*
  "You have unsaved changes" guard for the CMS (the pattern from the Next.js
  Link docs, "Blocking navigation").
  - The content editor calls setUnsavedChanges(true/false) as the form changes.
  - Every CMS link is a <CmsLink>: if there are unsaved changes, it asks first
    and stays on the page when the editor chooses Cancel.
  Closing or reloading the tab is handled in the editor (beforeunload).
*/

let unsavedChanges = false;

export function setUnsavedChanges(value: boolean) {
  unsavedChanges = value;
}

export function hasUnsavedChanges() {
  return unsavedChanges;
}

/** true = go ahead. Asks only when there are unsaved changes. */
export function confirmLeave() {
  if (!unsavedChanges) return true;
  const leave = window.confirm("You have unsaved changes. Leave this page without saving?");
  if (leave) unsavedChanges = false;
  return leave;
}

/** next/link that respects the unsaved-changes guard. Use it for every link inside the CMS. */
export function CmsLink({ onNavigate, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      onNavigate={(e) => {
        if (!confirmLeave()) e.preventDefault();
        else onNavigate?.(e);
      }}
    />
  );
}
