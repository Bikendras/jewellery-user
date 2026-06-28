"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Crown, BadgeCheck, Pencil } from "lucide-react";
import ProfileEditModal from "./ProfileEditModal";
import { useGetMyDetailsQuery } from "@/features/profile/profileApi";
import { useGetMyOrdersQuery, defaultMyOrdersQuery } from "@/features/orders/ordersApi";
import { resolveMediaUrl } from "@/features/products/productMapper";

function formatInr(amount: number): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "—";
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

export default function ProfileHero() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [editOpen, setEditOpen] = useState(false);
  const { data } = useGetMyDetailsQuery();
  const { data: ordersPayload, isLoading: ordersLoading } =
    useGetMyOrdersQuery(defaultMyOrdersQuery());
  const totalOrders = ordersPayload?.stats.total ?? 0;
  const lifetimeValue = ordersPayload?.lifetimeValue ?? 0;

  const ordersReady = !ordersLoading;
  const name = data?.name || "Private Client";
  const email = data?.email || "—";
  const picUrl = resolveMediaUrl(data?.profilePic);

  useEffect(() => {
    if (!wrapRef.current) return;

    gsap.fromTo(
      wrapRef.current.querySelectorAll(".hero-item"),
      { y: 28, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.9,
        stagger: 0.08,
        ease: "power3.out",
      },
    );
  }, []);

  return (
    <>
      <section
        ref={wrapRef}
        className="grid grid-cols-1 xl:grid-cols-[1.65fr_.75fr] gap-4 md:gap-6"
      >
        {/* LEFT MAIN CARD */}
        <div className="hero-item rounded-[24px] md:rounded-[30px] border border-secondary/10 bg-white shadow-[0_10px_30px_rgba(0,0,0,.04)] md:shadow-[0_20px_60px_rgba(0,0,0,.05)] p-5 md:p-8 min-h-auto md:min-h-[200px]">
          {/* soft glow */}
          {/* <div className="absolute -top-20 -right-20 w-52 h-52 rounded-full bg-secondary/5 blur-3xl" /> */}
          {/* <div className="absolute -bottom-16 left-10 w-44 h-44 rounded-full bg-secondary/5 blur-3xl" /> */}

          {/* EDIT BUTTON */}
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="absolute top-4 right-4 md:top-5 md:right-5 z-20 grid h-9 w-9 md:h-10 md:w-10 place-items-center rounded-full border border-secondary/20 bg-white/80 hover:bg-white transition"
            aria-label="Edit profile"
          >
            <Pencil size={15} />
          </button>

          <div className="relative z-10 flex flex-row items-center text-center md:text-left gap-8">
            {/* IMAGE */}
            <div className="relative shrink-0">
              <div className="relative w-20 h-20 md:w-28 md:h-28 rounded-full overflow-hidden ring-4 ring-background shadow-md">
                {picUrl ? (
                  <Image src={picUrl} alt="Profile" fill className="object-cover rounded-xl" sizes="112px" />
                ) : (
                  <div className="grid h-full place-items-center bg-stone-50 text-2xl md:text-3xl font-semibold text-[var(--color-muted-text)]">
                    {name.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="absolute -bottom-1 -right-1 w-8 h-8 md:w-9 md:h-9 rounded-full bg-secondary text-white flex items-center justify-center shadow-md">
                <BadgeCheck size={14} />
              </div>
            </div>

            {/* CONTENT */}
            <div className="flex-1 min-w-0 text-left">
              <h2 className="hero-item heading-font text-xl leading-none md:text-2xl text-text-primary">
                {name}
              </h2>

              <p className="hero-item text-text-secondary mt-2 md:mt-3 text-sm md:text-base break-all">
                {email}
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT STATS CARD */}
        <div className="hero-item rounded-[24px] md:rounded-[30px] border border-secondary/10 bg-white shadow-[0_10px_30px_rgba(0,0,0,.04)] md:shadow-[0_20px_60px_rgba(0,0,0,.05)] p-5 md:p-8 min-h-auto md:min-h-[200px]">
          {/* MOBILE */}
          <div className="flex md:hidden items-center justify-between gap-4">
            <div className="flex-1">
              <p className="tracking-[3px] text-[11px] text-text-secondary uppercase">
                Total Orders
              </p>

              <h3 className="heading-font text-xl md:text-2xl text-text-primary mt-2 leading-none">
                {ordersReady ? (
                  String(totalOrders)
                ) : (
                  <span className="inline-block h-[0.85em] w-[2ch] rounded-xl bg-black/[0.06] align-middle animate-pulse" />
                )}
              </h3>
            </div>

            <div className="w-px self-stretch bg-black/5" />

            <div className="flex-1 text-right">
              <p className="tracking-[3px] text-[11px] text-text-secondary uppercase">
                Lifetime Value
              </p>

              <div className="text-xl md:text-2xl font-medium text-text-primary mt-2 text-left">
                {ordersReady ? (
                  formatInr(lifetimeValue)
                ) : (
                  <span className="inline-block h-5 w-28 rounded bg-black/[0.06] animate-pulse" />
                )}
              </div>
            </div>
          </div>

          {/* DESKTOP */}
          <div className="hidden md:flex flex-col justify-between h-full bg-white">
            <div>
              <p className="tracking-[4px] text-sm text-text-secondary">Total Orders</p>

              <h3 className="heading-font text-xl md:text-2xl text-text-primary mt-2 leading-none min-h-[1em]">
                {ordersReady ? (
                  String(totalOrders)
                ) : (
                  <span className="inline-block h-[0.85em] w-[2ch] rounded-xl bg-black/[0.06] align-middle animate-pulse" />
                )}
              </h3>
            </div>

            <div className="pt-4 border-t border-secondary/10 mt-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary">Lifetime Value</span>

                <span className="text-lg font-medium text-text-primary min-h-[1.25rem] inline-block">
                  {ordersReady ? (
                    formatInr(lifetimeValue)
                  ) : (
                    <span className="inline-block h-5 w-28 rounded bg-black/[0.06] animate-pulse" />
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ProfileEditModal open={editOpen} onClose={() => setEditOpen(false)} />
    </>
  );
}

function Badge({ text, icon: Icon }: { text: string; icon: any }) {
  return (
    <span className="inline-flex items-center gap-2 px-4 h-10 rounded-full bg-main-background text-sm   tracking-[2px] text-text-primary border border-secondary/10">
      <Icon size={14} className="text-secondary" />
      {text}
    </span>
  );
}
