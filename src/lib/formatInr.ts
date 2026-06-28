/** Indian Rupee display for storefront UI (whole rupees, en-IN grouping). */
export function formatInr(amount: unknown): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "—";
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}
