export type ProductSpecRow = { label: string; value: string };

export type ProductMediaItem = {
  src: string;
  isVideo: boolean;
  isGif: boolean;
};

/** One sellable SKU (admin ProductVariants + optional per-SKU media). */
export type ProductVariantSku = {
  id: string;
  label: string;
  colorKey: string;
  colorLabel: string;
  sizeKey: string;
  sizeLabel: string;
  quantity: number;
  inStock: boolean;
  price: number;
  offerPrice?: number;
  mrp?: number;
  discountPercent?: number;
  discountAmount?: number;
  offerName?: string | null;
  productDiscountPercent?: number;
  offerDiscountPercent?: number;
  taxAmount?: number;
  taxName?: string;
  priceExclTax?: number;
  productCode?: string;
  totalWeight?: number | string;
  totalWeightUnit?: string;
  metalWeights?: Record<string, { weight: number | string; unit?: string }>;
  /** Ring / bangle size label from admin (optional). */
  ringSizeLabel?: string;
  media: ProductMediaItem[];
  images: string[];
};

export type ProductVariantColorGroup = {
  colorKey: string;
  colorLabel: string;
  thumbnail?: string;
  sizes: Array<{ sizeKey: string; sizeLabel: string; sku: ProductVariantSku }>;
};

export type Product = {
  id: string;
  seo?: string;
  product_id?: string;
  selectedVariant?: string;
  /** Cart/wishlist line metal binding, e.g. `metal:<componentId>`. */
  inventoryBindingKey?: string;
  defaultMetalComponentId?: string;
  productCode?: string;
  name: string;
  finishLabel?: string;
  wishlistEntryKey?: string;
  category: string;
  price: number;
  rating: number;
  reviewCount?: number;
  image: string;
  images: string[];
  description: string;
  material: string;
  inStock: boolean;
  stockQuantity?: number;
  isNew?: boolean;
  isTrending?: boolean;
  shortDescription?: string;
  productCare?: string;
  warrantyText?: string;
  categoryId?: string;
  features?: string[];
  featureLabels?: string[];
  promises?: string[];
  purchaseIncludes?: string[];
  certifications?: string[];
  tags?: string[];
  occasions?: string[];
  shopFor?: string[];
  specifications?: ProductSpecRow[];
  otherSpecGroups?: Array<{ heading?: string; specs: ProductSpecRow[] }>;
  mrp?: number;
  offerPrice?: number;
  discountPercent?: number;
  discountAmount?: number;
  offerName?: string | null;
  productDiscountPercent?: number;
  offerDiscountPercent?: number;
  taxAmount?: number;
  taxName?: string;
  priceExclTax?: number;
  artificialReal?: "artificial" | "real";
  media?: ProductMediaItem[];
  hoverImage?: string;
  /** All SKUs with stock, price, and media (from admin variants + images). */
  variantSkus?: ProductVariantSku[];
  /** Grouped by first variant dimension (e.g. colour) for PDP selectors. */
  variantColorGroups?: ProductVariantColorGroup[];
  /** When admin tagged images to a metal/stone/diamond row, user can switch gallery. */
  componentMediaGroups?: Array<{
    key: string;
    label: string;
    finishSpecValue?: string;
    totalWeight?: number | string;
    totalWeightUnit?: string;
    media: ProductMediaItem[];
    quantity?: number;
    inStock?: boolean;
    price?: number;
    offerPrice?: number;
    mrp?: number;
    discountPercent?: number;
    discountAmount?: number;
    offerName?: string | null;
    productDiscountPercent?: number;
    offerDiscountPercent?: number;
    taxAmount?: number;
    taxName?: string;
    priceExclTax?: number;
  }>;
};

