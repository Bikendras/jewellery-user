import { baseApi } from "@/services/baseApi";
import type { Product } from "@/data/products";
import { mapBackendProduct, resolveMediaUrl } from "@/features/products/productMapper";

type BackendHomeMedia = {
  _id?: string;
  order?: number;
  title?: string;
  sub_title?: string;
  image?: string;
  url?: string;
  product?: unknown;
};

type BackendHomeSection = {
  section?: string;
  /** CMS rows are stored per device (`web`, `app`, `common`). Prefer `web` on the storefront. */
  device?: string;
  title?: string;
  sub_title?: string;
  story?: string;
  image?: string;
  media?: Array<BackendHomeMedia | { image?: string }>;
  stats?: Array<{ name?: string; value?: string; order?: number }>;
  blog?: Array<{ title?: string; category?: string; url?: string; image?: string; date?: string; order?: number }>;
  testimonial?: Array<{ name?: string; review?: string; star?: number; order?: number }>;
};

type BackendCategory = {
  _id?: string;
  order?: number;
  title?: string;
  name?: string;
  seo?: string;
  image?: string;
  banner?: string;
  /** Parent category id when this is a sub-category. */
  categories_id?: unknown;
};

type BackendHomeResponse = {
  category?: BackendCategory[];
  section?: BackendHomeSection[];
  onSaleProducts?: unknown[];
  premiumProducts?: unknown[];
};

type BackendBannerItem = {
  image?: string;
  title?: string;
  description?: string;
  link?: string;
};

type BackendBrand = {
  _id?: string;
  title?: string;
  name?: string;
  image?: string;
  order?: number;
};

/** Homepage “Best seller” carousel row (matches TimelessCarousel card shape). */
export type BestSellerCarouselItem = {
  id: string;
  detailSlug?: string;
  name: string;
  price: string;
  mrp?: string;
  image: string;
  hoverImage: string;
  href: string;
  rating?: number;
  reviewCount?: number;
  product_id?: string;
  selectedVariant?: string;
  defaultMetalComponentId?: string;
  seo?: string;
};

function formatInrPrice(amount: number): string {
  if (amount == null || Number.isNaN(amount) || amount <= 0) return "";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function productDetailsHrefFromAnyUrl(raw: string): string {
  const v = (raw ?? "").trim();
  if (!v || v === "#") return "#";

  // Already correct
  if (v.startsWith("/product-details")) return v;

  // Common pattern seen in CMS: /product/<seo>
  const m = v.match(/^\/product\/([^/?#]+)$/i);
  if (m?.[1]) return `/product-details?id=${encodeURIComponent(m[1])}`;

  // Accept full URL: https://domain/product/<seo>
  try {
    const u = new URL(v, "https://x.local");
    const mm = u.pathname.match(/^\/product\/([^/?#]+)$/i);
    if (mm?.[1]) return `/product-details?id=${encodeURIComponent(mm[1])}`;
  } catch {
    // ignore
  }

  // If CMS provides a bare seo (e.g. "ring-001"), support it.
  if (!v.includes("/") && !v.includes(" ")) return `/product-details?id=${encodeURIComponent(v)}`;

  return v;
}

function parseProductDetailsSlugFromHref(href: string): string {
  const h = (href ?? "").trim();
  if (!h || h === "#") return "";
  const m = h.match(/[?&]id=([^&#]+)/);
  if (!m?.[1]) return "";
  try {
    return decodeURIComponent(m[1].replace(/\+/g, " "));
  } catch {
    return m[1];
  }
}

function mediaImagePath(m: { image?: unknown }): string {
  const v = m.image;
  if (v == null) return "";
  if (typeof v === "string") return v.trim();
  return "";
}

/** Prefer the `web` homepage row when both `web` and `common` exist for the same `section`. */
function pickWebHomeSection(
  sections: BackendHomeSection[] | undefined,
  key: string,
): BackendHomeSection | undefined {
  const rows = (sections ?? []).filter((s) => s.section === key);
  if (rows.length === 0) return undefined;
  return rows.find((s) => s.device === "web") ?? rows.find((s) => s.device === "common") ?? rows[0];
}

/** Detect streaming/file URLs that should render as `<video>`. */
function isLikelyVideoUrl(url: string): boolean {
  const u = url.toLowerCase();
  if (!u) return false;
  if (u.includes("/video/upload/")) return true;
  if (/cloudinary\.com/.test(u) && /\/(raw|video)\//i.test(u)) return true;
  if (/[?&]f_mp4=|[/&]f_mp4[/_]|[?&]format=.?mp4/i.test(u)) return true;
  // Extension can appear mid-path (e.g. Cloudinary folder + filename.mp4/…)
  return /\.(mp4|webm|ogg|mov|m4v)(?:\?|#|\/|$)/i.test(url);
}

/** Main hero carousel slide: media + overlay copy (video vs New Arrival rules). */
export type HeroCarouselSlide = {
  type: "image" | "video";
  src: string;
  subTitle: string;
  title: string;
  desc: string;
  contentClass: string;
};

const VIDEO_HERO_COPY = {
  subTitle: "NEW & TRENDING",
  title: "Jewelry That\nSpeaks For You",
  desc: "Create bold accents with exquisite pieces that highlight your individuality.",
  contentClass: "items-center text-center justify-end",
} as const;

function dedupeHeroCarouselSlides(slides: HeroCarouselSlide[]): HeroCarouselSlide[] {
  const seen = new Set<string>();
  return slides.filter((s) => {
    const k = s.src.trim();
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function isLikelyRasterImageUrl(url: string): boolean {
  return /\.(jpe?g|png|gif|webp|svg|avif|bmp)(\?|#|$)/i.test(url);
}

function mapNewArrivalHeroMedia(m: BackendHomeMedia): { type: "image" | "video"; src: string } | null {
  const raw = mediaImagePath(m);
  let img = resolveMediaUrl(raw);
  const rawUrl = (m.url ?? "").trim();
  const link =
    rawUrl.startsWith("http") || rawUrl.startsWith("//")
      ? rawUrl.replace(/^\/\//, "https://")
      : rawUrl
        ? resolveMediaUrl(rawUrl)
        : "";

  if (!img && link) img = link;
  if (!img) return null;

  if (isLikelyVideoUrl(img)) return { type: "video", src: img };
  // MP4 etc. sometimes uploaded via “image” pipeline — URL has no video/ segment.
  if (/cloudinary\.com\//i.test(img) && !isLikelyRasterImageUrl(img)) {
    return { type: "video", src: img };
  }
  return { type: "image", src: img };
}

/** Collect playable video URLs from the homepage "video" section (upload + optional direct URL). */
function collectVideoSectionSources(media: BackendHomeMedia[]): string[] {
  const out: string[] = [];
  for (const m of media) {
    const rawImg = mediaImagePath(m);
    let img = resolveMediaUrl(rawImg);
    const raw = (m.url ?? "").trim();
    const link =
      raw.startsWith("http") || raw.startsWith("//")
        ? raw.replace(/^\/\//, "https://")
        : raw
          ? resolveMediaUrl(raw)
          : "";

    if (!img && link) img = link;

    if (img && isLikelyVideoUrl(img)) {
      out.push(img);
      continue;
    }
    if (link && isLikelyVideoUrl(link)) {
      out.push(link);
      continue;
    }
    if (img && isLikelyRasterImageUrl(img) && link && isLikelyVideoUrl(link)) {
      out.push(link);
      continue;
    }
    if (img && !isLikelyRasterImageUrl(img) && /cloudinary\.com\//i.test(img)) {
      out.push(img);
      continue;
    }
    // Direct Cloudinary URL in `url` only (no upload path) — often video without clear extension.
    if (link && /cloudinary\.com\//i.test(link) && !isLikelyRasterImageUrl(link)) {
      out.push(link);
    }
  }
  return [...new Set(out.filter(Boolean))];
}

type BackendBestSellerProduct = {
  listingGrandTotal?: number;
  listingSellingPrice?: number;
  listingMrp?: number;
  defaultListingImage?: string;
  defaultListingHoverImage?: string;
};

function mapBestSellerCarouselItem(m: BackendHomeMedia, index: number): BestSellerCarouselItem | null {
  const image = resolveMediaUrl(mediaImagePath(m));
  const prod = m.product;
  if (prod && typeof prod === "object" && prod !== null && "_id" in (prod as object)) {
    const raw = prod as BackendBestSellerProduct & Record<string, unknown>;
    const p = mapBackendProduct(prod as never);
    const defaultImg = typeof raw.defaultListingImage === "string" ? raw.defaultListingImage.trim() : "";
    const defaultHover =
      typeof raw.defaultListingHoverImage === "string" ? raw.defaultListingHoverImage.trim() : "";
    const imgs = p.images.filter(Boolean);
    const main = defaultImg ? resolveMediaUrl(defaultImg) : imgs[0] || image;
    const hover =
      defaultHover && defaultHover !== defaultImg
        ? resolveMediaUrl(defaultHover)
        : defaultImg
          ? undefined
          : imgs[1] || undefined;
    if (!main) return null;
    const href = productDetailsHrefFromAnyUrl((m.url ?? "").trim() || p.seo || p.id || "");
    const slug = `${p.seo ?? p.id ?? ""}`.trim();
    const detailSlug = slug || parseProductDetailsSlugFromHref(href);
    const productId = p.product_id != null && `${p.product_id}`.trim() ? String(p.product_id) : undefined;
    const variantId =
      p.selectedVariant != null && `${p.selectedVariant}`.trim() ? String(p.selectedVariant) : undefined;
    const sellPrice =
      p.offerPrice && p.offerPrice < p.price ? p.offerPrice : Number(p.price) > 0 ? Number(p.price) : 0;
    const mrpVal = p.mrp && p.mrp > sellPrice ? p.mrp : undefined;
    return {
      id: String(p.product_id ?? p.id ?? index),
      detailSlug: detailSlug || undefined,
      name: (p.name || m.title || "").trim() || "Product",
      price: formatInrPrice(sellPrice),
      mrp: mrpVal ? formatInrPrice(mrpVal) : undefined,
      image: main,
      hoverImage: hover || main,
      href,
      rating: p.rating,
      reviewCount: p.reviewCount,
      product_id: productId,
      selectedVariant: variantId,
      defaultMetalComponentId:
        raw.defaultMetalComponentId != null
          ? String(raw.defaultMetalComponentId)
          : undefined,
      seo: slug || detailSlug || undefined,
    };
  }
  if (!image) return null;
  const href = productDetailsHrefFromAnyUrl((m.url ?? "").trim());
  return {
    id: String(m._id ?? `bs-${index}`),
    detailSlug: parseProductDetailsSlugFromHref(href) || undefined,
    name: (m.title ?? "").trim() || "Product",
    price: "",
    image,
    hoverImage: image,
    href,
  };
}

/** Precompute homepage “Best seller” carousel keys so Shop (and others) can badge products CMS lists there. */
export function buildBestSellerCarouselMatchSets(
  items: BestSellerCarouselItem[] | undefined | null,
): { productIds: Set<string>; slugs: Set<string> } {
  const productIds = new Set<string>();
  const slugs = new Set<string>();
  for (const item of items ?? []) {
    const pid = item.product_id != null ? String(item.product_id).trim() : "";
    if (pid) productIds.add(pid);
    for (const key of [item.seo, item.detailSlug]) {
      const s = (key ?? "").trim().toLowerCase();
      if (s) slugs.add(s);
    }
    const fromHref = parseProductDetailsSlugFromHref(item.href).trim().toLowerCase();
    if (fromHref) slugs.add(fromHref);
  }
  return { productIds, slugs };
}

export function productMatchesHomeBestSellerSets(
  product: { product_id?: string; seo?: string; id?: string; features?: string[] },
  sets: { productIds: Set<string>; slugs: Set<string> },
): boolean {
  if (product.features?.includes("bestSeller")) return true;
  const pid = product.product_id != null ? String(product.product_id).trim() : "";
  if (pid && sets.productIds.has(pid)) return true;
  const slug = `${product.seo ?? product.id ?? ""}`.trim().toLowerCase();
  if (slug && sets.slugs.has(slug)) return true;
  return false;
}

export type HomeContent = {
  slides: string[];
  categories: string[];
  categoryTiles: Array<{ id: string; name: string; image: string; seo?: string }>;
  featured: Product[];
  brands: Array<{ name: string; image: string }>;
  premium: Product[];
  bestSellerCarousel: BestSellerCarouselItem[];
  testimonials: Array<{ quote: string; name: string; title: string }>;
  ourStory: {
    title: string;
    subtitle: string;
    story: string;
    image: string;
    images: string[];
    stats: Array<{ label: string; value: string }>;
    highlights: Array<{ title: string; category: string; url: string; image: string }>;
  } | null;
  newArrivalHeroMedia: Array<{ type: "image" | "video"; src: string }>;
  videoSectionSources: string[];
  heroCarouselMedia: HeroCarouselSlide[];
};

export const homeApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getHomeContent: builder.query<HomeContent, void>({
      queryFn: async (_arg, _api, _extraOptions, baseQuery) => {
        const [homeRes, bannerRes, brandsRes] = await Promise.all([
          baseQuery({
            url: "/homesliderpublic/web",
            method: "GET",
          }),
          baseQuery({
            url: "/homesliderpublic",
            method: "GET",
          }),
          baseQuery({
            url: "/brandspublic",
            method: "GET",
          }),
        ]);

        if ("error" in homeRes) {
          return {
            error: homeRes.error ?? {
              status: 500,
              data: "Unable to load home content",
            },
          };
        }

        const response = homeRes.data as BackendHomeResponse;
        const banners = ("error" in bannerRes ? [] : (bannerRes.data as BackendBannerItem[])) ?? [];
        const rawBrands =
          "error" in brandsRes
            ? []
            : Array.isArray(brandsRes.data)
              ? (brandsRes.data as BackendBrand[])
              : Array.isArray((brandsRes.data as { result?: BackendBrand[] })?.result)
                ? ((brandsRes.data as { result?: BackendBrand[] }).result ?? [])
                : [];
        const brands = rawBrands
          .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))
          .map((item) => ({
            name: item.title || item.name || "",
            image: resolveMediaUrl(item.image),
          }));

        const heroSection = (response.section ?? []).find((section) => section.section === "hero");
        const testimonialSection = (response.section ?? []).find((section) =>
          (section.section ?? "").toLowerCase().includes("testimonial"),
        );
        const storySection = (response.section ?? []).find((section) => {
          const sectionName = (section.section ?? "").toLowerCase();
          const title = (section.title ?? "").toLowerCase();
          return sectionName.includes("story") || title.includes("our story");
        });
        const sectionMediaSlides = (heroSection?.media ?? []).map((m) => resolveMediaUrl(m.image)).filter(Boolean);
        const sectionImage = heroSection?.image ? [resolveMediaUrl(heroSection.image)] : [];
        const bannerSlides = banners.map((item) => resolveMediaUrl(item.image)).filter(Boolean);
        const slides = bannerSlides.length > 0 ? bannerSlides : [...sectionMediaSlides, ...sectionImage];
        const storyImages = [...(storySection?.media ?? [])]
          .sort((a, b) => Number((a as BackendHomeMedia)?.order ?? 0) - Number((b as BackendHomeMedia)?.order ?? 0))
          .map((m) => resolveMediaUrl((m as BackendHomeMedia)?.image))
          .filter(Boolean)
          .slice(0, 3);
        const storyImageLegacy = resolveMediaUrl(storySection?.image);
        const storyImage = storyImages[0] || storyImageLegacy || "";
        const storyStats = [...(storySection?.stats ?? [])]
          .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))
          .map((item) => ({
            label: item.name || "",
            value: item.value || "",
          }))
          .filter((item) => item.label.length > 0 && item.value.length > 0);
        const storyHighlights = [...(storySection?.blog ?? [])]
          .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))
          .map((item) => ({
            title: item.title || "",
            category: item.category || "Update",
            url: item.url || "",
            image: resolveMediaUrl(item.image),
          }))
          .filter((item) => item.title.length > 0);
        const testimonials = [...(testimonialSection?.testimonial ?? [])]
          .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))
          .map((item) => ({
            quote: item.review || "",
            name: item.name || "Customer",
            title: item.star ? `${item.star}★ Rating` : "Verified Buyer",
          }))
          .filter((item) => item.quote.length > 0);

        const bestSellerSection = pickWebHomeSection(response.section, "bestSeller");
        const bestSellerMedia = [...(bestSellerSection?.media ?? [])] as BackendHomeMedia[];
        bestSellerMedia.sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));
        const bestSellerCarousel = bestSellerMedia
          .map((m, i) => mapBestSellerCarouselItem(m, i))
          .filter((x): x is BestSellerCarouselItem => x != null);

        const newArrivalSection = pickWebHomeSection(response.section, "newArrival");
        const newArrivalRaw = [...(newArrivalSection?.media ?? [])] as BackendHomeMedia[];
        newArrivalRaw.sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));
        const newArrivalHeroMedia = newArrivalRaw.flatMap((m) => {
          const row = mapNewArrivalHeroMedia(m);
          return row ? [row] : [];
        });

        const videoSection = pickWebHomeSection(response.section, "video");
        const videoRaw = [...(videoSection?.media ?? [])] as BackendHomeMedia[];
        videoRaw.sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));
        const videoSectionSources = collectVideoSectionSources(videoRaw);

        const naHeadingTitle = (newArrivalSection?.title ?? "").trim();
        const naHeadingSub = (newArrivalSection?.sub_title ?? "").trim();
        const newArrivalImageCopy: Pick<HeroCarouselSlide, "subTitle" | "title" | "desc" | "contentClass"> = {
          subTitle: "NEW & TRENDING",
          title: naHeadingTitle,
          desc: naHeadingSub,
          contentClass: "items-end text-right",
        };

        const newArrivalAsSlides: HeroCarouselSlide[] = newArrivalHeroMedia.map((item) =>
          item.type === "video"
            ? {
                type: "video",
                src: item.src,
                subTitle: VIDEO_HERO_COPY.subTitle,
                title: VIDEO_HERO_COPY.title,
                desc: VIDEO_HERO_COPY.desc,
                contentClass: VIDEO_HERO_COPY.contentClass,
              }
            : {
                type: "image",
                src: item.src,
                ...newArrivalImageCopy,
              },
        );

        const videoSectionAsSlides: HeroCarouselSlide[] = videoSectionSources.map((src) => ({
          type: "video" as const,
          src,
          subTitle: VIDEO_HERO_COPY.subTitle,
          title: VIDEO_HERO_COPY.title,
          desc: VIDEO_HERO_COPY.desc,
          contentClass: VIDEO_HERO_COPY.contentClass,
        }));

        const heroCarouselMedia = dedupeHeroCarouselSlides([
          ...newArrivalAsSlides,
          ...videoSectionAsSlides,
        ]);

        return {
          data: {
            slides,
            categories: (response.category ?? [])
              .map((item) => item.title || item.name || "")
              .filter((value) => value.length > 0)
              .slice(0, 8),
            // Only root categories (no parent). Sort by `order`.
            categoryTiles: (response.category ?? [])
              .filter((item) => item?.categories_id == null)
              .slice()
              .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))
              .map((item, idx) => {
                const name = (item.title || item.name || "").trim();
                if (!name) return null;
                const raw = (item.image || item.banner || "").trim();
                const image = raw ? resolveMediaUrl(raw) : "";
                const tile: { id: string; name: string; image: string; seo?: string } = {
                  id: String(item._id || item.seo || name || idx),
                  name,
                  image,
                };
                const seo = item.seo;
                if (seo) tile.seo = seo;
                return tile;
              })
              .filter((x) => x != null)
              .slice(0, 12),
            featured: (response.onSaleProducts ?? []).map((item) => mapBackendProduct(item as never)),
            brands: brands.filter((item) => item.name.length > 0 && item.image.length > 0),
            premium: (response.premiumProducts ?? []).map((item) => mapBackendProduct(item as never)),
            bestSellerCarousel,
            testimonials,
            ourStory: storySection
              ? {
                  title: storySection.title || "Our Story",
                  subtitle: storySection.sub_title || "",
                  story: storySection.story || "",
                  image: storyImage,
                  images: storyImages.length ? storyImages : storyImage ? [storyImage] : [],
                  stats: storyStats,
                  highlights: storyHighlights,
                }
              : null,
            newArrivalHeroMedia,
            videoSectionSources,
            heroCarouselMedia,
          },
        };
      },
      providesTags: ["Products"],
    }),
  }),
});

export const { useGetHomeContentQuery } = homeApi;
