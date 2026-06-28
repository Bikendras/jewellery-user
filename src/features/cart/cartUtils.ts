export const QTY_SYNC_DEBOUNCE_MS = 500;

export function basketLineKey(selectedVariant: string, inventoryBindingKey?: string): string {
  const v = String(selectedVariant || "");
  const b = inventoryBindingKey ? String(inventoryBindingKey) : "";
  return b ? `${v}::${b}` : v;
}

/** Match cart product API row to a basket line (variant + optional metal binding). */
export function findVariantProductForCartLine<
  T extends { selectedVariant?: string; inventoryBindingKey?: string },
>(
  variantProducts: T[] | undefined,
  selectedVariant: string,
  inventoryBindingKey?: string,
): T | undefined {
  const vid = String(selectedVariant || "");
  if (!vid) return undefined;
  const binding = inventoryBindingKey?.trim() || "";
  const list = variantProducts ?? [];

  if (binding) {
    const exact = list.find((p) => {
      const pVid = p.selectedVariant != null ? String(p.selectedVariant) : "";
      const pBinding =
        typeof p.inventoryBindingKey === "string" ? p.inventoryBindingKey.trim() : "";
      return pVid === vid && pBinding === binding;
    });
    if (exact) return exact;
  }

  return list.find((p) => {
    const pVid = p.selectedVariant != null ? String(p.selectedVariant) : "";
    const pBinding =
      typeof p.inventoryBindingKey === "string" ? p.inventoryBindingKey.trim() : "";
    return pVid === vid && !pBinding;
  });
}

export function clampPurchaseQty(qty: number, max?: number): number {
  const n = Math.max(1, Math.floor(Number(qty) || 1));
  if (max != null && max > 0) return Math.min(max, n);
  return n;
}

export function cartLineDisplayName(baseName: string, finishLabel?: string | null): string {
  const base = String(baseName || "Product").trim() || "Product";
  const finish = typeof finishLabel === "string" ? finishLabel.trim() : "";
  return finish ? `${base} (${finish})` : base;
}
