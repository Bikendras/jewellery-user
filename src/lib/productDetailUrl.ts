export function buildProductDetailUrl(opts: {
  id: string;
  variantId?: string;
  metalComponentId?: string;
}): string {
  const productId = String(opts.id || "").trim();
  if (!productId) return "/product-details";

  const params = new URLSearchParams({ id: productId });
  const variantId = String(opts.variantId || "").trim();
  const metalComponentId = String(opts.metalComponentId || "").trim();

  if (variantId) params.set("variant", variantId);
  if (metalComponentId) params.set("metal", metalComponentId);

  return `/product-details?${params.toString()}`;
}

export function metalComponentIdFromBindingKey(bindingKey?: string): string {
  const key = String(bindingKey || "").trim();
  if (key.startsWith("metal:")) return key.slice("metal:".length);
  return "";
}

export function buildCartLineProductDetailUrl(item: {
  seo?: string;
  product_id?: string;
  selectedVariant?: string;
  inventoryBindingKey?: string;
}): string | null {
  const id = String(item.seo ?? item.product_id ?? "").trim();
  if (!id) return null;
  const variantId = item.selectedVariant ? String(item.selectedVariant).trim() : "";
  const metalComponentId = metalComponentIdFromBindingKey(item.inventoryBindingKey);
  return buildProductDetailUrl({
    id,
    ...(variantId ? { variantId } : {}),
    ...(metalComponentId ? { metalComponentId } : {}),
  });
}
