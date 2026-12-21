const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/**
 * Deterministic date formatter (e.g. "18 June 2026").
 * Avoids locale/timezone-based hydration mismatches by parsing the ISO parts
 * directly rather than relying on the runtime locale.
 */
export function formatDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T|$)/.exec(iso);
  if (!match) return iso;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText), month = Number(monthText), day = Number(dayText);
  if (!year || month < 1 || month > 12 || day < 1 ||
      day > new Date(Date.UTC(year, month, 0)).getUTCDate()) return iso;
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** Short form (e.g. "Jun 2026"). */
export function formatMonthYear(iso: string): string {
  const [year, month] = iso.split("-").map(Number);
  if (!year || !Number.isInteger(month) || month < 1 || month > 12) return iso;
  return `${MONTHS[month - 1].slice(0, 3)} ${year}`;
}
