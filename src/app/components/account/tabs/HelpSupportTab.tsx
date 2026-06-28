"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import {
  BadgeHelp,
  ChevronDown,
  CreditCard,
  Mail,
  MessageCircle,
  Phone,
  RotateCcw,
  Search,
  Sparkles,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { useGetAllFaqsQuery, type Topic, type FaqItem } from "@/features/support/supportApi";

const SUPPORT_EMAIL = "support@jewellery.com";
const SUPPORT_PHONE_DISPLAY = "+91 1800 000 0000";
const SUPPORT_PHONE_TEL = "+9118000000000";

const TOPIC_ICONS: LucideIcon[] = [Truck, Sparkles, CreditCard, RotateCcw];

function normalize(s: string): string {
  return s.trim().toLowerCase();
}

export default function HelpSupportTab() {
  const [query, setQuery] = useState("");
  const [topicFilter, setTopicFilter] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const faqContentRefs = useRef<(HTMLDivElement | null)[]>([]);
  const { data, isLoading } = useGetAllFaqsQuery();
  const topics = data?.topics ?? [];
  const allFaqs = data?.faqs ?? [];

  const filteredFaqs = useMemo(() => {
    const q = normalize(query);
    return allFaqs.filter((item) => {
      if (topicFilter && item.topicId !== topicFilter) return false;
      if (!q) return true;
      return normalize(item.q + item.a).includes(q);
    });
  }, [allFaqs, query, topicFilter]);

  const toggleFaq = useCallback((index: number) => {
    const currentEl = faqContentRefs.current[index];

    if (openFaq === index) {
      if (!currentEl) return;
      gsap.to(currentEl, {
        height: 0,
        opacity: 0,
        duration: 0.6,
        ease: "power2.out",
        onComplete: () => setOpenFaq(null),
      });
      return;
    }

    if (openFaq !== null) {
      const prevEl = faqContentRefs.current[openFaq];
      if (prevEl) {
        gsap.to(prevEl, {
          height: 0,
          opacity: 0,
          duration: 0.45,
          ease: "power2.out",
        });
      }
    }

    setOpenFaq(index);

    requestAnimationFrame(() => {
      const nextEl = faqContentRefs.current[index];
      if (!nextEl) return;
      gsap.fromTo(
        nextEl,
        { height: 0, opacity: 0 },
        { height: nextEl.scrollHeight, opacity: 1, duration: 0.65, ease: "power3.out" },
      );
    });
  }, [openFaq]);

  // Open first item on mount and reset on filter change
  useEffect(() => {
    faqContentRefs.current.forEach((el, i) => {
      if (i === 0 && filteredFaqs.length > 0) {
        if (el) gsap.set(el, { height: el.scrollHeight, opacity: 1 });
      } else {
        if (el) gsap.set(el, { height: 0, opacity: 0 });
      }
    });
    setOpenFaq(filteredFaqs.length > 0 ? 0 : null);
  }, [filteredFaqs]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash.toLowerCase();
    if (!hash.startsWith("#faq-section") && !hash.startsWith("#faq")) return;

    const scrollToFaq = () => {
      const el = document.getElementById("faq-section");
      if (!el) return false;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const navbarOffset = window.innerWidth < 1024 ? 150 : 120;
      window.scrollTo({ top: Math.max(0, top - navbarOffset), behavior: "smooth" });
      return true;
    };

    if (scrollToFaq()) return;
    const t1 = window.setTimeout(() => { scrollToFaq(); }, 120);
    const t2 = window.setTimeout(() => { scrollToFaq(); }, 320);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  return (
    <section className="space-y-8">
      <div className="rounded-xl bg-white border border-secondary/10 shadow-[0_20px_60px_rgba(0,0,0,.05)] p-6 md:p-8">
        <div className="flex gap-6 flex-row lg:items-end justify-between">
          <div>
            <p className="  tracking-[4px] text-sm text-text-secondary mb-3">We are here for you</p>
            <h2 className="heading-font text-xl md:text-2xl  text-text-primary">Help & Support</h2>
            {/* <p className="text-text-secondary mt-3 max-w-2xl leading-7">
              Browse quick answers, explore topics, or reach our concierge team. Your experience matters to us.
            </p> */}
          </div>
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary ring-1 ring-secondary/20">
            <BadgeHelp size={26} strokeWidth={1.5} aria-hidden />
          </div>
        </div>

        {/* <div className="relative mt-8 max-w-xl">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search help articles…"
            className="h-12 w-full rounded-xl border border-secondary/10 bg-background/20 pl-11 pr-4 text-sm outline-none transition focus:border-secondary"
            aria-label="Search help articles"
          />
        </div> */}
      </div>

      <div>
        <p className="mb-4 px-1 text-sm font-medium   tracking-[3px] text-text-secondary">Popular topics</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {topics.map((t, index) => {
            const Icon = TOPIC_ICONS[index % TOPIC_ICONS.length] ?? BadgeHelp;
            const active = topicFilter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTopicFilter((prev) => (prev === t.id ? null : t.id))}
                className={[
                  "rounded-xl border p-5 text-left shadow-[0_18px_50px_rgba(0,0,0,.04)] transition",
                  active
                    ? "border-secondary bg-secondary/[0.06] ring-1 ring-secondary/25"
                    : "border-secondary/10 bg-white hover:border-secondary/20",
                ].join(" ")}
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                    <Icon size={22} strokeWidth={1.5} aria-hidden />
                  </div>
                  <div>
                    <h3 className="heading-font text-lg text-text-primary">{t.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-text-secondary">{t.blurb}</p>
                    <p className="mt-3 text-xs font-semibold text-secondary">{active ? "Showing related FAQs" : "Tap to filter FAQs"}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div
        id="faq-section"
        className="scroll-mt-28 md:scroll-mt-32 rounded-xl bg-white border border-secondary/10 p-6 md:p-8 shadow-[0_20px_60px_rgba(0,0,0,.05)]"
      >
        <p className="text-sm font-medium   tracking-[3px] text-text-secondary">Contact</p>
        <h3 className="heading-font mt-2 text-xl md:text-2xl lg:text-3xl text-secondary">Concierge</h3>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-secondary">
          Prefer a conversation? Choose the channel that suits you. For order-specific help, include your order number.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="group flex flex-col rounded-xl border border-secondary/10 bg-main-background p-5 transition hover:border-secondary/30 hover:shadow-sm"
          >
            <Mail className="text-secondary" size={22} aria-hidden />
            <span className="mt-3 text-sm font-semibold text-text-primary">Email us</span>
            <span className="mt-1 text-sm text-secondary underline-offset-4 group-hover:underline">{SUPPORT_EMAIL}</span>
          </a>
          <a
            href={`tel:${SUPPORT_PHONE_TEL}`}
            className="group flex flex-col rounded-xl border border-secondary/10 bg-main-background p-5 transition hover:border-secondary/30 hover:shadow-sm"
          >
            <Phone className="text-secondary" size={22} aria-hidden />
            <span className="mt-3 text-sm font-semibold text-text-primary">Call us</span>
            <span className="mt-1 text-sm text-secondary underline-offset-4 group-hover:underline">{SUPPORT_PHONE_DISPLAY}</span>
            <span className="mt-2 text-xs text-text-secondary">Mon–Sat, 10am–7pm IST</span>
          </a>
          <Link
            href="/contact"
            className="group flex flex-col rounded-xl border border-secondary/10 bg-main-background p-5 transition hover:border-secondary/30 hover:shadow-sm"
          >
            <MessageCircle className="text-secondary" size={22} aria-hidden />
            <span className="mt-3 text-sm font-semibold text-text-primary">Message & chat</span>
            <span className="mt-1 text-sm text-text-secondary leading-relaxed">
              Use our contact page or the chat bubble — we reply as soon as we can.
            </span>
            <span className="mt-3 text-sm font-semibold text-secondary">Open contact →</span>
          </Link>
        </div>
      </div>

      <div className="rounded-xl bg-white border border-secondary/10 p-6 md:p-8 shadow-[0_20px_60px_rgba(0,0,0,.05)]">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium   tracking-[3px] text-text-secondary">FAQ</p>
            <h3 className="heading-font mt-1 text-xl md:text-2xl lg:text-3xl text-secondary">Common questions</h3>
          </div>
          {(query || topicFilter) && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setTopicFilter(null);
              }}
              className="self-start rounded-xl text-sm font-semibold text-secondary underline-offset-4 hover:underline sm:self-auto"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="mt-6 space-y-3">
          {isLoading ? (
            <p className="rounded-xl border border-dashed border-secondary/30 bg-main-background px-4 py-8 text-center text-sm text-text-secondary">
              Loading FAQs...
            </p>
          ) : topics.length === 0 ? (
            <p className="rounded-xl border border-dashed border-secondary/30 bg-main-background px-4 py-8 text-center text-sm text-text-secondary">
              FAQs are not available right now. Please try again shortly.
            </p>
          ) : filteredFaqs.length === 0 ? (
            <p className="rounded-xl border border-dashed border-secondary/30 bg-main-background px-4 py-8 text-center text-sm text-text-secondary">
              No articles match your search. Try different words or clear the topic filter.
            </p>
          ) : (
            filteredFaqs.map((item, index) => {
              const open = openFaq === index;
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-secondary/10 bg-main-background/80 overflow-hidden transition hover:border-secondary/20"
                >
                  <button
                    type="button"
                    onClick={() => toggleFaq(index)}
                    className="flex w-full items-center gap-3 rounded-xl px-4 py-4 text-left md:px-5"
                    aria-expanded={open}
                  >
                    <span className="flex-1 heading-font text-base text-text-primary md:text-lg">{item.q}</span>
                    <ChevronDown
                      size={20}
                      className={`shrink-0 text-text-secondary transition-transform duration-500 ${open ? "rotate-180" : ""}`}
                      aria-hidden
                    />
                  </button>
                  <div
                    ref={(el) => { faqContentRefs.current[index] = el; }}
                    style={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="border-t border-secondary/10 px-4 pb-4 pt-3 md:px-5 md:pb-5">
                      <p className="text-sm leading-relaxed text-text-secondary">{item.a}</p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
