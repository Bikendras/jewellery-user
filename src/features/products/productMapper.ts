import type {
  Product,
  ProductMediaItem,
  ProductSpecRow,
  ProductVariantSku,
  ProductVariantColorGroup,
} from "@/data/products";
import { env } from "@/config/env";

const FEATURE_LABELS: Record<string, string> = {
  bestSeller: "Best seller",
  newArrival: "New arrival",
  premium: "Premium",
  featured: "Featured",
  customizable: "Customizable",
};

/** URL slug used on /product-details?id=… */
export function productDetailSlug(item: {
  seo?: string;
  _id?: string;
  productName?: string;
}): string {
  const seo = typeof item.seo === "string" ? item.seo.trim() : "";
  if (seo) return seo;
  const name = typeof item.productName === "string" ? item.productName.trim() : "";
  if (name) {
    return name
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  }
  return item._id != null ? String(item._id) : "product";
}

function refLabel(x: unknown): string {
  if (!x || typeof x !== "object") return "";
  const o = x as Record<string, unknown>;
  const t = o.title ?? o.name ?? o.label;
  if (typeof t === "string") return t;
  const v = o.value;
  return typeof v === "string" ? v : "";
}

function formatFinishTypeSpecValue(finishLabel: string, row: Record<string, unknown>): string {
  const name = finishLabel.trim();
  if (!name) return "";
  const sz = typeof row.componentSize === "string" ? row.componentSize.trim() : "";
  return sz ? `${name} (${sz})` : name;
}

function appendComponentSizeQty(base: string, row: Record<string, unknown>): string {
  const sz = typeof row.componentSize === "string" ? row.componentSize.trim() : "";
  const qRaw = row.componentQty;
  const q = typeof qRaw === "number" ? qRaw : qRaw != null && qRaw !== "" ? Number(qRaw) : NaN;
  const parts: string[] = [];
  if (sz) parts.push(`size ${sz}`);
  if (Number.isFinite(q) && q > 0) parts.push(`qty ${q}`);
  if (!parts.length) return base;
  const suffix = `(${parts.join(", ")})`;
  const b = base.trim();
  return b ? `${b} ${suffix}` : suffix;
}

function formatMetalRow(row: Record<string, unknown>): string {
  const t = refLabel(row.metalType);
  const p = refLabel(row.metalPurity);
  const c = refLabel(row.metalColor);
  const left = t && p ? `${t} (${p})` : t || p;
  return appendComponentSizeQty([left, c].filter(Boolean).join(" · "), row);
}

function formatDiamondRow(row: Record<string, unknown>): string {
  const dvs = row.diamondVariants;
  if (!Array.isArray(dvs)) return "";
  const parts = dvs
    .map((dv) => {
      if (!dv || typeof dv !== "object") return "";
      const d = dv as Record<string, unknown>;
      const master = refLabel(d.variantMaster);
      const vv = d.variantValue;
      let val = "";
      if (vv && typeof vv === "object") {
        const vo = vv as Record<string, unknown>;
        val = refLabel(vv) || (typeof vo.value === "string" ? vo.value : "");
      }
      if (!master && !val) return "";
      return `${master}: ${val}`.replace(/^:\s*/, "").replace(/\s*:\s*$/, "").trim();
    })
    .filter(Boolean);
  return appendComponentSizeQty(parts.join("; "), row);
}

function formatStoneRow(row: Record<string, unknown>): string {
  const type = refLabel(row.stoneType);
  const color = refLabel(row.stoneColor);
  const base = [type, color].filter(Boolean).join(" · ");
  const svs = row.stoneVariants;
  let extra = "";
  if (Array.isArray(svs)) {
    extra = svs
      .map((sv) => {
        if (!sv || typeof sv !== "object") return "";
        const s = sv as Record<string, unknown>;
        const m = refLabel(s.variantMaster);
        const v = refLabel(s.variantValue);
        if (m && v) return `${m}: ${v}`;
        return m || v;
      })
      .filter(Boolean)
      .join("; ");
  }
  return appendComponentSizeQty([base, extra].filter(Boolean).join(extra ? " — " : ""), row);
}

function parseShopFor(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((x) => {
      if (typeof x === "string") return x.trim();
      if (x && typeof x === "object") return refLabel(x);
      return "";
    })
    .filter(Boolean);
}

function buildSpecifications(item: BackendProduct): ProductSpecRow[] {
  const specs: ProductSpecRow[] = [];
  const warrantyText =
    item.warranty != null && item.warrantyUnit
      ? `${item.warranty} ${item.warrantyUnit}`
      : item.warranty != null
        ? String(item.warranty)
        : "";
  if (warrantyText) specs.push({ label: "Warranty", value: warrantyText });

  const v0 = item.variant_products?.[0];
  if (v0) {
    const code = v0.productCode;
    if (typeof code === "string" && code.trim()) specs.push({ label: "Product code", value: code.trim() });

    const tw = v0.totalWeight;
    const twu = v0.totalWeightUnit;
    if (tw != null && tw !== "")
      specs.push({
        label: "Total weight",
        value: `${tw}${typeof twu === "string" && twu ? ` ${twu}` : ""}`.trim(),
      });

    const lu = v0.lengthUnit ?? "";
    const wu = v0.widthUnit ?? "";
    const hu = v0.heightUnit ?? "";
    const l = v0.length;
    const w = v0.width;
    const h = v0.height;
    if (l != null || w != null || h != null) {
      specs.push({
        label: "Dimensions (L × W × H)",
        value: `${l ?? "—"}${lu} × ${w ?? "—"}${wu} × ${h ?? "—"}${hu}`,
      });
    }
  }

  const diamonds = item.productDiamondComponents;
  if (Array.isArray(diamonds)) {
    diamonds.forEach((row, i) => {
      if (!row || typeof row !== "object") return;
      const s = formatDiamondRow(row as Record<string, unknown>);
      if (s) specs.push({ label: diamonds.length > 1 ? `Diamond ${i + 1}` : "Diamond", value: s });
    });
  }

  const stones = item.productStoneComponents;
  if (Array.isArray(stones)) {
    stones.forEach((row, i) => {
      if (!row || typeof row !== "object") return;
      const s = formatStoneRow(row as Record<string, unknown>);
      if (s) specs.push({ label: stones.length > 1 ? `Stone ${i + 1}` : "Stone", value: s });
    });
  }

  return specs;
}

function buildOtherSpecGroups(item: BackendProduct): Product["otherSpecGroups"] {
  const raw = item.otherSpecs;
  if (!Array.isArray(raw)) return undefined;
  const groups = raw
    .map((g) => {
      if (!g || typeof g !== "object") return null;
      const grp = g as Record<string, unknown>;
      const heading = typeof grp.heading === "string" ? grp.heading : undefined;
      const rows = grp.specs;
      if (!Array.isArray(rows)) return null;
      const specs: ProductSpecRow[] = rows
        .map((r) => {
          if (!r || typeof r !== "object") return null;
          const row = r as Record<string, unknown>;
          const name = typeof row.name === "string" ? row.name : "";
          const value = typeof row.value === "string" ? row.value : "";
          if (!name && !value) return null;
          return { label: name || "Detail", value: value || "—" };
        })
        .filter(Boolean) as ProductSpecRow[];
      if (!specs.length) return null;
      return { heading, specs };
    })
    .filter(Boolean) as NonNullable<Product["otherSpecGroups"]>;
  return groups.length ? groups : undefined;
}

type BackendVariantOption = {
  _id?: string;
  name?: string;
  value?: string;
  variant?: { name?: string; _id?: string };
};

type BackendProductImage = {
  image?: string;
  mimeType?: string;
  order?: number;
  productVariant?: string | { _id?: string } | null;
  metalComponent?: string | { _id?: string } | null;
};

type BackendPriceDetails = {
  mrp?: number | string;
  price?: number | string;
  grandTotal?: number | string;
  listedPrice?: number | string;
  offerPrice?: number | string;
  finalPrice?: number | string;
  totalDiscountPercent?: number | string;
  totalDiscountValue?: number | string;
  gst?: number | string;
  gstAmount?: number | string;
  taxName?: string;
};

type BackendVariant = {
  _id?: string;
  productCode?: string;
  totalWeight?: number | string;
  totalWeightUnit?: string;
  length?: number | string;
  width?: number | string;
  height?: number | string;
  lengthUnit?: string;
  widthUnit?: string;
  heightUnit?: string;
  priceDetails?: {
    mrp?: number | string;
    grandTotal?: number | string;
    listedPrice?: number | string;
    offerPrice?: number | string;
    finalPrice?: number | string;
    price?: number | string;
    totalDiscountPercent?: number | string;
    totalDiscountValue?: number | string;
    gst?: number | string;
    gstAmount?: number | string;
    taxName?: string;
  };
  grandTotal?: number;
  finalPrice?: number;
  price?: number;
  gst?: number;
  taxName?: string;
  taxValue?: number;
  taxValueType?: string;
  quantity?: number;
  variantCombination?: Array<BackendVariantOption | string>;
  variantImages?: BackendProductImage[];
  ringSizeLabel?: string;
  offerDetails?: {
    name?: string | null;
    percent?: number | string;
    value?: number | string;
    display?: string;
    productDiscountPercent?: number | string;
    offerDiscountPercent?: number | string;
  } | null;
  metalDetails?: Array<{
    component?: string | { _id?: string };
    weight?: number | string;
    weightUnit?: string;
  }>;
};

function metalComponentIdFromDetail(row: {
  component?: string | { _id?: string };
}): string {
  const c = row.component;
  if (c == null || c === "") return "";
  if (typeof c === "object" && c._id != null) return String(c._id);
  return String(c);
}

function metalDetailForComponent(
  variant: BackendVariant | undefined,
  componentId: string,
  fallbackIndex: number,
): { weight?: number | string; weightUnit?: string } | null {
  const details = Array.isArray(variant?.metalDetails) ? variant.metalDetails : [];
  if (componentId) {
    const byComp = details.find((md) => metalComponentIdFromDetail(md) === componentId);
    if (byComp && byComp.weight != null && byComp.weight !== "") return byComp;
  }
  const byIndex = details[fallbackIndex];
  if (byIndex && byIndex.weight != null && byIndex.weight !== "") return byIndex;
  return null;
}

function buildMetalWeightsByStyleKey(
  v: BackendVariant,
): Record<string, { weight: number | string; unit?: string }> | undefined {
  const details = Array.isArray(v.metalDetails) ? v.metalDetails : [];
  if (!details.length) return undefined;
  const out: Record<string, { weight: number | string; unit?: string }> = {};
  details.forEach((md, i) => {
    if (!md || md.weight == null || md.weight === "") return;
    const cid = metalComponentIdFromDetail(md);
    const key = cid ? `metal:${cid}` : "";
    if (!key) return;
    const unit =
      typeof md.weightUnit === "string" && md.weightUnit.trim() ? md.weightUnit.trim() : undefined;
    out[key] = { weight: md.weight, unit };
  });
  return Object.keys(out).length ? out : undefined;
}

type NamedRef = {
  title?: string;
  name?: string;
  label?: string;
};

type BackendProduct = {
  _id?: string;
  seo?: string;
  productName?: string;
  ratings?: number;
  reviews?: number;
  description?: string;
  allImages?: BackendProductImage[];
  variantProduct?: BackendVariant | BackendVariant[];
  variant_products?: BackendVariant[];
  category?: string;
  categoryName?: string;
  category_title?: string;
  categories?: Array<NamedRef>;
  categories_id?: NamedRef & { _id?: string };
  features?: string | string[];
  description_short?: string;
  productCare?: string;
  warranty?: number;
  warrantyUnit?: string;
  promises?: NamedRef[];
  purchaseIncludes?: NamedRef[];
  certifications?: NamedRef[];
  tags?: NamedRef[];
  occassions?: NamedRef[];
  shopFor?: unknown[];
  productMetalComponents?: unknown[];
  productStoneComponents?: unknown[];
  productDiamondComponents?: unknown[];
  otherSpecs?: unknown[];
  artificialReal?: string | null;
  /** From public SEO/detail: grouped media tagged to metal/stone/diamond rows. */
  componentMediaGroups?: Array<{ key?: string; label?: string; images?: BackendProductImage[] }>;
  /** Set on public list API when variant/metal stock was resolved server-side. */
  inStock?: boolean;
  /** Default metal row list price (final only, no making/tax) from public shop API. */
  listingGrandTotal?: number;
  /** Default metal row price after product discount, before offer (when offer applies). */
  listingSellingPrice?: number;
  listingMrp?: number;
  defaultMetalComponentId?: string;
  defaultListingImage?: string;
  defaultListingHoverImage?: string;
  metalFinishMeta?: Record<
    string,
    {
      quantity?: number;
      inStock?: boolean;
      priceDetails?: {
        mrp?: string | number;
        price?: string | number;
        finalPrice?: string | number;
        grandTotal?: string | number;
        offerPrice?: string | number;
        listedPrice?: string | number;
        totalDiscountPercent?: string | number;
        totalDiscountValue?: string | number;
        gst?: string | number;
        gstAmount?: string | number;
        taxName?: string;
      };
      offerDetails?: {
        name?: string | null;
        productDiscountPercent?: number;
        offerDiscountPercent?: number;
      };
    }
  >;
  
};

type BackendWishlistVariant = {
  _id?: string;
  inventoryBindingKey?: string;
  finishLabel?: string;
  lineImage?: string;
  product?: BackendProduct;
  productImages?: BackendProductImage[];
  variantCombination?: BackendVariant["variantCombination"];
  priceDetails?: {
    grandTotal?: number;
    finalPrice?: number;
    price?: number;
    mrp?: number;
    offerPrice?: number;
  };
  listingWishlistPrice?: number;
  grandTotal?: number;
  finalPrice?: number;
  price?: number;
  quantity?: number;
  availableQuantity?: number;
};

export function resolveMediaUrl(path?: string): string {
  if (!path) return "";
  if (/\/images\/uploads\/products\//i.test(path)) return "/thumbnail.png";

  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (path.startsWith("//")) return `https:${path}`;
  if (!env.serverUrl) return path;
  return `${env.serverUrl}${path.startsWith("/") ? "" : "/"}${path}`;
}

const VIDEO_FILE_EXT = new Set(["mp4", "webm", "mov", "m4v", "ogv", "mkv", "avi"]);

/** Infer video vs GIF from backend mime type and/or file URL extension. */
export function inferMediaKind(
  pathOrUrl: string | undefined,
  mimeType?: string | null,
): Pick<ProductMediaItem, "isVideo" | "isGif"> {
  const mt = (mimeType ?? "").toLowerCase().trim();
  if (mt.startsWith("video/")) return { isVideo: true, isGif: false };
  if (mt === "image/gif") return { isVideo: false, isGif: true };

  const raw = (pathOrUrl ?? "").split(/[?#]/)[0].toLowerCase();
  const dot = raw.lastIndexOf(".");
  const ext = dot >= 0 ? raw.slice(dot + 1) : "";
  if (VIDEO_FILE_EXT.has(ext)) return { isVideo: true, isGif: false };
  if (ext === "gif") return { isVideo: false, isGif: true };
  return { isVideo: false, isGif: false };
}

function sortBackendImages(images: BackendProductImage[] | undefined): BackendProductImage[] {
  if (!Array.isArray(images)) return [];
  return [...images].sort((a, b) => {
    const ao = Number(a.order);
    const bo = Number(b.order);
    const na = Number.isFinite(ao) ? ao : 0;
    const nb = Number.isFinite(bo) ? bo : 0;
    return na - nb;
  });
}

/** Build ordered gallery items from admin `productimages` rows. */
export function buildMediaFromBackendImages(allImages: BackendProductImage[] | undefined): ProductMediaItem[] {
  return sortBackendImages(allImages)
    .map((row) => {
      const raw = typeof row.image === "string" ? row.image : "";
      const src = resolveMediaUrl(raw);
      if (!src) return null;
      const mime = typeof row.mimeType === "string" ? row.mimeType : undefined;
      return { src, ...inferMediaKind(raw, mime) };
    })
    .filter(Boolean) as ProductMediaItem[];
}

function mapComponentMediaGroups(
  raw: BackendProduct["componentMediaGroups"],
): Array<{ key: string; label: string; media: ProductMediaItem[] }> | undefined {
  const THUMB: ProductMediaItem = { src: "/thumbnail.png", isVideo: false, isGif: false };
  if (!Array.isArray(raw) || !raw.length) return undefined;
  const out: Array<{ key: string; label: string; media: ProductMediaItem[] }> = [];
  for (const g of raw) {
    if (!g || typeof g !== "object") continue;
    const key = typeof g.key === "string" ? g.key.trim() : "";
    if (!key) continue;
    const label = typeof g.label === "string" && g.label.trim() ? g.label.trim() : key;
    const media = buildMediaFromBackendImages(Array.isArray(g.images) ? g.images : []);
    out.push({ key, label, media: media.length ? media : [THUMB] });
  }
  return out.length ? out : undefined;
}

function normMetalComponentId(img: BackendProductImage): string | null {
  const mc = img.metalComponent;
  if (mc == null || mc === "") return null;
  if (typeof mc === "object" && mc._id != null) return String(mc._id);
  return String(mc);
}

/** Admin default metal row id (matches shop/listing default variant). */
export function resolveDefaultMetalComponentIdFromItem(item: BackendProduct): string | undefined {
  if (item.defaultMetalComponentId != null && String(item.defaultMetalComponentId).trim()) {
    return String(item.defaultMetalComponentId).trim();
  }
  const metals = item.productMetalComponents;
  if (!Array.isArray(metals) || !metals.length) return undefined;
  const defaultRows = metals.filter(
    (m) => m && typeof m === "object" && Boolean((m as Record<string, unknown>).isDefault),
  );
  const pick =
    defaultRows.length === 1
      ? defaultRows[0]
      : defaultRows.length === 0
        ? metals[0]
        : defaultRows[0];
  const id =
    pick && typeof pick === "object" ? (pick as Record<string, unknown>)._id : undefined;
  return id != null ? String(id) : undefined;
}

/** PDP initial finish swatch key for the default metal component row. */
export function resolveDefaultComponentStyleKey(
  product: Pick<Product, "defaultMetalComponentId" | "componentMediaGroups">,
): string {
  const groups = product.componentMediaGroups;
  if (!groups?.length) return "";
  const defaultId = product.defaultMetalComponentId?.trim();
  if (defaultId) {
    const key = `metal:${defaultId}`;
    if (groups.some((g) => g.key === key)) return key;
  }
  return groups[0].key;
}

/** Shop-style list card price: default variant, after product discount + offer. */
export function getProductListDisplayPrice(
  product: Pick<Product, "price" | "offerPrice" | "mrp">,
): { sellPrice: number; mrp?: number } {
  const sellPrice =
    product.offerPrice != null && product.offerPrice > 0 && product.offerPrice < product.price
      ? product.offerPrice
      : product.price;
  const mrp =
    product.mrp != null && product.mrp > sellPrice ? product.mrp : undefined;
  return { sellPrice, mrp };
}

/** Storefront display price: after product + offer discounts, excluding tax. */
function displayPriceExclTax(pd: BackendPriceDetails | null | undefined, fallback = 0) {
  const preTax = Math.round(Number(pd?.offerPrice ?? pd?.finalPrice ?? fallback) || 0);
  return preTax > 0 ? preTax : 0;
}

function mapFinishMetaToPricing(meta: NonNullable<BackendProduct["metalFinishMeta"]>[string] | undefined) {
  if (!meta) return null;
  const pd = meta.priceDetails;
  const baseMrp = Math.round(Number(pd?.mrp ?? pd?.listedPrice ?? 0));
  const sellingBeforeOffer = Math.round(Number(pd?.finalPrice ?? pd?.price ?? 0));
  const preTax = displayPriceExclTax(pd);
  const taxAmount = Math.round(Number(pd?.gst ?? pd?.gstAmount ?? 0));
  const taxName = typeof pd?.taxName === "string" && pd.taxName.trim() ? pd.taxName.trim() : undefined;
  const discountAmount =
    baseMrp > preTax
      ? baseMrp - preTax
      : Math.round(Number(pd?.totalDiscountValue ?? 0));
  const discountPercent =
    baseMrp > 0 && discountAmount > 0
      ? Math.round((discountAmount / baseMrp) * 100)
      : Math.round(Number(pd?.totalDiscountPercent ?? 0));
  const od = meta.offerDetails;
  const offerPct = Number(od?.offerDiscountPercent ?? 0) || 0;
  const productPct = Number(od?.productDiscountPercent ?? 0) || 0;
  const hasOffer = offerPct > 0;
  const offerPrice =
    hasOffer && sellingBeforeOffer > 0 && preTax > 0 && preTax < sellingBeforeOffer
      ? preTax
      : undefined;

  return {
    price: preTax,
    priceExclTax: preTax > 0 ? preTax : undefined,
    taxAmount: taxAmount > 0 ? taxAmount : undefined,
    taxName,
    offerPrice,
    mrp: baseMrp > preTax ? baseMrp : undefined,
    discountPercent: discountPercent > 0 ? discountPercent : undefined,
    discountAmount: discountAmount > 0 ? discountAmount : undefined,
    offerName: hasOffer
      ? od?.name ?? undefined
      : productPct > 0
        ? `${productPct}% off on selling price`
        : od?.name ?? undefined,
    productDiscountPercent: productPct > 0 ? productPct : undefined,
    offerDiscountPercent: offerPct > 0 ? offerPct : undefined,
  };
}

/** PDP colour swatches: one card per admin metal row, label = colour name only. */
function buildMetalColorMediaGroups(
  item: BackendProduct,
): NonNullable<Product["componentMediaGroups"]> | undefined {
  const THUMB: ProductMediaItem = { src: "/thumbnail.png", isVideo: false, isGif: false };
  const metals = item.productMetalComponents;
  if (!Array.isArray(metals) || !metals.length) return undefined;

  const variantRows = normalizeVariantProductsArray(item.variant_products);
  const primaryVariant = variantRows[0];

  const allImages = sortBackendImages(item.allImages);
  const backendGroups = mapComponentMediaGroups(item.componentMediaGroups);
  const mediaByKey = new Map((backendGroups ?? []).map((g) => [g.key, g.media]));

  const out: NonNullable<Product["componentMediaGroups"]> = [];
  for (const row of metals) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const id = r._id != null ? String(r._id) : "";
    if (!id) continue;
    const colorName = refLabel(r.metalColor).trim();
    if (!colorName) continue;

    const key = `metal:${id}`;
    let media = mediaByKey.get(key);
    if (!media?.length) {
      const imgRows = allImages.filter((img) => normMetalComponentId(img) === id);
      media = buildMediaFromBackendImages(imgRows);
    }

    const meta = item.metalFinishMeta?.[key];
    const qty =
      meta?.quantity != null ? Number(meta.quantity) : Math.max(0, Number(r.componentQty) || 0);
    const pricing = mapFinishMetaToPricing(meta);
    const pay = pricing?.priceExclTax ?? pricing?.price ?? pricing?.offerPrice ?? 0;
    const metalDetail = metalDetailForComponent(primaryVariant, id, out.length);
    const finishWeight =
      metalDetail?.weight != null && metalDetail.weight !== "" ? metalDetail.weight : undefined;
    const finishWeightUnit =
      typeof metalDetail?.weightUnit === "string" && metalDetail.weightUnit.trim()
        ? metalDetail.weightUnit.trim()
        : undefined;

    out.push({
      key,
      label: colorName,
      finishSpecValue: formatFinishTypeSpecValue(colorName, r),
      ...(finishWeight != null ? { totalWeight: finishWeight, totalWeightUnit: finishWeightUnit } : {}),
      media: media?.length ? media : [THUMB],
      quantity: qty,
      inStock: meta?.inStock != null ? Boolean(meta.inStock) : qty > 0,
      price: pay,
      offerPrice: pricing?.offerPrice,
      mrp: pricing?.mrp,
      discountPercent: pricing?.discountPercent,
      discountAmount: pricing?.discountAmount,
      offerName: pricing?.offerName,
      productDiscountPercent: pricing?.productDiscountPercent,
      offerDiscountPercent: pricing?.offerDiscountPercent,
      taxAmount: pricing?.taxAmount,
      taxName: pricing?.taxName,
      priceExclTax: pricing?.priceExclTax,
    });
  }
  const defaultId = resolveDefaultMetalComponentIdFromItem(item);
  if (defaultId && out.length > 1) {
    const defaultKey = `metal:${defaultId}`;
    out.sort((a, b) => {
      if (a.key === defaultKey) return -1;
      if (b.key === defaultKey) return 1;
      return 0;
    });
  }
  return out.length ? out : undefined;
}

function normalizeVariantProductsArray(raw: unknown): BackendVariant[] {
  let rows: BackendVariant[] = [];
  if (Array.isArray(raw)) rows = raw as BackendVariant[];
  else if (raw && typeof raw === "object") {
    rows = Object.values(raw as Record<string, unknown>).filter(
      (v) => v && typeof v === "object",
    ) as BackendVariant[];
  }
  const seen = new Set<string>();
  return rows.filter((v) => {
    const id = v?._id != null ? String(v._id) : "";
    if (!id) return true;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

/** When only URL strings exist (legacy), infer kinds from paths. */
export function buildMediaFromSrcList(urls: string[]): ProductMediaItem[] {
  return urls
    .filter(Boolean)
    .map((src) => ({ src, ...inferMediaKind(src) }));
}

/** First URL safe for Next/Image on listing cards: not video; prefer not GIF. */
export function pickListingImageUrl(media: ProductMediaItem[]): string {
  const raster = media.find((m) => !m.isVideo && !m.isGif);
  if (raster) return raster.src;
  const gif = media.find((m) => m.isGif);
  if (gif) return gif.src;
  return "";
}

function pickHoverListingUrl(media: ProductMediaItem[]): string | undefined {
  const rasters = media.filter((m) => !m.isVideo && !m.isGif).map((m) => m.src);
  return rasters[1];
}

function normImgVariantId(img: BackendProductImage): string | null {
  const pv = img.productVariant;
  if (pv == null || pv === "") return null;
  if (typeof pv === "object" && pv._id != null) return String(pv._id);
  return String(pv);
}

function imagesForSku(
  allImages: BackendProductImage[] | undefined,
  variantId: string,
  variantImages?: BackendProductImage[],
): BackendProductImage[] {
  if (variantImages && variantImages.length) return variantImages;
  const rows = sortBackendImages(allImages);
  if (!variantId) return rows;
  const specific = rows.filter((img) => normImgVariantId(img) === variantId);
  const shared = rows.filter((img) => !normImgVariantId(img));
  const byOrder = (a: BackendProductImage, b: BackendProductImage) =>
    (Number(a.order) || 0) - (Number(b.order) || 0);
  return [...specific.sort(byOrder), ...shared.sort(byOrder)];
}

export function variantComboDisplayLabel(v: BackendVariant): string {
  const comboRaw = v.variantCombination;
  if (!Array.isArray(comboRaw) || comboRaw.length === 0) {
    return typeof v.productCode === "string" ? v.productCode.trim() : "";
  }
  return comboRaw
    .map((o) => {
      if (!o || typeof o !== "object") return "";
      const op = o as BackendVariantOption;
      const mn = op.variant?.name || "";
      const on = op.name || op.value || "";
      return mn ? `${mn}: ${on}` : on;
    })
    .filter(Boolean)
    .join(" · ");
}

function mapVariantRowToSku(v: BackendVariant, allImages: BackendProductImage[] | undefined): ProductVariantSku {
  const PLACEHOLDER = "/thumbnail.png";
  const id = String(v._id ?? "");
  const comboRaw = v.variantCombination;
  const comboLabel = variantComboDisplayLabel(v);
  const combo = Array.isArray(comboRaw) ? comboRaw : [];
  const opt0 = combo[0] && typeof combo[0] === "object" ? (combo[0] as BackendVariantOption) : null;
  const opt1 = combo[1] && typeof combo[1] === "object" ? (combo[1] as BackendVariantOption) : null;
  const colorKey = opt0?._id ? String(opt0._id) : "default";
  const colorLabel = opt0
    ? String(opt0.name || opt0.value || "Option")
    : typeof v.productCode === "string" && v.productCode.trim()
      ? v.productCode.trim()
      : "Default";
  const sizeKey = opt1?._id ? String(opt1._id) : id;
  const adminRingSize =
    typeof v.ringSizeLabel === "string" && v.ringSizeLabel.trim() ? v.ringSizeLabel.trim() : "";
  const sizeLabel = adminRingSize
    ? adminRingSize
    : opt1
      ? String(opt1.name || opt1.value || "")
      : combo.length <= 1
        ? "One size"
        : "";
  const imgRows = imagesForSku(allImages, id, v.variantImages);
  let media = buildMediaFromBackendImages(imgRows);
  let images = media.map((m) => m.src);
  if (!media.length) {
    media = [{ src: PLACEHOLDER, isVideo: false, isGif: false }];
    images = [PLACEHOLDER];
  }
  const pd = v.priceDetails;
  const preTax = displayPriceExclTax(pd, Number(v.finalPrice ?? v.price ?? 0));
  const baseMrp = Math.round(Number(pd?.mrp ?? v.price ?? preTax));
  const taxAmount = Number(pd?.gst ?? pd?.gstAmount ?? v.gst ?? 0);
  const taxName =
    (typeof pd?.taxName === "string" && pd.taxName.trim()) ||
    (typeof v.taxName === "string" && v.taxName.trim()) ||
    undefined;
  const sellingBeforeOffer = Number(pd?.finalPrice ?? pd?.price ?? v.finalPrice ?? preTax);
  const offerP = Number(pd?.offerPrice ?? preTax);
  const discountAmount =
    baseMrp > preTax ? baseMrp - preTax : Number(pd?.totalDiscountValue ?? 0);
  const discountPercent =
    baseMrp > 0 && discountAmount > 0
      ? Math.round((discountAmount / baseMrp) * 100)
      : Number(pd?.totalDiscountPercent ?? 0);
  const offerName = v.offerDetails?.name ?? null;
  const productDiscountPercent = Number(v.offerDetails?.productDiscountPercent ?? 0) || 0;
  const offerDiscountPercent = Number(v.offerDetails?.offerDiscountPercent ?? 0) || 0;
  const qty = Number(v.quantity ?? 0);
  const label = comboLabel || colorLabel;
  const metalWeights = buildMetalWeightsByStyleKey(v);

  return {
    id,
    label,
    colorKey,
    colorLabel,
    sizeKey,
    sizeLabel,
    quantity: qty,
    inStock: qty > 0,
    price: preTax,
    priceExclTax: preTax > 0 ? preTax : undefined,
    taxAmount: taxAmount > 0 ? Math.round(taxAmount) : undefined,
    taxName,
    mrp: baseMrp > preTax ? baseMrp : undefined,
    offerPrice: offerP > 0 && offerP < sellingBeforeOffer ? Math.round(offerP) : undefined,
    discountPercent: discountPercent > 0 ? Math.round(discountPercent) : undefined,
    discountAmount: discountAmount > 0 ? Math.round(discountAmount) : undefined,
    offerName: offerName ?? undefined,
    productDiscountPercent: productDiscountPercent > 0 ? Math.round(productDiscountPercent) : undefined,
    offerDiscountPercent: offerDiscountPercent > 0 ? Math.round(offerDiscountPercent) : undefined,
    productCode: typeof v.productCode === "string" ? v.productCode.trim() : undefined,
    totalWeight: v.totalWeight != null && v.totalWeight !== "" ? v.totalWeight : undefined,
    totalWeightUnit: typeof v.totalWeightUnit === "string" && v.totalWeightUnit.trim() ? v.totalWeightUnit.trim() : undefined,
    ...(metalWeights ? { metalWeights } : {}),
    ...(adminRingSize ? { ringSizeLabel: adminRingSize } : {}),
    media,
    images,
  };
}

function buildVariantColorGroups(skus: ProductVariantSku[]): ProductVariantColorGroup[] {
  const map = new Map<string, ProductVariantColorGroup>();
  for (const sku of skus) {
    if (!map.has(sku.colorKey)) {
      const thumb =
        sku.media.find((m) => !m.isVideo && !m.isGif)?.src ||
        sku.images[0] ||
        "/thumbnail.png";
      map.set(sku.colorKey, {
        colorKey: sku.colorKey,
        colorLabel: sku.colorLabel,
        thumbnail: thumb,
        sizes: [],
      });
    }
    map.get(sku.colorKey)!.sizes.push({
      sizeKey: sku.sizeKey,
      sizeLabel: sku.sizeLabel || "—",
      sku,
    });
  }
  return Array.from(map.values());
}

export function mapBackendProduct(item: BackendProduct): Product {
  const selectedVariant = Array.isArray(item.variantProduct) ? item.variantProduct[0] : item.variantProduct;
  const variant = selectedVariant ?? item.variant_products?.[0];
  const variantRows = normalizeVariantProductsArray(item.variant_products);
  const variantSkus =
    variantRows.length > 0 ? variantRows.map((v) => mapVariantRowToSku(v, item.allImages)) : [];
  const variantColorGroups = variantSkus.length > 0 ? buildVariantColorGroups(variantSkus) : undefined;
  const anyVariantInStock = variantSkus.some((s) => s.inStock);
  const componentMediaGroupsMapped = buildMetalColorMediaGroups(item);
  const anyFinishInStock = componentMediaGroupsMapped?.some((g) => g.inStock) ?? false;

  const listingPrice =
    item.listingGrandTotal != null && Number.isFinite(Number(item.listingGrandTotal))
      ? Math.round(Number(item.listingGrandTotal))
      : null;
  const listingSelling =
    item.listingSellingPrice != null && Number.isFinite(Number(item.listingSellingPrice))
      ? Math.round(Number(item.listingSellingPrice))
      : null;
  const listingMrp =
    item.listingMrp != null && Number.isFinite(Number(item.listingMrp))
      ? Math.round(Number(item.listingMrp))
      : null;
  const defaultImgPath =
    typeof item.defaultListingImage === "string" ? item.defaultListingImage.trim() : "";
  const defaultHoverPath =
    typeof item.defaultListingHoverImage === "string" ? item.defaultListingHoverImage.trim() : "";

  const media = buildMediaFromBackendImages(item.allImages);
  const images = media.map((m) => m.src);
  const listingUrl = pickListingImageUrl(media);
  let primaryImage = listingUrl || "/thumbnail.png";
  let hoverImage = pickHoverListingUrl(media);
  if (defaultImgPath) {
    primaryImage = resolveMediaUrl(defaultImgPath) || primaryImage;
    hoverImage =
      defaultHoverPath && defaultHoverPath !== defaultImgPath
        ? resolveMediaUrl(defaultHoverPath)
        : undefined;
  }
  const featureFlags = Array.isArray(item.features) ? item.features : [item.features ?? ""];
  const featureLabels = featureFlags
    .filter((f): f is string => typeof f === "string" && Boolean(f))
    .map((f) => FEATURE_LABELS[f] ?? f);
  const pd = variant?.priceDetails;
  const preTax =
    listingPrice != null && listingPrice > 0
      ? listingSelling != null && listingSelling > 0
        ? listingSelling
        : listingPrice
      : displayPriceExclTax(
          pd,
          Number(variant?.finalPrice ?? variant?.price ?? 0),
        );
  const baseMrp =
    listingMrp != null && listingMrp > 0
      ? listingMrp
      : Math.round(Number(pd?.mrp ?? variant?.price ?? preTax));
  const taxAmount = Number(pd?.gst ?? pd?.gstAmount ?? variant?.gst ?? 0);
  const taxName =
    (typeof pd?.taxName === "string" && pd.taxName.trim()) ||
    (typeof variant?.taxName === "string" && variant.taxName.trim()) ||
    undefined;
  const sellingBeforeOffer = Number(pd?.finalPrice ?? pd?.price ?? variant?.finalPrice ?? preTax);
  const offerPriceRaw = Number(pd?.offerPrice ?? preTax);
  const offerPrice =
    listingPrice != null &&
    listingPrice > 0 &&
    listingSelling != null &&
    listingSelling > listingPrice
      ? listingPrice
      : listingPrice != null && listingPrice > 0
        ? undefined
        : offerPriceRaw;
  const discountAmount =
    baseMrp > preTax ? baseMrp - preTax : Number(pd?.totalDiscountValue ?? 0);
  const discountPercent =
    baseMrp > 0 && discountAmount > 0
      ? Math.round((discountAmount / baseMrp) * 100)
      : Number(pd?.totalDiscountPercent ?? 0);
  const offerName = variant?.offerDetails?.name ?? null;
  const productDiscountPercent = Number(variant?.offerDetails?.productDiscountPercent ?? 0) || 0;
  const offerDiscountPercent = Number(variant?.offerDetails?.offerDiscountPercent ?? 0) || 0;
  const listSellPrice =
    offerPrice != null && offerPrice > 0 && offerPrice < sellingBeforeOffer
      ? Math.round(offerPrice)
      : preTax;
  const categoryName =
    item.category ||
    item.categoryName ||
    item.category_title ||
    item.categories?.[0]?.title ||
    item.categories?.[0]?.name ||
    item.categories_id?.title ||
    item.categories_id?.name ||
    "";

  const inStock =
    typeof item.inStock === "boolean"
      ? item.inStock
      : variantSkus.length > 0
        ? anyVariantInStock
        : variant != null
          ? (Number(variant.quantity) || 0) > 0
          : componentMediaGroupsMapped?.length
            ? anyFinishInStock
            : false;

  const slug = productDetailSlug(item);
  const defaultMetalComponentId = resolveDefaultMetalComponentIdFromItem(item);
  return {
    id: slug,
    seo: slug,
    product_id: item._id,
    selectedVariant: variant?._id,
    ...(defaultMetalComponentId ? { defaultMetalComponentId } : {}),
    productCode: typeof variant?.productCode === "string" ? variant.productCode.trim() : undefined,
    name: item.productName || "",
    category: categoryName,
    price: preTax,
    rating: Number(item.ratings ?? 0),
    reviewCount: Number(item.reviews ?? 0),
    image: primaryImage,
    images,
    ...(media.length ? { media } : {}),
    ...(hoverImage ? { hoverImage } : {}),
    description: item.description || "",
    material: "",
    inStock,
    isNew: featureFlags.includes("newArrival"),
    isTrending: featureFlags.some((feature) =>
      ["newArrival", "sale", "bestSeller", "trending"].includes(feature as string),
    ),
    shortDescription: item.description_short || item.description || "",
    productCare: item.productCare || "",
    warrantyText:
      item.warranty != null && item.warrantyUnit
        ? `${item.warranty} ${item.warrantyUnit}`
        : item.warranty != null
          ? String(item.warranty)
          : "",
    categoryId: item.categories_id?._id,
    features: featureFlags.filter(Boolean),
    featureLabels,
    promises: (item.promises ?? []).map((x) => x.title || x.name || x.label || "").filter(Boolean),
    purchaseIncludes: (item.purchaseIncludes ?? []).map((x) => x.title || x.name || x.label || "").filter(Boolean),
    certifications: (item.certifications ?? []).map((x) => x.title || x.name || x.label || "").filter(Boolean),
    tags: (item.tags ?? []).map((x) => x.title || x.name || x.label || "").filter(Boolean),
    occasions: (item.occassions ?? []).map((x) => x.title || x.name || x.label || "").filter(Boolean),
    shopFor: parseShopFor(item.shopFor),
    specifications: buildSpecifications(item),
    otherSpecGroups: buildOtherSpecGroups(item),
    mrp: baseMrp > listSellPrice ? baseMrp : undefined,
    offerPrice:
      offerPrice != null && offerPrice > 0 && offerPrice < sellingBeforeOffer
        ? Math.round(offerPrice)
        : undefined,
    discountPercent: discountPercent > 0 ? Math.round(discountPercent) : undefined,
    discountAmount: discountAmount > 0 ? Math.round(discountAmount) : undefined,
    offerName: offerName ?? undefined,
    productDiscountPercent: productDiscountPercent > 0 ? Math.round(productDiscountPercent) : undefined,
    offerDiscountPercent: offerDiscountPercent > 0 ? Math.round(offerDiscountPercent) : undefined,
    priceExclTax: preTax > 0 ? preTax : undefined,
    taxAmount: taxAmount > 0 ? Math.round(taxAmount) : undefined,
    taxName,
    artificialReal:
      typeof item.artificialReal === "string" &&
      (item.artificialReal === "artificial" || item.artificialReal === "real")
        ? (item.artificialReal as "artificial" | "real")
        : undefined,
    ...(variantSkus.length ? { variantSkus, variantColorGroups } : {}),
    ...(componentMediaGroupsMapped ? { componentMediaGroups: componentMediaGroupsMapped } : {}),
  };
}

export function mapWishlistVariantToProduct(item: BackendWishlistVariant): Product {
  const baseProduct = item.product ?? {};
  const media = buildMediaFromBackendImages(item.productImages as BackendProductImage[] | undefined);
  const images = media.map((m) => m.src);
  const listingWishlist =
    item.listingWishlistPrice != null && Number.isFinite(Number(item.listingWishlistPrice))
      ? Number(item.listingWishlistPrice)
      : null;
  const listingUrl = pickListingImageUrl(media);
  const bindingImageRaw =
    typeof item.lineImage === "string" && item.lineImage.trim() ? item.lineImage.trim() : "";
  const bindingImage = bindingImageRaw ? resolveMediaUrl(bindingImageRaw) || bindingImageRaw : "";
  const primaryImage = bindingImage || listingUrl || "/thumbnail.png";
  const hoverImage =
    listingWishlist != null && listingWishlist > 0
      ? primaryImage
      : pickHoverListingUrl(media);
  const pdMrp = Math.round(Number(item.priceDetails?.mrp ?? 0));
  const pdBeforeOffer = Math.round(
    Number(item.priceDetails?.finalPrice ?? item.priceDetails?.price ?? 0),
  );
  const pdOffer = Math.round(Number(item.priceDetails?.offerPrice ?? 0));
  const productPrice =
    listingWishlist != null && listingWishlist > 0
      ? pdBeforeOffer > 0
        ? pdBeforeOffer
        : listingWishlist
      : displayPriceExclTax(
          item.priceDetails,
          Number(item.finalPrice ?? item.price ?? 0),
        );
  const wishlistOfferPrice =
    listingWishlist != null &&
    listingWishlist > 0 &&
    productPrice > listingWishlist
      ? listingWishlist
      : pdOffer > 0 && pdOffer < productPrice
        ? pdOffer
        : undefined;
  const wishlistMrp = pdMrp > 0 ? pdMrp : undefined;
  const stockQuantity =
    item.availableQuantity != null && Number.isFinite(Number(item.availableQuantity))
      ? Math.max(0, Math.floor(Number(item.availableQuantity)))
      : Math.max(0, Math.floor(Number(item.quantity ?? 0)));
  const categoryName =
    baseProduct.category ||
    baseProduct.categoryName ||
    baseProduct.category_title ||
    baseProduct.categories?.[0]?.title ||
    baseProduct.categories?.[0]?.name ||
    "";

  const finishFromApi =
    typeof item.finishLabel === "string" && item.finishLabel.trim()
      ? item.finishLabel.trim()
      : variantComboDisplayLabel(item as BackendVariant);

  return {
    id:
      baseProduct.seo ||
      baseProduct._id ||
      (baseProduct.productName ?? "product").toLowerCase().replace(/\s+/g, "-"),
    seo: baseProduct.seo || baseProduct._id,
    product_id: baseProduct._id,
    selectedVariant: item._id,
    name: baseProduct.productName || "",
    ...(typeof item.inventoryBindingKey === "string" && item.inventoryBindingKey.trim()
      ? { inventoryBindingKey: item.inventoryBindingKey.trim() }
      : {}),
    ...(finishFromApi ? { finishLabel: finishFromApi } : {}),
    category: categoryName,
    price: Math.round(Number(productPrice)),
    rating: Number(baseProduct.ratings ?? 0),
    reviewCount: Number(baseProduct.reviews ?? 0),
    image: primaryImage,
    images,
    ...(media.length ? { media } : {}),
    ...(hoverImage ? { hoverImage } : {}),
    description: baseProduct.description || "",
    shortDescription: baseProduct.description_short || baseProduct.description || "",
    material: "",
    inStock: stockQuantity > 0,
    stockQuantity,
    isNew: false,
    isTrending: false,
    ...(wishlistMrp != null && wishlistMrp > productPrice ? { mrp: wishlistMrp } : {}),
    ...(wishlistOfferPrice != null && wishlistOfferPrice > 0 && wishlistOfferPrice < productPrice
      ? { offerPrice: wishlistOfferPrice }
      : {}),
  };
}
