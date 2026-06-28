/**
 * Estimated delivery window shown on product pages (calendar days from today).
 * Adjust MIN/MAX if your ops team uses different SLAs.
 */
const MIN_DAYS = 5;
const MAX_DAYS = 10;

function addCalendarDays(base: Date, days: number): Date {
  const d = new Date(base.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

export function formatEstimatedDeliveryRange(
  now: Date = new Date(),
  minDays: number = MIN_DAYS,
  maxDays: number = MAX_DAYS,
): string {
  const start = addCalendarDays(now, minDays);
  const end = addCalendarDays(now, maxDays);
  const fmt = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}
