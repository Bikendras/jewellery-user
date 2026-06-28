"use client";

import { useCallback, useEffect, useRef, useState, type WheelEvent } from "react";
import gsap from "gsap";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LayoutDashboard, Package, RotateCcw, Bell, BadgeHelp, Settings } from "lucide-react";

import AccountSidebar from "./AccountSidebar";
import ProfileHero from "./ProfileHero";
import SavedAddresses from "./SavedAddresses";
import OrdersTab from "./tabs/OrdersTab";
import TrackingTab from "./tabs/TrackingTab";
import ReturnExchangeTab from "./tabs/ReturnExchangeTab";
import NotificationsTab from "./tabs/NotificationsTab";
import HelpSupportTab from "./tabs/HelpSupportTab";
import SettingsTab from "./tabs/SettingsTab";
import CheckoutSuccessHost from "@/app/components/checkout/CheckoutSuccessHost";
import { clearCheckoutSuccessPending } from "@/lib/checkoutSuccessSession";

const mobileTabs = [
  { id: "overview", icon: LayoutDashboard, label: "Overview" },
  { id: "orders", icon: Package, label: "Orders" },
  { id: "returns", icon: RotateCcw, label: "Returns" },
  { id: "notifications", icon: Bell, label: "Notifications" },
  { id: "support", icon: BadgeHelp, label: "Support" },
  { id: "settings", icon: Settings, label: "Settings" },
];

export default function AccountWrapper() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const sidebarScrollRef = useRef<HTMLDivElement>(null);
  const tabsScrollRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState("overview");

  const handleTabChange = useCallback(
    (tab: string) => {
      setActiveTab(tab);
      router.replace(`${pathname}?tab=${encodeURIComponent(tab)}`, { scroll: false });
    },
    [router, pathname],
  );

  const handleSidebarWheel = useCallback((e: WheelEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.scrollHeight <= el.clientHeight) return;

    const atTop = el.scrollTop === 0 && e.deltaY < 0;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1 && e.deltaY > 0;

    if (atTop || atBottom) return;

    e.preventDefault();
    e.stopPropagation();
    el.scrollTop += e.deltaY;
  }, []);

  // Allow deep-linking to a tab. Example: /account?tab=orders
  useEffect(() => {
    const tab = (searchParams.get("tab") ?? "").trim().toLowerCase();
    if (!tab) return;
    setActiveTab(tab);
    if (tab === "orders") {
      clearCheckoutSuccessPending();
    }
  }, [searchParams]);

  useEffect(() => {
    if (activeTab !== "support") return;
    if (typeof window === "undefined") return;
    const hash = window.location.hash.toLowerCase();
    if (!hash.startsWith("#faq-section") && !hash.startsWith("#faq")) return;

    const scrollToFaq = () => {
      const faqEl = document.getElementById("faq-section");
      if (!faqEl) return false;
      const top = faqEl.getBoundingClientRect().top + window.scrollY;
      const navbarOffset = window.innerWidth < 1024 ? 150 : 120;
      window.scrollTo({
        top: Math.max(0, top - navbarOffset),
        behavior: "smooth",
      });
      return true;
    };

    if (scrollToFaq()) return;
    const timeoutIds: number[] = [];
    timeoutIds.push(window.setTimeout(() => { scrollToFaq(); }, 120));
    timeoutIds.push(window.setTimeout(() => { scrollToFaq(); }, 320));
    timeoutIds.push(window.setTimeout(() => { scrollToFaq(); }, 650));

    return () => {
      timeoutIds.forEach((id) => window.clearTimeout(id));
    };
  }, [activeTab, searchParams]);

  /* PAGE LOAD */
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".sidebar-load", {
        x: -40,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
      });

      gsap.from(".content-load", {
        y: 40,
        opacity: 0,
        duration: 0.9,
        delay: 0.15,
        ease: "power3.out",
      });
    }, wrapRef);

    return () => ctx.revert();
  }, []);

  /* TAB SWITCH */
  useEffect(() => {
    if (!contentRef.current) return;

    gsap.fromTo(
      contentRef.current.children,
      { y: 28, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        stagger: 0.08,
        duration: 0.75,
        ease: "power3.out",
      },
    );
  }, [activeTab]);

  return (
    <section ref={wrapRef} className="bg-background relative">
      {/* glow */}
      <div className="absolute top-10 right-0 w-72 h-72 bg-secondary/5 blur-[120px] rounded-full pointer-events-none" />

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 md:py-6 py-0">
        {/* IMPORTANT: items-start */}
        <div className="relative grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-4 md:gap-8">
          {/* ================= SIDEBAR ================= */}
          <aside className="hidden lg:block relative">
            <div
              ref={sidebarScrollRef}
              data-lenis-prevent
              onWheel={handleSidebarWheel}
              className="sticky top-[110px] max-h-[calc(100vh-130px)] overflow-y-auto overscroll-contain pr-2 scrollbar-hide"
            >
              <AccountSidebar activeTab={activeTab} setActiveTab={handleTabChange} />
            </div>
          </aside>

          {/* ================= MOBILE TOP NAV ================= */}
          <div className="lg:hidden fixed top-[var(--navbar-height)] left-0 right-0 bg-white z-20 border-b border-secondary/10">
            <div ref={tabsScrollRef} className="flex overflow-x-auto no-scrollbar px-4 sm:px-6">
              {mobileTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;

                return (
                  <button
                    key={tab.id}
                    onClick={() => handleTabChange(tab.id)}
                    className={`relative flex items-center gap-2 whitespace-nowrap px-5 py-4 text-xs transition-all duration-300 cursor-pointer ${
                      active ? "text-secondary" : "text-text-primary  hover:text-secondary"
                    }`}
                  >
                    <Icon size={15} strokeWidth={active ? 2.3 : 1.8} />

                    <span>{tab.label}</span>

                    {/* active underline */}
                    <span
                      className={`absolute bottom-0 left-0 h-[2px] w-full rounded-full transition-all duration-300 ${
                        active ? "bg-secondary opacity-100" : "bg-transparent opacity-0"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* ================= CONTENT ================= */}
          <main className="content-load min-w-0 lg:pt-0 pt-[60px]">
            <div ref={contentRef} className="space-y-4 md:space-y-4 pb-8">
              {activeTab === "overview" && (
                <>
                  <ProfileHero />
                  <SavedAddresses />
                  {/* <OrderJourney /> */}
                </>
              )}

              {activeTab === "orders" && <OrdersTab />}
              {activeTab === "tracking" && <TrackingTab />}
              {activeTab === "returns" && <ReturnExchangeTab />}
              {activeTab === "notifications" && <NotificationsTab />}
              {activeTab === "support" && <HelpSupportTab />}

              {activeTab === "settings" && <SettingsTab />}
            </div>
          </main>
        </div>
      </div>

      <CheckoutSuccessHost />
    </section>
  );
}
