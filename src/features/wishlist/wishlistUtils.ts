export function normalizeWishlistMetalId(
  metalComponent?: string | { _id?: string } | null,
): string {
  if (metalComponent == null || metalComponent === "") return "";
  if (typeof metalComponent === "object" && metalComponent._id != null) {
    return String(metalComponent._id);
  }
  return String(metalComponent).trim();
}

export function wishlistEntryKey(selectedVariant: string, metalComponentId?: string | null): string {
  const v = String(selectedVariant || "");
  const mc = metalComponentId ? String(metalComponentId).trim() : "";
  return mc ? `${v}::metal:${mc}` : v;
}

export function parseWishlistEntryKey(key: string): {
  selectedVariant: string;
  metalComponentId: string;
} {
  const raw = String(key || "");
  const sep = raw.indexOf("::metal:");
  if (sep === -1) return { selectedVariant: raw, metalComponentId: "" };
  return {
    selectedVariant: raw.slice(0, sep),
    metalComponentId: raw.slice(sep + "::metal:".length),
  };
}

export function wishlistItemMetalId(item: {
  metalComponent?: string | { _id?: string } | null;
}): string {
  return normalizeWishlistMetalId(item.metalComponent);
}

export function wishlistProductEntryKey(product: {
  wishlistEntryKey?: string;
  selectedVariant?: string;
}): string {
  if (product.wishlistEntryKey) return String(product.wishlistEntryKey);
  return wishlistEntryKey(String(product.selectedVariant ?? ""), "");
}

export function isWishlistEntryMatch(
  item: { selectedVariant?: string; metalComponent?: string | { _id?: string } | null },
  variantId: string,
  metalComponentId?: string | null,
  options?: { requireMetalMatch?: boolean },
): boolean {
  if (!variantId || String(item.selectedVariant) !== String(variantId)) return false;
  const itemMc = wishlistItemMetalId(item);
  const targetMc = metalComponentId ? String(metalComponentId).trim() : "";
  if (options?.requireMetalMatch) {
    return itemMc === targetMc;
  }
  if (!targetMc) return !itemMc;
  return itemMc === targetMc;
}

type WishlistMetalLine = {
  selectedVariant?: string;
  metalComponent?: string | { _id?: string } | null;
};

export function isVariantInWishlist(
  items: WishlistMetalLine[] | undefined | null,
  variantId: string,
  preferredMetalId?: string | null,
): boolean {
  const v = String(variantId || "");
  if (!v) return false;
  const preferred = preferredMetalId ? String(preferredMetalId).trim() : "";
  return (items ?? []).some((w) => {
    if (String(w.selectedVariant) !== v) return false;
    if (!preferred) return true;
    return wishlistItemMetalId(w) === preferred;
  });
}

export function resolveWishlistRemoveMetal(
  items: WishlistMetalLine[] | undefined | null,
  variantId: string,
  preferredMetalId?: string | null,
): string {
  const v = String(variantId || "");
  const preferred = preferredMetalId ? String(preferredMetalId).trim() : "";
  const matches = (items ?? []).filter((x) => String(x.selectedVariant) === v);
  if (matches.length === 0) return preferred;
  if (preferred) {
    const exact = matches.find((x) => wishlistItemMetalId(x) === preferred);
    if (exact) return preferred;
  }
  return wishlistItemMetalId(matches[0]);
}
