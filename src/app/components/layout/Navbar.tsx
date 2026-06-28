"use client";

import { useState, useRef, useEffect, type WheelEvent, type UIEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Search, User, Menu, X, ShoppingBag, Heart, LogIn, LogOut, ChevronDown } from "lucide-react";
import gsap from "gsap";
import { useCart } from "@/app/context/CartContext";
import { SafeArea } from "capacitor-plugin-safe-area";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useLazyGetWishlistPageQuery } from "@/features/wishlist/wishlistApi";
import { useSearchShopProductsQuery } from "@/features/products/productApi";
import { useLogoutUserMutation } from "@/features/auth/authApi";
import { logout as logoutAction } from "@/features/auth/authSlice";
import { baseApi } from "@/services/baseApi";
import { clearClientSession } from "@/lib/clientSession";
import { startScroll, stopScroll } from "@/app/components/providers/SmoothScroll";
import { LoadingSpinner } from "../ui/Loader";

const SEARCH_CATEGORIES = [
  { label: "Rings", icon: "/images/svg/rings-l1.svg", href: "/shop?category=Rings" },
  { label: "Earrings", icon: "/images/svg/earrings-l1.svg", href: "/shop?category=Earrings" },
  { label: "Necklaces", icon: "/images/svg/all-jewellery-l1.svg", href: "/shop?category=Necklaces" },
  { label: "Bracelets", icon: "/images/svg/images.svg", href: "/shop?category=Bracelets" },
  { label: "All Jewelry", icon: "/images/svg/wedding-1.svg", href: "/shop?category=" },
];
const SEARCH_PAGE_SIZE = 20;
const NEAR_BOTTOM_THRESHOLD = 200;

const SHOP_CATEGORIES = [
  {
    title: "Category",
    links: [
      { label: "Rings", href: "/shop?category=Rings" },
      { label: "Necklaces", href: "/shop?category=Necklaces" },
      { label: "Bracelets", href: "/shop?category=Bracelets" },
      { label: "Earrings", href: "/shop?category=Earrings" },
      { label: "All Jewelry", href: "/shop?category=" },
    ],
  },
  {
    title: "By Color",
    links: [
      { label: "Gold", href: "/shop?material=Gold" },
      { label: "Silver", href: "/shop?material=Silver" },
      { label: "Platinum", href: "/shop?material=Platinum" },
      { label: "Artificial", href: "/shop?material=Artificial" },
    ],
  },
  {
    title: "Collections",
    links: [
      { label: "New Arrivals", href: "/shop?feature=newArrival&sort=new" },
      { label: "Best Sellers", href: "/shop?feature=bestSeller&sort=best" },
      { label: "Premium Product", href: "/shop?feature=premium" },
      { label: "Featured Product", href: "/shop?feature=featured" },
      { label: "Customizable Product", href: "/shop?feature=customizable" },
    ],
  }
];

const MEGA_MENU_FEATURED = [
  {
    image: "/images/home/collection1.png",
    title: "Diamond Collection",
    href: "/shop?category=Rings",
  },
  {
    image: "/images/home/collection2.png",
    title: "Gold Essentials",
    href: "/shop?material=Gold",
  },
];

const formatPrice = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);

function useSafeAreaInsets() {
  const [insets, setInsets] = useState({ top: 0, right: 0, bottom: 0, left: 0 });

  useEffect(() => {
    SafeArea.getSafeAreaInsets()
      .then(({ insets }) => setInsets(insets))
      .catch(() => {});

    SafeArea.addListener("safeAreaChanged", (data) => {
      setInsets(data.insets);
    });
  }, []);

  return insets;
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { setCartOpen, cartItems } = useCart();
  const insets = useSafeAreaInsets();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const wishlistCount = useAppSelector((s) => s.wishlist.items.length);
  const [fetchWishlistPage] = useLazyGetWishlistPageQuery();

  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [searchSkip, setSearchSkip] = useState(0);

  const menuRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const [shopDropdownOpen, setShopDropdownOpen] = useState(false);
  const shopDropdownRef = useRef<HTMLDivElement>(null);
  const shopLinkRef = useRef<HTMLDivElement>(null);
  const shopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mobileShopOpen, setMobileShopOpen] = useState(false);


  const closeMenu = () => {
    if (!menuRef.current || !overlayRef.current) return setOpen(false);
    const tl = gsap.timeline({ onComplete: () => setOpen(false) });
    tl.to(menuRef.current, { x: "-100%", duration: 0.7, ease: "power3.inOut" }).to(
      overlayRef.current,
      { opacity: 0, duration: 0.4 },
      "-=0.2",
    );
  };

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchOverlayRef = useRef<HTMLDivElement>(null);
  const searchBodyRef = useRef<HTMLDivElement>(null);
  const searchDropdownRef = useRef<HTMLDivElement>(null);

  const [dropdownHeight, setDropdownHeight] = useState(0);

  /* ---------------- ACTIVE LINK ---------------- */
  const navClass = (path: string) =>
    pathname === path
      ? "text-secondary border-b border-secondary pb-1 font-semibold"
      : "text-text-primary hover:text-secondary transition text-base";

  /* ---------------- MOBILE DRAWER ---------------- */
  useEffect(() => {
    if (!menuRef.current || !overlayRef.current || !open) return;
    stopScroll();

    const scrollY = window.scrollY;
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";

    gsap.set(menuRef.current, { x: "-100%" });
    gsap.set(overlayRef.current, { opacity: 0 });

    const tl = gsap.timeline();
    tl.to(overlayRef.current, { opacity: 1, duration: 0.5, ease: "power2.out" }).to(
      menuRef.current,
      { x: "0%", duration: 1.0, ease: "power4.out" },
      "-=0.15",
    );

    return () => {
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      document.body.style.overflow = "";
      window.scrollTo(0, scrollY);
      startScroll();
      setMobileShopOpen(false);
    };
  }, [open]);

  const SEARCH_ICON_ROUTES = [
    "/",
    "/shop",
    "/product-details",
    "/wishlist",
    "/account",
  ] as const;

  function shouldShowSearchIcon(pathname: string): boolean {
    return SEARCH_ICON_ROUTES.some(
      (route) => pathname === route || pathname.startsWith(`${route}/`)
    );
  }

  const showSearchIcon = shouldShowSearchIcon(pathname);
  useEffect(() => {
    if (!showSearchIcon && searchOpen) closeSearch();
  }, [showSearchIcon, searchOpen]);

  /* ---------------- SEARCH PANEL ---------------- */
  useEffect(() => {
    if (!searchRef.current || !searchOverlayRef.current || !searchOpen) return;
    stopScroll();

    const scrollY = window.scrollY;
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";

    gsap.set(searchRef.current, { x: "100%" });
    gsap.set(searchOverlayRef.current, { opacity: 0 });

    const tl = gsap.timeline();
    tl.to(searchOverlayRef.current, { opacity: 1, duration: 0.5, ease: "power2.out" }).to(
      searchRef.current,
      { x: "0%", duration: 1.0, ease: "power4.out" },
      "-=0.15",
    );

    return () => {
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      document.body.style.overflow = "";
      window.scrollTo(0, scrollY);
      startScroll();
    };
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const focusTimer = window.setTimeout(() => searchInputRef.current?.focus(), 120);
    return () => window.clearTimeout(focusTimer);
  }, [searchOpen]);

  // Debounce input changes and reset pagination when the term changes.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchQuery.trim();
      setDebouncedSearchQuery((prev) => {
        if (prev !== next) setSearchSkip(0);
        return next;
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Reset scroll position to top whenever the search term changes.
  useEffect(() => {
    if (searchBodyRef.current) searchBodyRef.current.scrollTop = 0;
  }, [debouncedSearchQuery]);

  const shouldSearch = searchOpen && debouncedSearchQuery.length >= 2;
  const {
    data: searchData,
    isFetching: searchFetching,
    isError: searchError,
  } = useSearchShopProductsQuery(
    { text: debouncedSearchQuery, skip: searchSkip, limit: SEARCH_PAGE_SIZE },
    { skip: !shouldSearch },
  );

  const allSearchResults = searchData?.data ?? [];
  const searchTotalCount = searchData?.count ?? 0;
  const hasMoreSearch = allSearchResults.length < searchTotalCount;
  const isInitialSearchLoading = searchFetching && allSearchResults.length === 0;
  const isLoadingMoreSearch = searchFetching && allSearchResults.length > 0;

  useEffect(() => {
    const el = searchDropdownRef.current;

    if (!el) return;

    requestAnimationFrame(() => {
      setDropdownHeight(el.scrollHeight);
    });
  }, [
    searchOpen,
    searchQuery,
    debouncedSearchQuery,
    allSearchResults.length,
    isInitialSearchLoading,
    searchError,
  ]);

  const closeSearch = () => {
    if (!searchRef.current || !searchOverlayRef.current) {
      setSearchOpen(false);
      setSearchQuery("");
      setDebouncedSearchQuery("");
      setSearchSkip(0);
      return;
    }
    const tl = gsap.timeline({
      onComplete: () => {
        setSearchOpen(false);
        setSearchQuery("");
        setDebouncedSearchQuery("");
        setSearchSkip(0);
        startScroll();
      },
    });
    tl.to(searchRef.current, { x: "100%", duration: 0.7, ease: "power3.inOut" }).to(
      searchOverlayRef.current,
      { opacity: 0, duration: 0.4 },
      "-=0.2",
    );
  };

  const openProductDetails = (id?: string) => {
    if (!id) return;
    closeSearch();
    router.push(`/product-details?id=${encodeURIComponent(id)}`);
  };

  const maybeLoadMore = (el: HTMLDivElement) => {
    if (!shouldSearch || searchFetching || !hasMoreSearch) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < NEAR_BOTTOM_THRESHOLD) {
      setSearchSkip((prev) => prev + SEARCH_PAGE_SIZE);
    }
  };

  const handleSearchBodyWheel = (e: WheelEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.scrollHeight <= el.clientHeight) {
      e.stopPropagation();
      return;
    }

    e.preventDefault();
    e.stopPropagation();
    el.scrollTop += e.deltaY;
    maybeLoadMore(el);
  };

  const handleSearchBodyScroll = (e: UIEvent<HTMLDivElement>) => {
    maybeLoadMore(e.currentTarget);
  };

  const cartCount = isAuthenticated ? cartItems.length : 0;
  const dispatch = useAppDispatch();
  const [logoutUser, { isLoading: loggingOut }] = useLogoutUserMutation();

  const handleLogout = async () => {
    try {
      await logoutUser().unwrap();
    } catch {
      // ignore
    } finally {
      clearClientSession();
      dispatch(logoutAction());
      dispatch(baseApi.util.resetApiState());
      router.push("/");
    }
  };

  return (
    <>
      {/* NAVBAR */}
      <nav
        className="fixed top-0 left-0 w-full z-50 bg-main-background border-b border-secondary/8 backdrop-blur-md h-[82px]">
        <div className="max-w-[1750px] mx-auto h-full px-4 grid grid-cols-3 items-center">
          {/* LEFT */}
          <div className="flex items-center gap-5">
            <button
              onClick={() => (open ? closeMenu() : setOpen(true))}
              className="lg:hidden text-text-primary rounded-xl"
            >
              {open ? <X size={24} /> : <Menu size={24} />}
            </button>

            {/* DESKTOP MENU */}
            <div className="hidden lg:flex items-center gap-10 text-sm  tracking-[2px]">
              <Link href="/" className={`${navClass("/")} nav-link-anim`}>
                Home
              </Link>

              <div
                ref={shopLinkRef}
                onMouseEnter={() => {
                  if (shopTimerRef.current) clearTimeout(shopTimerRef.current);
                  setShopDropdownOpen(true);
                }}
                onMouseLeave={() => {
                  shopTimerRef.current = setTimeout(() => setShopDropdownOpen(false), 150);
                }}
                className="relative flex items-center gap-1"
              >
                <Link href="/shop" className={`${navClass("/shop")} nav-link-anim`}>
                  Shop
                </Link>
                <ChevronDown
                  size={12}
                  className={`text-current transition-transform duration-300 ${shopDropdownOpen ? "rotate-180" : ""}`}
                />
              </div>

              <Link href="/about" className={`${navClass("/about")} nav-link-anim`}>
                About
              </Link>

              <Link href="/contact" className={`${navClass("/contact")} nav-link-anim`}>
                Contact
              </Link>
            </div>
          </div>

          {/* LOGO */}
          <div className="flex justify-center">
            <Link
              href="/"
              className="heading-font text-lg md:text-xl text-text-primary tracking-[4px]"
            >
              <Image
                src="/images/home/logo.png"
                alt="Logo"
                width={180}
                height={60}
                className="object-contain rounded-xl"
              />
            </Link>
          </div>

          {/* RIGHT */}
          <div className="flex justify-end items-center gap-3 md:gap-5 text-text-primary">
            {/* SEARCH */}
            {/* <button onClick={() => setSearchOpen(true)} className="hover:text-secondary transition rounded-xl">
              <Search size={20} />
            </button> */}
            {showSearchIcon && (
              <button onClick={() => setSearchOpen(true)} className="hover:text-secondary transition rounded-xl">
                <Search size={20} />
              </button>
            )}

            {isAuthenticated ? (
              <>
                <Link
                  href="/wishlist"
                  className="relative hover:text-secondary transition"
                  onClick={() => {
                    if (isAuthenticated) void fetchWishlistPage();
                  }}
                >
                  <Heart size={20} />
                  {wishlistCount > 0 && (
                    <span className="absolute -top-2 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-secondary text-white text-2xs flex items-center justify-center leading-none">
                      {wishlistCount}
                    </span>
                  )}
                </Link>

                <Link
                  href="/account"
                  className="hidden lg:block hover:text-secondary transition"
                  aria-label="My account"
                >
                  <User size={20} />
                </Link>

                {/* CART */}
                <button
                  onClick={() => {
                    // On /cart page we already show the full cart, so don't open drawer.
                    if (pathname === "/cart") return;
                    setCartOpen(true);
                  }}
                  className="relative hover:text-secondary transition rounded-xl"
                  aria-label="Open cart"
                >
                  <ShoppingBag size={21} strokeWidth={1.8} />

                  {cartCount > 0 && (
                    <span className="absolute -top-2 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-secondary text-white text-xs flex items-center justify-center leading-none">
                      {cartCount}
                    </span>
                  )}
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="blob-btn hidden lg:inline-flex items-center gap-2 px-4 py-2 rounded-full border border-secondary/30 text-secondary hover:bg-secondary hover:text-white transition-all duration-300 text-sm font-medium"
              >
                <LogIn size={16} />
                Login
              </Link>
            )}
          </div>
        </div>

        {/* MEGA MENU — full-width, positioned under nav */}
        <div
          ref={shopDropdownRef}
          onMouseEnter={() => {
            if (shopTimerRef.current) clearTimeout(shopTimerRef.current);
          }}
          onMouseLeave={() => {
            shopTimerRef.current = setTimeout(() => setShopDropdownOpen(false), 150);
          }}
          className={`
            absolute left-0 w-full
            transition-all duration-300 ease-out
            ${shopDropdownOpen ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 -translate-y-2 pointer-events-none"}
          `}
          style={{ top: "100%", zIndex: 100 }}
        >
          <div className="max-w-full mx-auto px-4 md:px-6 lg:px-0">
            <div className="w-full bg-white shadow-[0_20px_60px_-12px_rgba(0,0,0,0.15)] border border-secondary/8 grid grid-cols-[1fr_380px]">
              {/* LEFT — CATEGORY COLUMNS */}
              <div className="grid grid-cols-4 gap-x-2 p-6">
                {SHOP_CATEGORIES.map((column) => (
                  <div key={column.title} className="min-w-0">
                    <h4 className="text-2xs   tracking-[3px] text-text-secondary mb-2 pb-2  border-secondary/8">
                      {column.title}
                    </h4>
                    <ul className="space-y-1">
                      {column.links.map((link) => (
                        <li key={link.label}>
                          <Link
                            href={link.href}
                            className="block text-xs text-text-primary/80 hover:text-secondary transition-colors duration-200 py-0.5"
                          >
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {/* RIGHT — FEATURED IMAGES */}
              <div className="p-6 flex flex-row items-center gap-5">
                {MEGA_MENU_FEATURED.map((item) => (
                  <Link key={item.title} href={item.href} className="group block flex-1">
                    <div className="relative overflow-hidden">
                      <Image
                        src={item.image}
                        alt={item.title}
                        width={170}
                        height={200}
                        className="w-full aspect-[3/4] object-cover transition duration-500 group-hover:scale-105 rounded-xl"
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors duration-500" />
                    </div>
                    <p className="mt-1.5 text-2xs   tracking-[2px] text-text-primary group-hover:text-secondary transition-colors duration-200">
                      {item.title}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* MOBILE DRAWER OVERLAY */}
      {open && (
        <div
          ref={overlayRef}
          onClick={closeMenu}
          className="fixed inset-0 bg-black/50 backdrop-blur-[3px] z-[60] lg:hidden cursor-pointer"
        />
      )}

      {/* MOBILE DRAWER */}
      {open && (
        <div
          ref={menuRef}
          data-lenis-prevent
          className="fixed top-0 left-0 h-full w-full z-[70] shadow-2xl lg:hidden flex flex-col overflow-hidden"
          style={{
            paddingBottom: insets.bottom ? `${insets.bottom}px` : "env(safe-area-inset-bottom)",
            willChange: "transform",
            background:
              "linear-gradient(135deg, #fffcf5 0%, #ffffff 30%, #fefcf9 60%, #fffdf7 100%)",
          }}
        >
          {/* Decorative gradient overlay */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse at 20% 20%, rgba(167,110,41,0.12) 0%, transparent 50%), radial-gradient(ellipse at 80% 80%, rgba(182,139,61,0.08) 0%, transparent 50%)",
            }}
          />

          {/* DRAWER HEADER */}
          <div className="relative h-[72px] px-5 border-b border-secondary/15 flex items-center justify-between">
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className="heading-font text-xl text-text-primary tracking-[4px]"
            >
              Jewellery
            </Link>
            <button
              onClick={closeMenu}
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 transition"
            >
              <X size={20} className="text-text-secondary" />
            </button>
          </div>

          {/* NAV LINKS */}
          <div className="relative flex-1 overflow-y-auto px-5 py-6 flex flex-col gap-4 text-lg tracking-[2px]">
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className={`${navClass("/")} block hover:translate-x-1.5 transition-all duration-300 text-lg`}
            >
              Home
            </Link>

            <div className="border-b border-secondary/10 pb-2">
              <div className="flex items-center justify-between w-full">
                <Link
                  href="/shop"
                  onClick={() => setOpen(false)}
                  className={`${navClass("/shop")} hover:translate-x-1.5 transition-all duration-300 text-lg`}
                >
                  Shop
                </Link>
                <button
                  onClick={() => setMobileShopOpen(!mobileShopOpen)}
                  className="p-1 hover:bg-black/5 rounded-xl transition"
                  aria-label="Toggle shop menu"
                >
                  <svg
                    className={`w-3 h-3 transition-transform duration-300 ${mobileShopOpen ? "rotate-180" : ""}`}
                    viewBox="0 0 12 12"
                    fill="none"
                  >
                    <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>

              <div
                className={`overflow-y-auto transition-all duration-300 ease-out ${
                  mobileShopOpen ? "max-h-[1000px] opacity-100 mt-3" : "max-h-0 opacity-0"
                }`}
              >
                <div className="space-y-5 pb-3">
                  {SHOP_CATEGORIES.map((column) => (
                    <div key={column.title}>
                      <h4 className="text-xs tracking-[3px] text-text-secondary mb-2 pb-1 border-b border-secondary/10">
                        {column.title}
                      </h4>
                      <div className="space-y-2.5">
                        {column.links.map((link) => (
                          <Link
                            key={link.label}
                            href={link.href}
                            onClick={() => setOpen(false)}
                            className="block text-sm text-text-primary hover:text-secondary transition-colors"
                          >
                            {link.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-secondary/10">
                    {MEGA_MENU_FEATURED.map((item) => (
                      <Link
                        key={item.title}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className="group block"
                      >
                        <div className="relative overflow-hidden rounded-sm">
                          <Image
                            src={item.image}
                            alt={item.title}
                            width={130}
                            height={80}
                            className="w-full h-auto object-cover transition duration-500 group-hover:scale-105 rounded-xl"
                          />
                        </div>
                        <p className="mt-1 text-xs tracking-[2px] text-text-primary group-hover:text-secondary transition-colors">
                          {item.title}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <Link
              href="/about"
              onClick={() => setOpen(false)}
              className={`${navClass("/about")} block text-lg hover:translate-x-1.5 transition-all duration-300`}
            >
              About
            </Link>

            <Link
              href="/contact"
              onClick={() => setOpen(false)}
              className={`${navClass("/contact")} text-lg block hover:translate-x-1.5 transition-all duration-300`}
            >
              Contact
            </Link>
          </div>

          {/* ACCOUNT / LOGIN - BOTTOM */}
          <div className="relative border-t border-secondary/15 px-5 py-5">
            {isAuthenticated ? (
              <div className="space-y-3">
                <Link
                  href="/account"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 group"
                >
                  <div className="w-10 h-10 rounded-full border border-secondary/20 bg-white/80 flex items-center justify-center shrink-0 transition-all duration-300 group-hover:border-secondary/40 group-hover:shadow-sm">
                    <User size={17} className="text-secondary" />
                  </div>
                  <div>
                    <p className="text-lg font-medium text-text-primary group-hover:text-secondary transition-colors">
                      My Account
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    void handleLogout();
                  }}
                  disabled={loggingOut}
                  className="flex items-center gap-3 group w-full cursor-pointer rounded-xl"
                >
                  <div className="text-lg w-10 h-10 rounded-full border border-red-200 bg-red-50 flex items-center justify-center shrink-0 transition-all duration-300 group-hover:border-red-400 group-hover:shadow-sm">
                    <LogOut size={17} className="text-red-400" />
                  </div>
                  <div>
                    <p className="text-lg font-medium text-red-500 group-hover:text-red-600 transition-colors">
                      {loggingOut ? "Logging out..." : "Logout"}
                    </p>
                  </div>
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 group"
              >
                <div className="w-10 h-10 rounded-full border border-secondary/20 bg-white/80 flex items-center justify-center shrink-0 transition-all duration-300 group-hover:border-secondary/40 group-hover:shadow-sm">
                  <LogIn size={17} className="text-secondary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-text-primary group-hover:text-secondary transition-colors">
                    Sign In
                  </p>
                  <p className="text-sm text-text-secondary/60">Access your account</p>
                </div>
              </Link>
            )}
          </div>
        </div>
      )}

      {/* SEARCH OVERLAY */}
      {searchOpen && (
        <div
          ref={searchOverlayRef}
          onClick={closeSearch}
          onWheel={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          className="fixed inset-0 bg-black/30 z-[60] cursor-pointer"
        />
      )}

      {/* SEARCH PANEL */}
      {searchOpen && (
        <div
          ref={searchRef}
          className="fixed top-0 right-0 h-full w-full sm:w-[420px] z-[70] shadow-2xl overflow-hidden"
          data-lenis-prevent
          onWheel={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          style={{
            paddingBottom: insets.bottom ? `${insets.bottom}px` : "env(safe-area-inset-bottom)",
            willChange: "transform",
            background:
              "linear-gradient(135deg, #fffcf5 0%, #ffffff 30%, #fefcf9 60%, #fffdf7 100%)",
          }}
        >
          {/* Decorative gradient overlay */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse at 20% 20%, rgba(167,110,41,0.12) 0%, transparent 50%), radial-gradient(ellipse at 80% 80%, rgba(182,139,61,0.08) 0%, transparent 50%)",
            }}
          />

          {/* HEADER */}
          {/* <div className="h-[82px] px-6 border-b flex items-center justify-between" style={{ paddingTop: insets.top ? `${insets.top}px` : 'env(safe-area-inset-top)' }}>
            <h3 className="text-lg font-medium text-text-primary">Search</h3>

            <button
              onClick={closeSearch}
              className="w-10 h-10 rounded-full border flex items-center justify-center hover:bg-gray-100 transition"
            >
              <X size={18} />
            </button>
          </div> */}

          {/* BODY */}
          <div
            ref={searchBodyRef}
            className="p-6 h-[calc(100%-82px)] overflow-y-auto overscroll-contain"
            data-lenis-prevent
            onWheel={handleSearchBodyWheel}
            onScroll={handleSearchBodyScroll}
            onTouchMove={(e) => e.stopPropagation()}
          >
            <div className="relative border-b border-secondary/20 pb-3">
              <Search
                size={18}
                className="pointer-events-none absolute left-0 top-1 text-text-secondary"
                aria-hidden
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by product name, code or category..."
                className="w-full pl-7 pr-20 text-base focus:outline-none rounded-xl"
                autoComplete="off"
              />
              <div className="absolute right-0 top-0 flex items-center gap-1">
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="px-2 py-1 text-xs text-text-secondary hover:text-text-primary transition rounded-xl"
                  >
                    Clear
                  </button>
                ) : null}
 
                <button
                  type="button"
                  onClick={closeSearch}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-black/5 transition"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div
              ref={searchDropdownRef}
              style={{ height: dropdownHeight }}
              className="overflow-hidden transition-all duration-300 ease-in-out"
            >
              {!searchQuery.trim() ? (
                <>
                  <div className="mt-7 mb-4 flex items-center gap-3">
                    <span className="h-px flex-1 bg-gradient-to-r from-secondary/20 to-transparent" />
                    <span className="text-xs font-medium tracking-[3px] text-secondary uppercase">
                      Search by Category
                    </span>
                    <span className="h-px flex-1 bg-gradient-to-r from-transparent to-secondary/20" />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {SEARCH_CATEGORIES.map((cat) => (
                      <Link
                        key={cat.label}
                        href={cat.href}
                        onClick={closeSearch}
                        className="group flex items-center gap-3 rounded-2xl border border-secondary/10 bg-white/60 p-4 shadow-sm transition-all duration-300 hover:border-secondary/30 hover:bg-white hover:shadow-md"
                      >
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-secondary/[0.07] to-secondary/[0.02] transition duration-300 group-hover:from-secondary/[0.12] group-hover:to-secondary/[0.04]">
                          <Image
                            src={cat.icon}
                            alt={cat.label}
                            width={28}
                            height={28}
                            className="opacity-60 transition duration-300 group-hover:opacity-100"
                          />
                        </div>
                        <span className="text-sm font-medium text-text-primary transition duration-300 group-hover:text-secondary">
                          {cat.label}
                        </span>
                      </Link>
                    ))}
                  </div>
                </>
              ) : searchQuery.trim().length < 2 ? (
                <p className="mt-6 rounded-xl border border-dashed border-secondary/15 bg-secondary-background px-4 py-6 text-center text-sm text-text-secondary">
                  Type at least 2 characters to search products.
                </p>
              ) : (
                <div className="mt-6">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <p className="text-xs text-text-secondary   tracking-[2px]">Search Results</p>
                    {searchTotalCount > 0 ? (
                      <span className="text-xs text-text-secondary">
                        Showing {allSearchResults.length} of {searchTotalCount}
                      </span>
                    ) : null}
                  </div>

                  {isInitialSearchLoading ? (
                    <div className="py-8">
                      <LoadingSpinner text="Searching products..." />
                    </div>
                  ) : searchError ? (
                    <p className="rounded-xl border border-red-100 bg-red-50 px-4 py-6 text-center text-sm text-red-500">
                      Search failed. Please try again.
                    </p>
                  ) : allSearchResults.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-secondary/15 bg-secondary-background px-4 py-6 text-center text-sm text-text-secondary">
                      No products found for “{debouncedSearchQuery}”.
                    </p>
                  ) : (
                    <>
                      <div className="space-y-3">
                        {allSearchResults.map((product) => {
                          const detailId = product.seo || product.id;
                          return (
                            <button
                              key={`${product.id}-${product.selectedVariant ?? ""}`}
                              type="button"
                              onClick={() => openProductDetails(detailId)}
                              className="group flex w-full gap-4 rounded-xl border border-secondary/8 bg-white p-3 text-left shadow-sm transition hover:border-secondary/40 hover:shadow-md"
                            >
                              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-secondary-background">
                                <Image
                                  src={product.image || "/images/placeholder.webp"}
                                  alt={product.name || "Product image"}
                                  fill
                                  sizes="80px"
                                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105 rounded-xl"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="line-clamp-2 text-sm font-medium text-text-primary group-hover:text-secondary">
                                  {product.name}
                                </p>
                                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-secondary">
                                  {product.productCode ? (
                                    <span>Code: {product.productCode}</span>
                                  ) : null}
                                  {product.category ? <span>{product.category}</span> : null}
                                </div>
                                <div className="mt-2 flex items-center gap-2 flex-wrap">
                                  <p className="text-sm font-semibold text-secondary">
                                    {formatPrice(
                                      product.offerPrice && product.offerPrice < product.price
                                        ? product.offerPrice
                                        : product.price,
                                    )}
                                  </p>
                                  {product.mrp &&
                                  product.mrp >
                                    (product.offerPrice && product.offerPrice < product.price
                                      ? product.offerPrice
                                      : product.price) ? (
                                    <p className="text-xs text-text-secondary line-through">
                                      {formatPrice(product.mrp)}
                                    </p>
                                  ) : null}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {isLoadingMoreSearch ? (
                        <div className="mt-4">
                          <LoadingSpinner text="Loading more..." />
                        </div>
                      ) : !hasMoreSearch ? (
                        <p className="mt-4 text-center text-xs text-text-secondary">
                          You&apos;ve reached the end of results.
                        </p>
                      ) : null}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
