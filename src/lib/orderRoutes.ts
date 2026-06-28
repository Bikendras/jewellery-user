/** Static-export friendly order detail URL (no dynamic path segment). */
export function orderDetailHref(orderNumber: string, hash?: string): string {
  const base = `/orders/view?order=${encodeURIComponent(orderNumber)}`;
  if (!hash) return base;
  const h = hash.startsWith("#") ? hash : `#${hash}`;
  return `${base}${h}`;
}
