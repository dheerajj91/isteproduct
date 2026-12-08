/** "2026-12-12" + "18:30" -> "Sat, 12 Dec · 6:30 pm" (always in Mumbai time). */
export function formatEventDate(date: string, time: string) {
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
  return `${day} · ${clock}`;
}
