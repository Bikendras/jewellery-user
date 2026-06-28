"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { X, Plus, Minus, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

import { RefreshCcw, ShieldCheck, Leaf, Store, Truck, RotateCcw, Heart, Star } from "lucide-react";
import gsap from "gsap";
import ReviewModal from "./review/ReviewModal";
import CustomerReviews from "./review/CustomerReviews";
import ProductOffersSection from "./offers/ProductOffersSection";

import {
  useGetProductByIdQuery,
  useGetProductReviewsQuery,
  useGetProductsByCategoryQuery,
  PDP_CATEGORY_PRODUCTS_LIMIT,
  PDP_COMPLETE_THE_SET_COUNT,
  selectPdpRelatedProducts,
} from "@/features/products/productApi";
import { buildMediaFromSrcList, getProductListDisplayPrice, resolveDefaultComponentStyleKey } from "@/features/products/productMapper";
import type { ProductVariantSku } from "@/data/products";
import { formatEstimatedDeliveryRange } from "@/lib/deliveryEstimate";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
  useAddWishlistMutation,
  useGetWishlistQuery,
  useRemoveWishlistMutation,
} from "@/features/wishlist/wishlistApi";
import { isWishlistEntryMatch } from "@/features/wishlist/wishlistUtils";
import { useCart } from "@/app/context/CartContext";
import { redirectToLogin } from "@/lib/loginRedirect";
import { clearCheckoutSuccessPending } from "@/lib/checkoutSuccessSession";
import { clearBuyNowSession, resolveBuyNowDisplayPricing } from "@/lib/syncCheckoutBasket";

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export default function ProductDetail() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const productKey = (searchParams.get("id") ?? "").trim();
  const urlVariantId = (searchParams.get("variant") ?? "").trim();
  const urlMetalId = (searchParams.get("metal") ?? "").trim();

  const {
    data: product,
    isLoading,
    isFetching,
    isError,
  } = useGetProductByIdQuery(productKey, {
    skip: !productKey,
  });

  const categoryId = product?.categoryId ? String(product.categoryId) : "";
  const reviewProductId = product?.product_id ? String(product.product_id) : "";
  const {
    data: reviewsData,
    isFetching: reviewsFetching,
    refetch: refetchReviews,
  } = useGetProductReviewsQuery(
    { productId: reviewProductId, limit: 5 },
    { skip: !reviewProductId },
  );
  const { data: categoryRows } = useGetProductsByCategoryQuery(
    { categoryId, limit: PDP_CATEGORY_PRODUCTS_LIMIT },
    { skip: !categoryId || !product },
  );

  const [activeSkuId, setActiveSkuId] = useState<string | null>(null);
  const [selectedColorKey, setSelectedColorKey] = useState<string>("");
  const [selectedStyleKey, setSelectedStyleKey] = useState<string>("");

  const upsellProducts = useMemo(
    () =>
      selectPdpRelatedProducts(
        categoryRows,
        product?.product_id ?? product?.id,
        0,
        PDP_COMPLETE_THE_SET_COUNT,
      ),
    [categoryRows, product?.product_id, product?.id],
  );

  const useConfiguredVariants = Boolean(product?.variantSkus && product.variantSkus.length > 0);

  const activeSku = useMemo((): ProductVariantSku | null => {
    if (!product?.variantSkus?.length) return null;
    if (activeSkuId) {
      const found = product.variantSkus.find((s) => s.id === activeSkuId);
      if (found) return found;
    }
    return product.variantSkus.find((s) => s.inStock) ?? product.variantSkus[0] ?? null;
  }, [product, activeSkuId]);

  const activeColorGroup = useMemo(() => {
    if (!product?.variantColorGroups?.length) return null;
    if (selectedColorKey) {
      const g = product.variantColorGroups.find((x) => x.colorKey === selectedColorKey);
      if (g) return g;
    }
    return product.variantColorGroups[0];
  }, [product, selectedColorKey]);

  const showMetalColorCards = Boolean(
    product?.componentMediaGroups && product.componentMediaGroups.length > 0,
  );
  const showApiColorRow =
    useConfiguredVariants && (product?.variantColorGroups?.length ?? 0) > 1 && !showMetalColorCards;

  const showComponentStyleRow = showMetalColorCards;

  const selectedComponentGallery = useMemo(() => {
    if (!selectedStyleKey || !product?.componentMediaGroups?.length) return null;
    const g = product.componentMediaGroups.find((x) => x.key === selectedStyleKey);
    const m = g?.media?.filter((x) => x.src);
    return m?.length ? m : null;
  }, [selectedStyleKey, product?.componentMediaGroups]);

  const activeFinishGroup = useMemo(() => {
    if (!showMetalColorCards || !selectedStyleKey || !product?.componentMediaGroups?.length) {
      return null;
    }
    return product.componentMediaGroups.find((g) => g.key === selectedStyleKey) ?? null;
  }, [showMetalColorCards, selectedStyleKey, product?.componentMediaGroups]);

  const displaySpecifications = useMemo(() => {
    let base = product?.specifications ?? [];

    const finishWeightEntry =
      showMetalColorCards && selectedStyleKey
        ? activeSku?.metalWeights?.[selectedStyleKey] ??
          (activeFinishGroup?.totalWeight != null
            ? {
                weight: activeFinishGroup.totalWeight,
                unit: activeFinishGroup.totalWeightUnit,
              }
            : undefined)
        : undefined;

    const weightEntry =
      finishWeightEntry ??
      (useConfiguredVariants && activeSku?.totalWeight != null
        ? { weight: activeSku.totalWeight, unit: activeSku.totalWeightUnit }
        : undefined);

    if (weightEntry?.weight != null && weightEntry.weight !== "") {
      const unit =
        typeof weightEntry.unit === "string" && weightEntry.unit.trim()
          ? ` ${weightEntry.unit.trim()}`
          : "";
      base = base.map((s) =>
        s.label === "Total weight"
          ? { ...s, value: `${weightEntry.weight}${unit}`.trim() }
          : s,
      );
    }

    if (!showMetalColorCards || !product?.componentMediaGroups?.length) return base;
    const finishGroup =
      activeFinishGroup ??
      product.componentMediaGroups.find((g) => g.key === selectedStyleKey) ??
      product.componentMediaGroups[0];
    const finishValue = finishGroup?.finishSpecValue?.trim();
    if (!finishValue) return base;
    return [...base, { label: "Finish type", value: finishValue }];
  }, [
    product?.specifications,
    product?.componentMediaGroups,
    showMetalColorCards,
    activeFinishGroup,
    selectedStyleKey,
    useConfiguredVariants,
    activeSku,
    activeFinishGroup,
  ]);

  const priceFromFinish = useMemo(() => {
    const g = activeFinishGroup;
    if (!g) return null;
    const pay = g.priceExclTax ?? g.price ?? g.offerPrice ?? 0;
    return {
      finalPrice: pay,
      priceExclTax: g.priceExclTax ?? pay,
      mrp: g.mrp,
      discountPercent: g.discountPercent ?? 0,
      discountAmount: g.discountAmount ?? 0,
      offerName: g.offerName,
      productDiscountPercent: g.productDiscountPercent ?? 0,
      offerDiscountPercent: g.offerDiscountPercent ?? 0,
      inStock: g.inStock ?? (g.quantity ?? 0) > 0,
    };
  }, [activeFinishGroup]);

  const priceFromSku = useMemo(() => {
    if (!activeSku) return null;
    const final = activeSku.priceExclTax ?? activeSku.price ?? activeSku.offerPrice ?? 0;
    return {
      finalPrice: final,
      priceExclTax: activeSku.priceExclTax ?? final,
      mrp: activeSku.mrp,
      discountPercent: activeSku.discountPercent ?? 0,
      discountAmount: activeSku.discountAmount ?? 0,
      offerName: activeSku.offerName,
      productDiscountPercent: activeSku.productDiscountPercent ?? 0,
      offerDiscountPercent: activeSku.offerDiscountPercent ?? 0,
      inStock: activeSku.inStock,
    };
  }, [activeSku]);

  const activePrice = showMetalColorCards && priceFromFinish ? priceFromFinish : priceFromSku;

  useEffect(() => {
    if (!product) {
      setSelectedStyleKey("");
      return;
    }
    const groups = product.componentMediaGroups;
    if (groups?.length) {
      if (urlMetalId) {
        const metalKey = `metal:${urlMetalId}`;
        if (groups.some((g) => g.key === metalKey)) {
          setSelectedStyleKey(metalKey);
          return;
        }
      }
      setSelectedStyleKey(resolveDefaultComponentStyleKey(product));
    } else {
      setSelectedStyleKey("");
    }
  }, [product?.product_id, product?.componentMediaGroups, product?.defaultMetalComponentId, urlMetalId]);

  useEffect(() => {
    if (!product?.variantSkus?.length) {
      setActiveSkuId(null);
      setSelectedColorKey("");
      return;
    }
    if (urlVariantId) {
      const fromUrl = product.variantSkus.find((s) => String(s.id) === urlVariantId);
      if (fromUrl) {
        setActiveSkuId(fromUrl.id);
        setSelectedColorKey(fromUrl.colorKey);
        return;
      }
    }
    const first = product.variantSkus.find((s) => s.inStock) ?? product.variantSkus[0];
    setActiveSkuId(first.id);
    setSelectedColorKey(first.colorKey);
  }, [product?.product_id, product?.variantSkus, urlVariantId]);

  useEffect(() => {
    if (!useConfiguredVariants || !selectedColorKey || !product?.variantColorGroups?.length) return;
    const g = product.variantColorGroups.find((x) => x.colorKey === selectedColorKey);
    if (!g?.sizes.length) return;
    const pick = g.sizes.find((s) => s.sku.inStock)?.sku ?? g.sizes[0].sku;
    setActiveSkuId(pick.id);
  }, [
    selectedColorKey,
    product?.product_id,
    product?.variantColorGroups,
    useConfiguredVariants,
    product?.variantSkus,
  ]);

  const mediaItems = useMemo(() => {
    if (selectedComponentGallery?.length) {
      return selectedComponentGallery;
    }
    if (useConfiguredVariants && activeSku?.media?.length) {
      return activeSku.media.filter((m) => m.src);
    }
    const media = (product?.media ?? []).filter((m) => m.src);
    if (media.length) return media;
    const list = (product?.images ?? []).filter(Boolean);
    if (list.length) return buildMediaFromSrcList(list);
    if (product?.image) return [{ src: product.image, isVideo: false, isGif: false }];
    return [] as { src: string; isVideo: boolean; isGif: boolean; mimeType?: string }[];
  }, [
    selectedComponentGallery,
    useConfiguredVariants,
    activeSku,
    product?.media,
    product?.images,
    product?.image,
  ]);

  const images = useMemo(() => mediaItems.map((m) => m.src), [mediaItems]);

  const firstStaticForCart = useMemo(
    () => mediaItems.find((m) => !m.isVideo && !m.isGif)?.src || product?.image || "/thumbnail.png",
    [mediaItems, product?.image],
  );

  const [activeImage, setActiveImage] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [localQty, setLocalQty] = useState(1);
  const [openAcc, setOpenAcc] = useState<number | null>(null);
  const [specsOpen, setSpecsOpen] = useState(false);
  const [showZoom, setShowZoom] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const [zoomBounds, setZoomBounds] = useState({ top: 0, left: 0, width: 0, height: 0 });
  const [isDesktop, setIsDesktop] = useState(false);
  const [selectedPolish, setSelectedPolish] = useState("Gold");
  const [reviewOpen, setReviewOpen] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [buyNowLoading, setBuyNowLoading] = useState(false);
  const wishlistBusyRef = useRef(false);

  const maxPurchaseQty = useMemo(() => {
    if (showMetalColorCards && activeFinishGroup) {
      if (!activeFinishGroup.inStock) return 1;
      const n = Number(activeFinishGroup.quantity);
      if (!Number.isFinite(n) || n < 1) return 1;
      return Math.min(99, Math.floor(n));
    }
    if (!useConfiguredVariants || !activeSku?.inStock) return 1;
    const n = Number(activeSku.quantity);
    if (!Number.isFinite(n) || n < 1) return 1;
    return Math.min(99, Math.floor(n));
  }, [
    showMetalColorCards,
    activeFinishGroup,
    useConfiguredVariants,
    activeSku?.inStock,
    activeSku?.quantity,
  ]);

  useEffect(() => {
    setLocalQty((q) => Math.min(Math.max(1, q), maxPurchaseQty));
  }, [maxPurchaseQty, activeSku?.id, selectedStyleKey]);

  useEffect(() => {
    setLocalQty(1);
  }, [selectedStyleKey]);

  const polishOptions = ["Gold", "Silver", "Rose Gold", "Oxidised"];

  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const contentRefs = useRef<(HTMLDivElement | null)[]>([]);
  const specsRef = useRef<HTMLDivElement>(null);
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const { data: wishlistItems } = useGetWishlistQuery(undefined, { skip: !isAuthenticated });
  const [addWishlist] = useAddWishlistMutation();
  const [removeWishlist] = useRemoveWishlistMutation();
  const { addToCart, setCartOpen, cartItems, updateQuantity } = useCart();

  useEffect(() => {
    setActiveImage(0);
    setLocalQty(1);
  }, [product?.product_id, activeSkuId, selectedStyleKey]);

  useEffect(() => {
    if (activeImage >= images.length) setActiveImage(0);
  }, [images.length, activeImage]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    setIsDesktop(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  /* ---------------- GSAP ENTRY ---------------- */
  useEffect(() => {
    if (!product) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      tl.from(leftRef.current, {
        x: -80,
        opacity: 0,
        duration: 1,
        ease: "power4.out",
        clearProps: "opacity,transform",
      }).from(
        rightRef.current,
        {
          x: 80,
          opacity: 0,
          duration: 1,
          ease: "power4.out",
          clearProps: "opacity,transform",
        },
        "-=0.7",
      );
    });

    return () => ctx.revert();
  }, [product?.product_id, product]);

  /* ---------------- FUNCTIONS ---------------- */

  const nextImage = () => {
    if (images.length < 1) return;
    setActiveImage((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    if (images.length < 1) return;
    setActiveImage((prev) => (prev - 1 + images.length) % images.length);
  };

  const toggleAcc = (index: number) => {
    const currentEl = contentRefs.current[index];

    // CLOSE CURRENT
    if (openAcc === index) {
      if (!currentEl) return;

      gsap.to(currentEl, {
        height: 0,
        opacity: 0,
        duration: 0.6,
        ease: "power2.out",
        onComplete: () => setOpenAcc(null),
      });
      return;
    }

    // CLOSE PREVIOUS
    if (openAcc !== null) {
      const prevEl = contentRefs.current[openAcc];

      if (prevEl) {
        gsap.to(prevEl, {
          height: 0,
          opacity: 0,
          duration: 0.45,
          ease: "power2.out",
        });
      }
    }

    setOpenAcc(index);

    requestAnimationFrame(() => {
      const nextEl = contentRefs.current[index];

      if (!nextEl) return;

      gsap.fromTo(
        nextEl,
        {
          height: 0,
          opacity: 0,
        },
        {
          height: nextEl.scrollHeight,
          opacity: 1,
          duration: 0.65,
          ease: "power3.out",
        },
      );
    });
  };

  const toggleSpecs = () => {
    const el = specsRef.current;
    if (!el) return;

    if (specsOpen) {
      gsap.to(el, {
        height: 0,
        opacity: 0,
        duration: 0.6,
        ease: "power2.out",
        onComplete: () => setSpecsOpen(false),
      });
    } else {
      setSpecsOpen(true);
      requestAnimationFrame(() => {
        if (!specsRef.current) return;
        gsap.fromTo(
          specsRef.current,
          { height: 0, opacity: 0 },
          {
            height: specsRef.current.scrollHeight,
            opacity: 1,
            duration: 0.65,
            ease: "power3.out",
          },
        );
      });
    }
  };

  useEffect(() => {
    if (specsRef.current) {
      gsap.set(specsRef.current, { height: 0, opacity: 0 });
    }
  }, [displaySpecifications]);

  const openModal = (index: number) => {
    setActiveImage(index);
    setModalOpen(true);
    document.body.style.overflow = "hidden";
  };

  const closeModal = () => {
    setModalOpen(false);
    document.body.style.overflow = "auto";
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();

    const x = e.clientX - left;
    const y = e.clientY - top;

    const percentX = (x / width) * 100;
    const percentY = (y / height) * 100;

    setZoomPos({ x: percentX, y: percentY });
  };

  const descriptionExtras = useMemo(() => {
    if (!product) return "";
    const extras: string[] = [];
    if (product.promises?.length) extras.push(product.promises.map((p) => `• ${p}`).join("\n"));
    if (product.purchaseIncludes?.length)
      extras.push(product.purchaseIncludes.map((p) => `• ${p}`).join("\n"));
    if (product.tags?.length) extras.push(product.tags.map((p) => `• ${p}`).join("\n"));
    return extras.filter(Boolean).join("\n\n");
  }, [product]);

  const descriptionBody = useMemo(() => {
    if (!product) return "";
    const main = stripHtml(product.description || product.shortDescription || "");
    return [main, descriptionExtras].filter(Boolean).join("\n\n");
  }, [product, descriptionExtras]);

  const hasHtmlDescription = Boolean(product?.description?.includes("<"));

  const deliveryRangeText = useMemo(() => formatEstimatedDeliveryRange(), []);

  const trustLabels = useMemo(() => {
    const fromApi = product?.promises?.filter(Boolean) ?? [];
    if (fromApi.length >= 4) return fromApi.slice(0, 4);
    if (fromApi.length > 0) {
      const pad = ["Secure checkout", "Quality assured", "Packaged with care", "Customer support"];
      return [...fromApi, ...pad].slice(0, 4);
    }
    return ["Insured shipping", "Easy exchange", "Certified jewellery", "Trusted craftsmanship"];
  }, [product?.promises]);

  const careBody = product?.productCare?.trim() || "";

  const skuLabel =
    useConfiguredVariants && activeSku
      ? activeSku.productCode
        ? `SKU: ${activeSku.productCode}`
        : activeSku.label
          ? `Option: ${activeSku.label}`
          : ""
      : product?.product_id
        ? `SKU: ${product.product_id}`
        : product?.id
          ? `SKU: ${product.id}`
          : "";

  const unitPrice = (() => {
    if (!product) return 0;
    if (activePrice) return activePrice.finalPrice;
    if (useConfiguredVariants && activeSku) {
      return activeSku.priceExclTax ?? activeSku.price ?? activeSku.offerPrice ?? 0;
    }
    return product.priceExclTax ?? product.price ?? product.offerPrice ?? 0;
  })();

  if (!productKey) {
    return (
      <section className="bg-main-background">
        <div className="mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center text-text-secondary text-sm">
          Missing product link. Open a product from the shop.
        </div>
      </section>
    );
  }

  if (productKey && (isLoading || isFetching) && !product) {
    return (
      <section className="bg-main-background">
        <div className="mx-auto px-4 sm:px-6 lg:px-8 relative py-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="aspect-square w-full bg-black/10 animate-pulse rounded-sm" />
            <div className="space-y-4 pt-6">
              <div className="h-4 w-40 bg-black/10 animate-pulse rounded" />
              <div className="h-10 w-full max-w-md bg-black/10 animate-pulse rounded" />
              <div className="h-6 w-24 bg-black/10 animate-pulse rounded" />
              <div className="h-24 w-full bg-black/10 animate-pulse rounded" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (productKey && !isLoading && !isFetching && (isError || !product)) {
    return (
      <section className="bg-main-background">
        <div className="mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center text-text-secondary text-sm">
          Product not found.
        </div>
      </section>
    );
  }

  const activeMedia = mediaItems[activeImage];
  const mainSrc = activeMedia?.src?.trim()
    ? activeMedia.src
    : !activeMedia?.isVideo
      ? "/thumbnail.png"
      : "";
  const isActiveVideo = Boolean(activeMedia?.isVideo);
  const isActiveZoomable = !isActiveVideo && !activeMedia?.isGif;

  if (!product) {
    return (
      <section className="bg-main-background">
        <div className="mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center text-text-secondary text-sm">
          Loading…
        </div>
      </section>
    );
  }

  const variantId =
    useConfiguredVariants && activeSku
      ? activeSku.id
      : product.selectedVariant
        ? String(product.selectedVariant)
        : product.variantSkus?.[0]?.id
          ? String(product.variantSkus[0].id)
          : "";
  const cartLineId =
    variantId && showMetalColorCards && selectedStyleKey
      ? `${variantId}::${selectedStyleKey}`
      : variantId;
  const cartLineItem = cartLineId
    ? (cartItems ?? []).find((x) => String(x.id) === cartLineId)
    : undefined;
  const cartLineQty = cartLineItem?.quantity ?? 0;
  const isInCart = cartLineQty > 0;
  const qty = isInCart ? cartLineQty : localQty;
  const currentWishlistMetalId =
    showMetalColorCards && selectedStyleKey.startsWith("metal:")
      ? selectedStyleKey.slice("metal:".length)
      : "";

  const isWished = Boolean(
    isAuthenticated &&
    variantId &&
    (wishlistItems ?? []).some((w) =>
      isWishlistEntryMatch(w, variantId, currentWishlistMetalId || undefined, {
        requireMetalMatch: showMetalColorCards,
      }),
    ),
  );

  const pdpInStock =
    showMetalColorCards && activeFinishGroup
      ? Boolean(activeFinishGroup.inStock)
      : useConfiguredVariants && activeSku
        ? activeSku.inStock
        : product.inStock;

  const handleBuyNow = async () => {
    if (!pdpInStock || buyNowLoading) return;
    if (!isAuthenticated) {
      redirectToLogin(router);
      return;
    }
    const productId = product.product_id ? String(product.product_id) : "";
    if (!variantId || !productId) return;

    setBuyNowLoading(true);
    const bindingKey =
      showMetalColorCards && selectedStyleKey ? selectedStyleKey : undefined;

    const unitTaxAmount = (() => {
      if (showMetalColorCards && activeFinishGroup?.taxAmount) {
        return Number(activeFinishGroup.taxAmount);
      }
      if (useConfiguredVariants && activeSku?.taxAmount) {
        return Number(activeSku.taxAmount);
      }
      return Number(product.taxAmount ?? 0);
    })();
    const taxName = (() => {
      if (showMetalColorCards && activeFinishGroup?.taxName) return activeFinishGroup.taxName;
      if (useConfiguredVariants && activeSku?.taxName) return activeSku.taxName;
      return product.taxName;
    })();
    const buyNowPricing = resolveBuyNowDisplayPricing({
      unitPriceExclTax: unitPrice,
      qty,
      unitTaxAmount,
      taxName,
    });

    clearCheckoutSuccessPending();
    clearBuyNowSession();
    setCartOpen(false);
    try {
      localStorage.setItem(
        "aurora_buy_now",
        JSON.stringify({
          product_id: productId,
          selectedVariant: variantId,
          inventoryBindingKey: bindingKey,
          qty,
          seo: product.seo ?? product.id,
          pricing: buyNowPricing,
          display: {
            id: cartLineId,
            product_id: productId,
            selectedVariant: variantId,
            inventoryBindingKey: bindingKey,
            seo: product.seo ?? product.id,
            name: product.name,
            price: unitPrice,
            quantity: qty,
            image: firstStaticForCart || product.image || "/images/placeholder.webp",
            subtotalExclTax: buyNowPricing.subtotalExclTax,
            taxTotal: buyNowPricing.taxTotal,
            totalInclTax: buyNowPricing.totalInclTax,
            taxName: buyNowPricing.taxName,
          },
        }),
      );
    } catch {
      setBuyNowLoading(false);
      return;
    }

    setBuyNowLoading(false);
    router.push("/checkout?mode=buy_now");
  };

  const handleWishlistToggle = async () => {
    if (!isAuthenticated) {
      redirectToLogin(router);
      return;
    }
    if (!variantId || wishlistBusyRef.current) return;

    wishlistBusyRef.current = true;
    setWishlistBusy(true);
    try {
      const metalComponentId =
        showMetalColorCards && selectedStyleKey.startsWith("metal:")
          ? selectedStyleKey.slice("metal:".length)
          : product.defaultMetalComponentId;

      if (isWished) {
        await removeWishlist({
          variantId,
          ...(metalComponentId ? { metalComponent: metalComponentId } : {}),
        }).unwrap();
      } else {
        const productId = product.product_id ? String(product.product_id) : "";
        const seo = product.seo ?? product.id;
        if (!productId) return;
        await addWishlist({
          product_id: productId,
          selectedVariant: variantId,
          seo,
          ...(metalComponentId ? { metalComponent: metalComponentId } : {}),
        }).unwrap();
      }
    } finally {
      wishlistBusyRef.current = false;
      setWishlistBusy(false);
    }
  };

  return (
    <>
      <section className="bg-main-background ">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-14 relative pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10 items-start relative">
            {/* LEFT SIDE - STICKY IMAGE */}
            <div ref={leftRef} className="lg:sticky lg:top-[110px] self-start lg:max-w-[550px]">
              <div className="p-2 md:p-5">
                {/* MAIN IMAGE / VIDEO */}
                {/* Mobile: horizontal scroll carousel */}
                <div className="lg:hidden relative w-full overflow-hidden" ref={imageRef}>
                  <div
                    className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-smooth"
                    onScroll={(e) => {
                      const el = e.currentTarget;
                      const idx = Math.round(el.scrollLeft / el.clientWidth);
                      if (idx !== activeImage && idx >= 0 && idx < mediaItems.length) {
                        setActiveImage(idx);
                      }
                    }}
                  >
                    {mediaItems.map((m, index) => (
                      <div
                        key={`${m.src}-${index}`}
                        className="w-full flex-shrink-0 snap-start relative aspect-square bg-white"
                        onClick={() => {
                          if (m.isVideo) return;
                          openModal(index);
                        }}
                      >
                        {m.isVideo ? (
                          <video
                            src={m.src}
                            controls
                            playsInline
                            preload="metadata"
                            className="absolute inset-0 w-full h-full object-cover bg-black"
                          />
                        ) : (
                          <Image
                            src={m.src}
                            alt={product.name}
                            fill
                            unoptimized={m.isGif}
                            className="object-cover rounded-xl"
                            sizes="100vw"
                          />
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Dots */}
                  {mediaItems.length > 1 && (
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
                      {mediaItems.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            const el = imageRef.current?.querySelector(".snap-x");
                            if (el) {
                              el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
                            }
                            setActiveImage(i);
                          }}
                          className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                            i === activeImage
                              ? "bg-secondary w-3"
                              : "bg-white hover:bg-white/80"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Desktop: single image with zoom */}
                <div
                  ref={imageRef}
                  onClick={() => {
                    if (isActiveVideo) return;
                    if (mediaItems.length) openModal(activeImage);
                  }}
                  onMouseEnter={() => {
                    if (isDesktop && isActiveZoomable) {
                      setShowZoom(true);
                      if (imageRef.current && rightRef.current) {
                        const imgRect = imageRef.current.getBoundingClientRect();
                        const rightRect = rightRef.current.getBoundingClientRect();
                        setZoomBounds({
                          top: imgRect.top,
                          left: rightRect.left,
                          width: rightRect.width,
                          height: window.innerHeight - imgRect.top - 24,
                        });
                      }
                    }
                  }}
                  onMouseLeave={() => setShowZoom(false)}
                  onMouseMove={isDesktop && isActiveZoomable ? handleMouseMove : undefined}
                  className={`hidden lg:block relative aspect-square w-full bg-white overflow-hidden rounded-xl ${
                    isActiveZoomable ? "cursor-zoom-in" : "cursor-pointer"
                  }`}
                >
                  {mainSrc ? (
                    isActiveVideo ? (
                      <video
                        key={mainSrc}
                        src={mainSrc}
                        controls
                        playsInline
                        preload="metadata"
                        className="absolute inset-0 w-full h-full object-cover bg-black"
                      />
                    ) : (
                      <Image
                        key={mainSrc}
                        src={mainSrc}
                        alt={product.name}
                        fill
                        unoptimized={activeMedia?.isGif}
                        quality={100}
                        sizes="(min-width: 1024px) 50vw, 100vw"
                        className="object-cover rounded-xl transition-opacity duration-500 ease-out"
                      />
                    )
                  ) : (
                    <div className="absolute inset-0 bg-black/10" />
                  )}

                  {showZoom && isActiveZoomable && (
                    <div className="absolute border border-secondary/50 bg-white/20 pointer-events-none" />
                  )}
                </div>

                {/* Thumbnails - Desktop only */}
                <div className="hidden lg:grid lg:grid-cols-4 gap-2 mt-3">
                  {mediaItems.map((m, index) => (
                    <button
                      key={`${m.src}-${index}`}
                      type="button"
                      onClick={() => setActiveImage(index)}
                      className={`rounded-xl relative aspect-square overflow-hidden border bg-white transition group ${
                        activeImage === index
                          ? "border-secondary ring-2 ring-secondary/30"
                          : "border-secondary/10"
                      }`}
                    >
                      {m.isVideo ? (
                        <>
                          <video
                            src={m.src}
                            muted
                            playsInline
                            preload="metadata"
                            className="absolute inset-0 w-full h-full object-cover bg-black"
                          />
                          <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <span className="w-7 h-7 rounded-full bg-black/55 text-white text-xs flex items-center justify-center backdrop-blur-sm">
                              ▶
                            </span>
                          </span>
                        </>
                      ) : (
                        <Image
                          src={m.src}
                          alt="thumb"
                          fill
                          quality={100}
                          unoptimized={m.isGif}
                          sizes="160px"
                          className="object-cover rounded-xl object-center transition-transform duration-300 ease-out group-hover:scale-110"
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* RIGHT SIDE - NATURAL PAGE SCROLL */}
            <div ref={rightRef} className="pt-6 lg:pt-12 relative">
              <div className="max-w-full lg:max-w-[560px]">
                {/* Title */}
                <h1 className="heading-font text-2xl md:text-xl font-light leading-tight text-text-primary">
                  {product.name}
                </h1>

                {/* ── PRICE BLOCK ── */}
                {(() => {
                  const productLevelPay =
                    product.priceExclTax ?? product.price ?? product.offerPrice ?? 0;
                  const safeProductPay = Number.isFinite(Number(productLevelPay))
                    ? Number(productLevelPay)
                    : 0;
                  const finalPrice = activePrice ? activePrice.finalPrice : safeProductPay;
                  const hasDiscount = activePrice
                    ? (activePrice.discountPercent ?? 0) > 0 ||
                      (Boolean(activePrice.mrp) && (activePrice.mrp ?? 0) > finalPrice)
                    : (product.discountPercent ?? 0) > 0 ||
                      (Boolean(product.mrp) && (product.mrp ?? 0) > finalPrice);
                  const hasCampaignOffer = activePrice
                    ? (activePrice.offerDiscountPercent ?? 0) > 0
                    : (product.offerDiscountPercent ?? 0) > 0;
                  const offerBadgeLabel = activePrice?.offerName ?? product.offerName;
                  const showOfferBadge = Boolean(offerBadgeLabel);
                  const artificialReal = product.artificialReal;
                  const isArtificial = artificialReal === "artificial";
                  const isReal = artificialReal === "real";

                  return (
                    <div className="mt-5 space-y-2">
                     

                      {/* Main price row */}
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">                      
                        {/* {hasDiscount && (
                          <span className="text-red-600 text-xl font-bold">
                            -{activePrice ? activePrice.discountPercent : product.discountPercent}%
                          </span>
                        )} */}

                        <span className="text-text-primary text-3xl font-medium">
                          {formatInr(finalPrice)}
                        </span>

                        {/* {showOfferBadge && offerBadgeLabel ? (
                          <span className="inline-block bg-red-600 text-white text-[11px] font-semibold rounded-full px-2.5 py-0.5 tracking-wide self-center mt-1">
                            🏷 {offerBadgeLabel}
                            {hasCampaignOffer
                              ? ` (${activePrice?.offerDiscountPercent ?? product.offerDiscountPercent ?? 0}% off)`
                              : null}
                          </span>
                        ) : null} */}
                      </div>

                      {/* MRP row */}
                      {hasDiscount && (activePrice ? activePrice.mrp : product.mrp) ? (
                        <p className="text-sm text-text-secondary">
                          M.R.P.:{" "}
                          <span className="line-through mr-2">
                            {formatInr((activePrice ? activePrice.mrp : product.mrp) ?? 0)}
                          </span>
                          {/* You save */}
                          {hasDiscount &&
                          (activePrice ? activePrice.discountAmount : product.discountAmount) &&
                          (activePrice ? activePrice.discountAmount : product.discountAmount)! >
                            0 ? (
                            <span className="text-xs text-emerald-700 font-medium">
                              You save{" "}
                              {formatInr(
                                (activePrice
                                  ? activePrice.discountAmount
                                  : product.discountAmount) ?? 0,
                              )}
                            </span>
                          ) : null}
                        </p>
                      ) : null}

                      {/* Discount breakdown: product discount + offer discount */}
                      {/* {(
                        activePrice
                          ? activePrice.productDiscountPercent || activePrice.offerDiscountPercent
                          : product.productDiscountPercent || product.offerDiscountPercent
                      ) ? (
                        <p className="text-sm text-text-secondary">
                          {(
                            activePrice
                              ? activePrice.productDiscountPercent
                              : product.productDiscountPercent
                          ) ? (
                            <span className="font-medium text-text-primary">
                              {activePrice
                                ? activePrice.productDiscountPercent
                                : product.productDiscountPercent}
                              % off on selling price
                            </span>
                          ) : null}
                          {(activePrice
                            ? activePrice.productDiscountPercent
                            : product.productDiscountPercent) &&
                          (activePrice
                            ? activePrice.offerDiscountPercent
                            : product.offerDiscountPercent) ? (
                            <span className="mx-1 text-text-secondary">+</span>
                          ) : null}
                          {(
                            activePrice
                              ? activePrice.offerDiscountPercent
                              : product.offerDiscountPercent
                          ) ? (
                            <span className="font-medium text-text-primary">
                              {activePrice
                                ? activePrice.offerDiscountPercent
                                : product.offerDiscountPercent}
                              % offer
                            </span>
                          ) : null}
                          {(activePrice ? activePrice.discountPercent : product.discountPercent) ? (
                            <span className="ml-1">
                              (={" "}
                              {activePrice ? activePrice.discountPercent : product.discountPercent}%
                              total)
                            </span>
                          ) : null}
                        </p>
                      ) : null} */}
                    </div>
                  );
                })()}

                
                {showComponentStyleRow && product.componentMediaGroups ? (
                  <div className="mt-4">
                    <p className="text-sm font-medium text-text-primary mb-4">Choose your finish</p>
                    <div className="flex flex-wrap gap-3 sm:gap-4">
                      {product.componentMediaGroups.map((g) => {
                        const sel = selectedStyleKey === g.key;
                        const thumb =
                          g.media.find((m) => !m.isVideo && !m.isGif)?.src || "/thumbnail.png";
                        return (
                          <button
                            key={g.key}
                            type="button"
                            onClick={() => setSelectedStyleKey(g.key)}
                            className={`rounded-xl flex flex-col items-center w-[5.25rem] sm:w-28 transition-all duration-300 ${
                              sel ? "scale-[1.02]" : "opacity-90 hover:opacity-100"
                            }`}
                          >
                            <span
                              className={`relative w-full aspect-square  overflow-hidden bg-white shadow-sm border-2 transition-colors rounded-xl ${
                                sel
                                  ? "border-secondary"
                                  : "border-secondary/10 hover:border-secondary/60"
                              }`}
                            >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                               <img
                                 src={thumb}
                                 alt={g.label}
                                 className="absolute inset-0 w-full h-full object-cover rounded-xl"
                               />
                            </span>
                            <span
                              className={`mt-2 text-xs font-semibold   tracking-wide text-center leading-tight px-0.5 ${
                                sel ? "text-secondary" : "text-text-primary"
                              }`}
                            >
                              {g.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {showApiColorRow && product.variantColorGroups ? (
                  <div className="mt-8]">
                    <p className="text-sm font-medium text-text-primary mb-4">Choose your finish</p>
                    <div className="flex flex-wrap gap-3 sm:gap-4">
                      {product.variantColorGroups.map((g) => {
                        const isSelected = selectedColorKey === g.colorKey;
                        const thumb = g.thumbnail || "/thumbnail.png";
                        return (
                          <button
                            key={g.colorKey}
                            type="button"
                            onClick={() => setSelectedColorKey(g.colorKey)}
                            className={`rounded-xl flex flex-col items-center w-[5.25rem] sm:w-28 transition-all duration-300 ${
                              isSelected ? "scale-[1.02]" : "opacity-90 hover:opacity-100"
                            }`}
                          >
                            <span
                              className={`relative w-full aspect-square overflow-hidden bg-white shadow-sm border-2 transition-colors ${
                                isSelected
                                  ? "border-secondary"
                                  : "border-secondary/10 hover:border-secondary/60"
                              }`}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                               <img
                                 src={thumb}
                                 alt={g.colorLabel}
                                 className="absolute inset-0 w-full h-full object-cover rounded-xl"
                               />
                            </span>
                            <span
                              className={`mt-2 text-xs font-semibold   tracking-wide text-center leading-tight px-0.5 ${
                                isSelected ? "text-secondary" : "text-text-primary"
                              }`}
                            >
                              {g.colorLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : !useConfiguredVariants && !product?.variantSkus?.length ? (
                  <div className="mt-8">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm font-medium text-text-primary">
                        Polish:{" "}
                        <span className="text-text-secondary font-normal">{selectedPolish}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      {polishOptions.map((polish) => {
                        const isSelected = selectedPolish === polish;

                        return (
                          <button
                            key={polish}
                            type="button"
                            onClick={() => setSelectedPolish(polish)}
                            className={`h-11 px-5 rounded-full border text-sm tracking-wide transition-all duration-300
          ${
            isSelected
              ? "bg-secondary text-white border-secondary shadow-md scale-[1.03]"
              : "bg-white text-text-primary border-secondary/30 hover:border-secondary hover:text-secondary"
          }`}
                          >
                            {polish}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {/* Admin flags + taxonomy */}
                {/* {product.featureLabels?.length ||
                product.occasions?.length ||
                product.shopFor?.length ||
                product.certifications?.length ? (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {product.featureLabels?.map((t) => (
                      <span
                        key={t}
                        className="rounded-full border border-secondary/40 bg-secondary/10 px-3 py-1 text-sm font-medium   tracking-wide text-text-primary"
                      >
                        {t}
                      </span>
                    ))}
                    {product.occasions?.map((t) => (
                      <span
                        key={`occ-${t}`}
                        className="rounded-full border border-secondary/10 bg-white px-3 py-1 text-sm text-text-secondary"
                      >
                        {t}
                      </span>
                    ))}
                    {product.shopFor?.map((t) => (
                      <span
                        key={`sf-${t}`}
                        className="rounded-full border border-secondary/10 bg-white px-3 py-1 text-sm text-text-secondary"
                      >
                        Shop for: {t}
                      </span>
                    ))}
                    {product.certifications?.map((t) => (
                      <span
                        key={`cert-${t}`}
                        className="rounded-full border border-emerald-700/25 bg-emerald-50 px-3 py-1 text-sm text-emerald-900"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                ) : null} */}

                {displaySpecifications.length ? (
                  <div className="mt-8 border border-secondary/10 overflow-hidden">
                    <button
                      type="button"
                      onClick={toggleSpecs}
                      className="rounded-xl w-full flex items-center justify-between px-4 py-3 text-xs font-semibold   tracking-[0.2em] bg-black/[0.03] border-b border-secondary/10 text-left"
                      aria-expanded={specsOpen}
                    >
                      <span>Specifications</span>
                      {specsOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                    <div ref={specsRef} className="overflow-hidden">
                      <dl className="divide-y divide-black/10">
                        {displaySpecifications.map((row, idx) => (
                          <div
                            key={`spec-${idx}-${row.label}`}
                            className="grid grid-cols-1 sm:grid-cols-[minmax(0,38%)_1fr] gap-1 px-4 py-3 text-sm"
                          >
                            <dt className="text-text-secondary">{row.label}</dt>
                            <dd className="text-text-primary font-medium">{row.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                ) : null}

                {product.otherSpecGroups?.length ? (
                  <div className="mt-6 space-y-4">
                    {product.otherSpecGroups.map((grp) => (
                    <div
                      key={grp.heading ?? "spec-group"}
                      className="overflow-hidden"
                    >
                        {grp.heading ? ( 
                          <p className="px-4 py-3 text-xs font-semibold   tracking-[0.2em] bg-black/[0.03] border-b border-secondary/10">
                            {grp.heading}
                          </p>
                        ) : null}
                        <dl className="divide-y divide-black/10">
                          {grp.specs.map((row) => (
                            <div
                              key={`${grp.heading}-${row.label}-${row.value}`}
                              className="grid grid-cols-1 sm:grid-cols-[minmax(0,38%)_1fr] gap-1 px-4 py-3 text-sm"
                            >
                              <dt className="text-text-secondary">{row.label}</dt>
                              <dd className="text-text-primary font-medium">{row.value}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    ))}
                  </div>
                ) : null}

                {/* Quantity + Wishlist */}
                <div className="mt-8">
                  <p className="text-sm mb-3">Quantity</p>
                  {/* {(showMetalColorCards && activeFinishGroup) ||
                  (useConfiguredVariants && activeSku) ? (
                    <p className="text-xs text-text-secondary mb-2">
                      Up to {maxPurchaseQty} for this option
                      {showMetalColorCards && activeFinishGroup
                        ? activeFinishGroup.quantity != null
                          ? ` (${activeFinishGroup.quantity} in stock)`
                          : ""
                        : activeSku?.quantity != null
                          ? ` (${activeSku.quantity} in stock)`
                          : ""}
                      .
                    </p>
                  ) : null} */}

                   <div className="flex items-center gap-4">
                    {/* Quantity Box */}
                    <div className="flex border border-text-secondary/50 w-[130px] h-11">
                      <button
                        type="button"
                        onClick={() => {
                          if (qty <= 1) return;
                          if (isInCart && cartLineId) {
                            updateQuantity(cartLineId, qty - 1);
                          } else {
                            setLocalQty(qty - 1);
                          }
                        }}
                        disabled={qty <= 1}
                        className="rounded-xl w-11 flex items-center justify-center disabled:opacity-40"
                      >
                        <Minus size={14} className="text-secondary"/>
                      </button>

                      <div className="w-11 flex items-center justify-center text-sm">{qty}</div>

                      <button
                        type="button"
                        onClick={() => {
                          if (qty >= maxPurchaseQty) return;
                          if (isInCart && cartLineId) {
                            updateQuantity(cartLineId, qty + 1);
                          } else {
                            setLocalQty(Math.min(maxPurchaseQty, qty + 1));
                          }
                        }}
                        disabled={qty >= maxPurchaseQty || !pdpInStock}
                        className="rounded-xl w-11 flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Plus size={14} className="text-secondary"/>
                      </button>
                    </div>

                    {/* Wishlist */}
                    <button
                      type="button"
                      disabled={wishlistBusy}
                      aria-busy={wishlistBusy}
                      onClick={() => {
                        void handleWishlistToggle();
                      }}
                      className="rounded-xl w-11 h-11 flex items-center justify-center transition disabled:opacity-50 disabled:pointer-events-none"
                      aria-label="Add to wishlist"
                    >
                      <Heart
                        size={24}
                        className={`transition ${
                          isWished ? "fill-secondary text-secondary" : "text-text-secondary/80"
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* SKU */}
                {skuLabel ? <p className="text-xs text-text-secondary mt-5">{skuLabel}</p> : null}

                {/* Buttons - DESKTOP */}
                <div className="hidden lg:flex items-center gap-3 mt-5">
                  <button
                    type="button"
                    disabled={!pdpInStock}
                    onClick={async () => {
                      if (!pdpInStock) return;
                      const productId = product.product_id ? String(product.product_id) : "";
                      if (!variantId || !productId) return;
                      await addToCart(
                        {
                          id: cartLineId,
                          product_id: productId,
                          selectedVariant: variantId,
                          inventoryBindingKey:
                            showMetalColorCards && selectedStyleKey ? selectedStyleKey : undefined,
                          seo: product.seo ?? product.id,
                          name: product.name,
                          price: unitPrice,
                          image: firstStaticForCart || product.image || "/images/placeholder.webp",
                          maxQuantity: maxPurchaseQty,
                        },
                        qty,
                        { mode: isInCart ? "set" : "increment", maxQuantity: maxPurchaseQty },
                      );
                      if (isAuthenticated) {
                        setCartOpen(true);
                      }
                    }}
                    className="blob-btn rounded-xl flex-1 h-12 border border-secondary tracking-[2px]  duration-300 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {pdpInStock
                      ? isInCart
                        ? `Added To Cart`
                        : `Add To Cart`
                      : "Out of Stock"}
                  </button>

                  <button
                    type="button"
                    disabled={!pdpInStock || buyNowLoading}
                    className="blob-btn rounded-xl flex-1 h-12 !bg-secondary !text-white text-sm font-semibold tracking-[2px] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                    onClick={() => void handleBuyNow()}
                  >
                    {buyNowLoading ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        Processing...
                      </>
                    ) : (
                      "Buy Now"
                    )}
                  </button>
                </div>

                {/* Delivery */}
                <div className="mt-8 text-text-primary">
                  {/* Pickup */}
                  <div className="flex items-start gap-3 pb-5 border-b border-secondary/10">
                    <Store size={18} strokeWidth={1.7} className="mt-[2px] text-main" />

                    <div>
                      <p className="text-sm font-medium">Pickup available at Us Brilliant Shop</p>
                      <p className="text-xs text-text-secondary mt-1">Usually ready in 24 hours</p>
                    </div>
                  </div>

                  {/* Delivery Box */}
                  <div className="mt-5 bg-secondary/10 p-5 space-y-5">
                    {/* Shipping */}
                    <div className="flex items-start gap-3">
                      <Truck size={18} strokeWidth={1.7} className="mt-[2px] text-main" />

                      <div>
                        <p className="text-sm font-medium">
                          Order now — estimated delivery {deliveryRangeText}
                        </p>
                        <p className="text-xs text-text-secondary mt-1">Standard shipping available</p>
                      </div>
                    </div>

                    {/* Return */}
                    <div className="flex items-start gap-3">
                      <RotateCcw size={18} strokeWidth={1.7} className="mt-[2px] text-main" />

                      <div>
                        <p className="text-sm font-medium">21 day hassle free returns</p>
                        <p className="text-xs text-text-secondary mt-1">Easy exchange or refund policy</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-5 text-center text-xs py-5 md:py-7 border-b-1  border-secondary/10 text-text-primary">
                  {trustLabels.map((label, i) => {
                    const Icon = [Truck, RefreshCcw, ShieldCheck, Leaf][i] ?? ShieldCheck;
                    return (
                      <div key={`${label}-${i}`} className="flex flex-col items-center gap-4">
                        <Icon size={18} strokeWidth={1.6} />
                        <span className="leading-snug px-1">{label}</span>
                      </div>
                    );
                  })}
                </div>

                <ProductOffersSection />


                {/* Accordion */}
                <div>
                  {[
                    {
                      title: "Description",
                      render: () =>
                        hasHtmlDescription ? (
                          <div className="space-y-4 pr-2">
                            <div
                              className="product-description-html text-sm text-text-secondary leading-7 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_strong]:font-semibold"
                              dangerouslySetInnerHTML={{ __html: product.description }}
                            />
                            {descriptionExtras ? (
                              <p className="text-sm text-text-secondary leading-7 whitespace-pre-line border-t border-secondary/10 pt-4">
                                {descriptionExtras}
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <p className="text-sm text-text-secondary leading-7 whitespace-pre-line pr-2">
                            {descriptionBody ||
                              "Details for this product will appear here once added in the admin."}
                          </p>
                        ),
                    },
                    {
                      title: "Care Instructions",
                      render: () => (
                        <p className="text-sm text-text-secondary leading-7 whitespace-pre-line pr-2">
                          {careBody ||
                            "Store in dry pouch. Avoid water, perfume and chemicals. Clean with soft cloth after use."}
                        </p>
                      ),
                    },
                    {
                      title: "Delivery And Return",
                      render: () => (
                        <p className="text-sm text-text-secondary leading-7 whitespace-pre-line pr-2">
                          Standard delivery is typically estimated between {deliveryRangeText}{" "}
                          (working days and pin code may vary). Easy 21-day returns after delivery —
                          see our return policy for details.
                        </p>
                      ),
                    },
                  ].map((item, index) => (
                    <div key={item.title} className="border-b-1  border-secondary/10">
                      <button
                        type="button"
                        onClick={() => toggleAcc(index)}
                        className="rounded-xl w-full flex justify-between items-center py-5   tracking-[3px] text-xs"
                      >
                        {item.title}
                        <div
                          className={`transition-transform duration-500 ${
                            openAcc === index ? "rotate-180" : "rotate-0"
                          }`}
                        >
                          <ChevronDown size={16} />
                        </div>
                      </button>

                      <div
                        ref={(el) => {
                          contentRefs.current[index] = el;
                        }}
                        style={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="pb-5">{item.render()}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* COMPLETE THE SET */}
                {upsellProducts.length > 0 ? (
                  <div className="mt-10 border border-secondary/10">
                    <div className="p-5 border-b border-secondary/10">
                      <h3 className="text-lg font-medium">Complete The Set</h3>
                    </div>

                    <div className="divide-y divide-black/10">
                      {upsellProducts.map((row) => {
                        const { sellPrice, mrp } = getProductListDisplayPrice(row);
                        const imgSrc = row.image || "/images/placeholder.webp";
                        return (
                        <div key={row.id} className="flex items-center justify-between p-5">
                          <div className="flex items-center gap-4 min-w-0 flex-1">
                            <div className="w-16 h-16 bg-gray-100 flex items-center justify-center relative overflow-hidden flex-shrink-0 rounded-xl">
                              <Image
                                src={imgSrc}
                                alt={row.name}
                                width={64}
                                height={64}
                                className="object-cover rounded-xl w-full h-full"
                              />
                            </div>

                            <div className="min-w-0">
                              <p className="text-xs tracking-[2px] truncate">{row.name}</p>

                              <div className="mt-1 flex items-center gap-2 flex-wrap">
                                <p className="text-sm">{formatInr(sellPrice)}</p>
                                {mrp ? (
                                  <p className="text-xs text-text-secondary line-through">
                                    {formatInr(mrp)}
                                  </p>
                                ) : null}
                              </div>
                            </div>
                          </div>

                          <Link
                            href={`/product-details?id=${encodeURIComponent(row.seo ?? row.id)}`}
                            className="blob-btn px-2 md:px-5 py-2.5 !text-2xs tracking-[2px] flex-shrink-0"
                          >
                            View Product
                          </Link>
                        </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {/* CUSTOMER REVIEWS SECTION */}
                <div className="mt-8 lg:mt-14">
                  <h3 className="heading-font text-xl md:text-2xl text-text-primary font-light tracking-wide">
                    Customer Reviews
                  </h3>

                  <div className="flex items-center gap-3 mt-4">
                    {(reviewsData?.totalRatings || product?.rating) ? (
                      <>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((i) => {
                            const ratingValue = reviewsData?.totalRatings || product.rating || 0;
                            const filled = i <= Math.round(ratingValue);
                            return (
                              <Star
                                key={i}
                                size={16}
                                className={filled ? "fill-secondary text-secondary" : "fill-none text-text-secondary"}
                                strokeWidth={filled ? 0 : 1.5}
                              />
                            );
                          })}
                        </div>
                        <span className="text-sm font-medium text-text-primary">
                          {(reviewsData?.totalRatings || product.rating || 0).toFixed(1)}
                        </span>
                        {reviewsData?.totalReviews ? (
                          <span className="text-xs text-text-secondary">
                            ({reviewsData.totalReviews} reviews)
                          </span>
                        ) : null}
                      </>
                    ) : null}
                    <Link
                      href={`/product-reviews?productId=${encodeURIComponent(reviewProductId)}&productName=${encodeURIComponent(product.name)}&back=${encodeURIComponent(`/product-details?id=${productKey}`)}`}
                      className="text-xs text-secondary underline hover:no-underline transition ml-auto"
                    >
                      See all reviews
                    </Link>
                  </div>

                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={() => {
                        if (!isAuthenticated) {
                          redirectToLogin(router);
                          return;
                        }
                        setReviewOpen(true);
                      }}
                      className="blob-btn rounded-xl w-full h-12"
                    >
                      Write a review
                    </button>
                  </div>

                  <div className="mt-8">
                    <CustomerReviews reviews={reviewsData?.list ?? []} loading={reviewsFetching} maxItems={5} />
                  </div>
                </div>

                {/* SHARE */}

                {/* SECURE CHECKOUT */}

                {/* <div className="h-14 lg:h-0"></div> */}
                {/* <div className="lg:hidden h-[80px]"></div> */}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ZOOM PREVIEW - fixed to viewport, fills right column on hover */}
      {showZoom && mainSrc && isActiveZoomable && isDesktop && (
        <div
          className="fixed z-50 bg-bg shadow-2xl overflow-hidden pointer-events-none"
          style={{
            top: zoomBounds.top,
            left: zoomBounds.left,
            width: zoomBounds.width,
            height: zoomBounds.height,
          }}
        >
          <div
            className="w-full h-full bg-no-repeat"
            style={{
              backgroundImage: `url(${mainSrc})`,
              backgroundSize: "250%",
              backgroundPosition: `${zoomPos.x}% ${zoomPos.y}%`,
            }}
          />
        </div>
      )}

      {/* MOBILE BOTTOM BAR */}
      <div className="fixed bottom-0 left-0 w-full z-50 lg:hidden bg-white border-t border-secondary/10 shadow-[0_-2px_16px_rgba(0,0,0,0.05)]">
        {/* Gift Checkbox */}
        {/* <div className="px-4 py-3 border-b border-gray-50">
          <label className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={giftWrap}
                onChange={(e) => setGiftWrap(e.target.checked)}
                className="accent-secondary w-4 h-4 rounded"
              />
              <span className="text-sm text-gray-700">Is this a Gift?</span>
              <span className="text-sm">🎁</span>
            </div>
            {giftWrap && (
              <span className="text-xs text-text-secondary">+ {formatInr(99)}</span>
            )}
          </label>
        </div> */}

        {/* Buttons */}
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            type="button"
            disabled={!pdpInStock || buyNowLoading}
            className="rounded-xl flex-1 h-12 blob-btn text-sm font-medium tracking-[1.5px] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-3"
            onClick={() => void handleBuyNow()}
          >
            {buyNowLoading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Processing...
              </>
            ) : (
              "Buy Now"
            )}
          </button>
          <button
            type="button"
            disabled={!pdpInStock}
            onClick={async () => {
              if (!pdpInStock) return;
              const productId = product.product_id ? String(product.product_id) : "";
              if (!variantId || !productId) return;
              await addToCart(
                {
                  id: cartLineId,
                  product_id: productId,
                  selectedVariant: variantId,
                  inventoryBindingKey:
                    showMetalColorCards && selectedStyleKey ? selectedStyleKey : undefined,
                  seo: product.seo ?? product.id,
                  name: product.name,
                  price: unitPrice,
                  image: firstStaticForCart || product.image || "/images/placeholder.webp",
                  maxQuantity: maxPurchaseQty,
                },
                qty,
                { mode: isInCart ? "set" : "increment", maxQuantity: maxPurchaseQty },
              );
              setCartOpen(true);
            }}
            className="rounded-xl flex-1 h-12 bg-secondary text-white text-sm font-medium   tracking-[1.5px] btn-hover disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {pdpInStock ? (isInCart ? `Added To Cart` : `Add To Cart`) : "Out of Stock"}
          </button>
        </div>
      </div>

      {/* ===================================================== */}
      {/* IMAGE MODAL */}
      {/* ===================================================== */}
      {modalOpen && mainSrc && (
        <div className="fixed inset-0 z-[999] bg-black/95 flex items-center justify-center p-5">
          {/* Close */}
          <button type="button" onClick={closeModal} className="rounded-xl absolute top-5 right-5 text-white">
            <X size={28} />
          </button>

          {/* Prev */}
          <button type="button" onClick={prevImage} className="rounded-xl absolute left-5 text-white">
            <ChevronLeft size={34} />
          </button>

          {/* Next */}
          <button type="button" onClick={nextImage} className="rounded-xl absolute right-5 text-white">
            <ChevronRight size={34} />
          </button>

          {/* Zoom Image / Video */}
          <div className="relative w-full max-w-5xl h-[85vh] overflow-hidden flex items-center justify-center">
            {isActiveVideo ? (
              <video
                key={mainSrc}
                src={mainSrc}
                controls
                autoPlay
                playsInline
                className="max-w-full max-h-full bg-black"
              />
            ) : (
              <Image
                src={mainSrc}
                alt="zoom image"
                fill
                unoptimized={activeMedia?.isGif}
                className="object-contain rounded-xl transition duration-500"
              />
            )}
          </div>
        </div>
      )}

      {/* ================= REVIEW MODAL ================= */}
      <ReviewModal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        productId={reviewProductId}
        onSubmitted={() => {
          void refetchReviews();
        }}
      />
    </>
  );
}
