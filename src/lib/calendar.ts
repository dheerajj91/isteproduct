"use client";
/*
  "Add to calendar": makes a small .ics file (works with Google Calendar,
  Apple Calendar and Outlook) and downloads it. Same as the design.
*/
import type { EventItem } from "@/lib/types";

export function downloadCalendarFile(e: EventItem, areaName: string) {
  const start = new Date(`${e.eventDate}T${e.time}:00+05:30`); // Mumbai time
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000); // assume 2 hours
  const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const escape = (s: string) => s.replace(/[\\,;]/g, "\\$&");
  const text = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mumbai Local//Sample//EN",
    "BEGIN:VEVENT",
    `UID:${e.id}-${stamp(start)}@mumbailocal.sample`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escape(e.title)}`,
    `LOCATION:${escape(`${e.venue}, ${areaName}, Mumbai`)}`,
    "DESCRIPTION:Sample event from Mumbai Local",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/calendar" }));
  a.download = `${e.slug}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
