const laosClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Vientiane",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function partsInLaos(at: Date) {
  const parts = Object.fromEntries(laosClock.formatToParts(at).map(({ type, value }) => [type, value]));
  return parts as Record<"year" | "month" | "day" | "hour" | "minute", string>;
}

/** The calendar day in Laos, such as "2026-03-10". */
export function dayInLaos(at: Date) {
  const { year, month, day } = partsInLaos(at);
  return `${year}-${month}-${day}`;
}

/** The date and time in Laos as people there write it, such as "10/03/2026 12:34". */
export function formatLaosTime(at: Date) {
  const { year, month, day, hour, minute } = partsInLaos(at);
  return `${day}/${month}/${year} ${hour}:${minute}`;
}
