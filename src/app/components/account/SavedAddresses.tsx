"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { MapPin, CheckCircle2 } from "lucide-react";

import { useAppSelector } from "@/hooks/useAppSelector";
import {
  useGetAddressesQuery,
  type AddressItem,
} from "@/features/profile/profileApi";

function stateLabel(s: AddressItem["state"]) {
  if (!s) return "";
  if (typeof s === "string") return s;
  return s.name ?? "";
}

type CardItem = {
  id: string;
  title: string;
  default: boolean;
  lines: string[];
};

function toCardItems(addresses: AddressItem[]): CardItem[] {
  return addresses.map((a) => {
    const title = a.nickName || a.title || "Address";
    const name = [a.firstName, a.lastName].filter(Boolean).join(" ");
    const streetCityPin = [a.address, a.city, a.pinCode]
      .filter(Boolean)
      .join(", ");

    const state = stateLabel(a.state);
    let line2 = state ? `${streetCityPin} · ${state}` : streetCityPin;
    if (a.country) line2 += `, ${a.country}`;

    const lines: string[] = [];

    if (name) lines.push(name);
    if (line2) lines.push(line2);
    if (a.phoneNumber) lines.push(a.phoneNumber);

    return {
      id: a._id,
      title,
      default: Boolean(a.defaultAddress),
      lines,
    };
  });
}

export default function SavedAddresses() {
  const wrapRef = useRef<HTMLDivElement>(null);

  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const isAuthenticated = useAppSelector(
    (s) => s.auth.isAuthenticated
  );

  const { data: rawAddresses, isLoading } =
    useGetAddressesQuery(undefined, {
      skip: !mounted || !isAuthenticated,
    });

  const items = useMemo(
    () =>
      toCardItems(
        Array.isArray(rawAddresses) ? rawAddresses : []
      ),
    [rawAddresses]
  );

  useEffect(() => {
    if (!mounted || !wrapRef.current) return;
    if (isLoading) return;

    gsap.fromTo(
      wrapRef.current.querySelectorAll(".address-item"),
      { y: 28, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        stagger: 0.08,
        duration: 0.8,
        ease: "power3.out",
      }
    );
  }, [mounted, isLoading, items]);

  return (
    <section
      ref={wrapRef}
      className="rounded-[24px] md:rounded-[30px] border border-secondary/10 bg-white shadow-[0_10px_30px_rgba(0,0,0,.04)] md:shadow-[0_20px_60px_rgba(0,0,0,.04)] p-5 md:p-8"
    >
      <div className="address-item flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 md:gap-5 mb-4 md:mb-6">
        <div>
          <p className="tracking-[3px] text-[11px] md:text-sm text-text-secondary mb-2 md:mb-3 uppercase">
            Delivery Details
          </p>

          <h3 className="heading-font text-xl md:text-2xl text-text-primary leading-none">
            Saved Addresses
          </h3>
        </div>
      </div>

      {!mounted || isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <div className="h-40 animate-pulse rounded-[22px] md:rounded-[26px] bg-main-background" />

          <div className="h-40 animate-pulse rounded-[22px] md:rounded-[26px] bg-main-background hidden md:block" />
        </div>
      ) : !isAuthenticated ? (
        <div className="address-item rounded-[22px] md:rounded-[26px] border border-secondary/10 bg-main-background p-6 md:p-8 text-center text-sm text-text-secondary">
          Sign in to view and manage your saved delivery
          addresses.
        </div>
      ) : items.length === 0 ? (
        <div className="address-item flex flex-col items-center rounded-[22px] md:rounded-[26px] border border-secondary/10 bg-main-background px-4 md:px-8 py-6 md:py-12 text-center">
          <div className="flex h-12 w-12 md:h-14 md:w-14 items-center justify-center rounded-full bg-white shadow-sm">
            <MapPin
              size={20}
              className="text-secondary"
            />
          </div>

          <p className="mt-4 text-sm text-text-secondary max-w-md leading-relaxed">
            No saved addresses yet. Open{" "}
            <span className="font-medium text-text-primary">
              Edit profile
            </span>{" "}
            to add your delivery addresses.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          {items.map((item) => (
            <AddressCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </section>
  );
}

function AddressCard({ item }: { item: CardItem }) {
  return (
    <div className="address-item group rounded-[22px] md:rounded-[26px] border border-secondary/10 bg-main-background p-3 md:p-7 hover:shadow-[0_18px_45px_rgba(0,0,0,.05)] transition-all duration-500">
      
      <div className="flex items-start justify-between gap-2 md:gap-4 mb-3 md:mb-6">
        
        <div className="flex items-start gap-3">
          
          <div className="w-10 h-10 md:w-11 md:h-11 rounded-full bg-secondary text-white flex items-center justify-center shrink-0">
            <MapPin size={16} />
          </div>

          <div className="flex items-center justify-around gap-2 md:gap-3">
            <h4 className="text-[22px] md:text-lg font-medium text-text-primary leading-none">
              {item.title}
            </h4>

            {item.default && (
              <div className="inline-flex items-center gap-1.5 px-3 h-7 rounded-full bg-white border border-secondary/10">
                <CheckCircle2
                  size={13}
                  className="text-secondary"
                />

                <span className="tracking-[2px] text-[10px] md:text-xs text-secondary font-medium uppercase">
                  Default
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-0.5 md:space-y-2 text-sm md:text-sm text-text-secondary leading-6 md:leading-7">
        {item.lines.map((line, idx) => (
          <p
            key={`${item.id}-${idx}`}
            className="break-words"
          >
            {line}
          </p>
        ))}
      </div>
    </div>
  );
}