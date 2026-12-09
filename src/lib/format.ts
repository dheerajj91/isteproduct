/** "2026-12-12" -> "Saturday, 12 December 2026" (Mumbai time). */
export function formatLongDate(date: string) {
  return new Date(`${date}T12:00:00+05:30`).toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata",
  });
}

/** "18:30" -> "6:30 pm". */
export function formatTime(time: string) {
  return new Date(`2000-01-01T${time}:00+05:30`)
    .toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })
    .toLowerCase();
}

/** "2026-12-12" + "18:30" -> "Sat, 12 Dec · 6:30 pm" (always in Mumbai time).
    `separator` lets the Events page use the design's "Sat, 12 Dec, 6:30 pm". */
export function formatEventDate(date: string, time: string, separator = " · ") {
  const d = new Date(`${date}T${time}:00+05:30`);
  const day = d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });
  const clock = d
    .toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })
    .toLowerCase();
  return `${day}${separator}${clock}`;
}
