"use client";

import { useEffect, useRef, useState } from "react";
import { gsapSafeReveal } from "@/lib/gsapSafeReveal";
import { Loader2, MapPin, ShieldCheck, Truck } from "lucide-react";
import type { AddressItem, MasterState } from "@/features/profile/profileApi";
import ProfileAddressesManager from "@/app/components/profile/ProfileAddressesManager";
import {
  fetchPincodeDetails,
  resolveStateFromName,
  sanitizeCityName,
  sanitizeCountryName,
  sanitizeIndiaPin,
  titleCaseWords,
} from "@/lib/indiaShippingUtils";

export type ShippingData = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  apartment: string;
  city: string;
  state: string;
  stateId: string;
  postal: string;
  country: string;
};

type ReverseGeocodeAddress = {
  house_number?: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  quarter?: string;
  locality?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  county?: string;
  state?: string;
  postcode?: string;
  country?: string;
};

type ReverseGeocodeResponse = {
  display_name?: string;
  address?: ReverseGeocodeAddress;
};

const SHIPPING_FIELD_ORDER: (keyof ShippingData)[] = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "address",
  "city",
  "state",
  "postal",
  "country",
];

function scrollToFirstInvalidField(errors: Record<string, string>) {
  const firstField = SHIPPING_FIELD_ORDER.find((field) => errors[field]);
  if (!firstField) return;

  const el = document.getElementById(`checkout-field-${firstField}`);
  if (!el) return;

  el.scrollIntoView({ behavior: "smooth", block: "center" });
  if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) {
    el.focus({ preventScroll: true });
  }
}

type Props = {
  data: ShippingData;
  setData: (next: ShippingData) => void;
  onNext: () => void;
  addresses?: AddressItem[];
  statesMaster?: MasterState[];
  statesLoading?: boolean;
  statesError?: boolean;
  errors?: Record<string, string>;
  scrollToErrorTrigger?: number;
};

export default function ShippingStep({
  data,
  setData,
  onNext,
  addresses = [],
  statesMaster = [],
  statesLoading = false,
  statesError = false,
  errors = {},
  scrollToErrorTrigger = 0,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [showAddressBook, setShowAddressBook] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const lastPinLookupRef = useRef("");
  const prevStatesCountRef = useRef(0);

  useEffect(() => {
    if (!wrapRef.current) return;

    gsapSafeReveal(wrapRef.current.children, { y: 28, duration: 0.7, stagger: 0.08 });
  }, []);

  useEffect(() => {
    if (!scrollToErrorTrigger || !Object.keys(errors).length) return;

    const frame = requestAnimationFrame(() => {
      scrollToFirstInvalidField(errors);
    });
    return () => cancelAnimationFrame(frame);
  }, [scrollToErrorTrigger, errors]);

  const input =
    "w-full h-14 md:h-15 scroll-mt-28 rounded-xl border border-secondary/20 bg-white px-5 text-sm outline-none transition-all duration-300 placeholder:text-black/35 focus:border-secondary focus:ring-2 focus:ring-secondary/10";
  const inputClass = (field: string) =>
    `${input} ${errors[field] ? "border-red-400 focus:border-red-500 focus:ring-red-500/10" : ""}`;

  const titleCase = (value: string) =>
    value
      .split(" ")
      .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ""))
      .join(" ");

  const FieldError = ({ field }: { field: string }) =>
    errors[field] ? (
      <p className="mt-2 px-1 text-xs font-medium text-red-600">{errors[field]}</p>
    ) : null;

  const selectClass = (field: string) =>
    `${input} appearance-none ${errors[field] ? "border-red-400 focus:border-red-500 focus:ring-red-500/10" : ""}`;

  const applyPincodeLookup = async (pin: string, base?: Partial<ShippingData>) => {
    const cleaned = sanitizeIndiaPin(pin);
    if (cleaned.length !== 6) return;
    if (lastPinLookupRef.current === cleaned && !base) return;

    const details = await fetchPincodeDetails(cleaned);
    if (!details) return;
    lastPinLookupRef.current = cleaned;

    const current = { ...data, ...base };
    const resolvedState = resolveStateFromName(statesMaster, details.stateName);

    setData({
      ...current,
      postal: cleaned,
      state: resolvedState?.stateName ?? details.stateName ?? current.state,
      stateId: resolvedState?.stateId ?? current.stateId,
      city: details.cities[0] || current.city || "",
      country: current.country || "India",
    });
  };

  useEffect(() => {
    if (statesMaster.length > 0 && prevStatesCountRef.current === 0) {
      lastPinLookupRef.current = "";
    }
    prevStatesCountRef.current = statesMaster.length;
  }, [statesMaster.length]);

  useEffect(() => {
    if (!statesMaster.length || data.stateId.trim()) return;
    const resolved = resolveStateFromName(statesMaster, data.state);
    if (!resolved?.stateId) return;
    setData({
      ...data,
      stateId: resolved.stateId,
      state: resolved.stateName,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statesMaster, data.state, data.stateId]);

  useEffect(() => {
    const pin = sanitizeIndiaPin(data.postal);
    if (pin.length === 6) {
      void applyPincodeLookup(pin);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.postal, statesMaster.length]);

  const fillCurrentLocation = () => {
    setLocationError("");

    if (!("geolocation" in navigator)) {
      setLocationError("Current location is not supported in this browser.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude: lat, longitude: lng } = position.coords;

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
            {
              headers: {
                Accept: "application/json",
              },
            },
          );

          if (!res.ok) {
            throw new Error("Reverse geocoding failed");
          }

          const location = (await res.json()) as ReverseGeocodeResponse;
          const address = location?.address ?? {};
          const street = [address.house_number, address.road].filter(Boolean).join(" ");
          const area =
            address.neighbourhood || address.suburb || address.quarter || address.locality;
          const addressLine =
            [street, area].filter(Boolean).join(", ") ||
            location?.display_name ||
            `Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}`;

          const geocodedCity = titleCaseWords(
            sanitizeCityName(
              address.city ||
                address.town ||
                address.village ||
                address.municipality ||
                address.county ||
                "",
            ),
          );
          const geocodedStateRaw = address.state?.trim() || "";
          const resolvedState = resolveStateFromName(statesMaster, geocodedStateRaw);
          const geocodedPin = sanitizeIndiaPin(address.postcode || data.postal);
          setData({
            ...data,
            address: addressLine,
            city: geocodedCity || data.city,
            state: resolvedState?.stateName ?? (geocodedStateRaw ? titleCaseWords(geocodedStateRaw) : data.state),
            stateId: resolvedState?.stateId ?? data.stateId,
            postal: geocodedPin || data.postal,
            country: titleCaseWords(sanitizeCountryName(address.country || data.country || "India")),
          });

          if (geocodedPin.length === 6) {
            void applyPincodeLookup(geocodedPin);
          }
        } catch {
          setData({
            ...data,
            address: `Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}`,
          });
        } finally {
          setIsLocating(false);
        }
      },
      (error) => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? "Please allow location access to use your current location."
            : "Unable to get your current location. Please try again.";
        setLocationError(message);
        setIsLocating(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      },
    );
  };

  return (
    <div ref={wrapRef}>
      {/* TITLE */}
      <div className="mb-8 md:mb-10">
        <p className="  tracking-[3px] text-sm text-text-secondary mb-3">Delivery Information</p>

        <h2 className="heading-font text-2xl md:text-4xl text-secondary leading-none mb-4">
          Shipping Details
        </h2>

        <p className="text-text-secondary text-sm md:text-base max-w-xl leading-7">
          Enter your delivery details for secure insured shipping of your selected pieces.
        </p>

        <div className="mt-5">
          <button
            type="button"
            onClick={fillCurrentLocation}
            disabled={isLocating}
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-secondary/25 bg-secondary/5 px-5 text-xs font-medium   tracking-[2px] text-secondary transition hover:border-secondary hover:bg-secondary/10 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLocating ? <Loader2 size={16} className="animate-spin" /> : <MapPin size={16} />}
            {isLocating ? "Getting Location..." : "Use Current Location"}
          </button>
          {locationError ? (
            <p className="mt-2 text-xs font-medium text-red-600">{locationError}</p>
          ) : null}
        </div>
      </div>

      {/* SAVED ADDRESSES */}
      {addresses.length > 0 ? (
        <div className="mb-7 rounded-3xl border border-secondary/[0.15] bg-white p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-text-primary">Saved addresses</p>
              <p className="text-xs text-text-secondary mt-1">
                Select a saved address to auto-fill
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddressBook((v) => !v)}
              className="px-4 h-10 rounded-xl border border-secondary/20 text-xs tracking-[2px]   hover:border-secondary transition"
            >
              {showAddressBook ? "Hide" : "Add new"}
            </button>
          </div>

          <div className="mt-4 grid gap-3">
            {addresses.slice(0, 3).map((a) => {
              const label = a.nickName || a.title || "Address";
              const stateName =
                typeof a.state === "object" && a.state
                  ? (a.state.name ?? "")
                  : ((a.state as string) ?? "");
              const stateId =
                typeof a.state === "object" && a.state ? String(a.state._id ?? "") : "";
              const isDefault = Boolean(a.defaultAddress);
              return (
                <button
                  key={a._id}
                  type="button"
                  onClick={() => {
                    setData({
                      ...data,
                      firstName: a.firstName ? titleCase(a.firstName) : "",
                      lastName: a.lastName ? titleCase(a.lastName) : "",
                      phone: a.phoneNumber ?? "",
                      email: (a as any)?.email ?? data.email ?? "",
                      address: a.address ? titleCase(a.address) : "",
                      apartment: "",
                      city: a.city ? titleCase(a.city) : "",
                      state: stateName ? titleCase(stateName) : "",
                      stateId,
                      postal: sanitizeIndiaPin(a.pinCode ?? ""),
                      country: a.country ? titleCase(sanitizeCountryName(a.country)) : "India",
                    });
                    const nextPostal = sanitizeIndiaPin(a.pinCode ?? "");
                    if (nextPostal.length === 6) {
                      void applyPincodeLookup(nextPostal, {
                        firstName: a.firstName ? titleCase(a.firstName) : "",
                        lastName: a.lastName ? titleCase(a.lastName) : "",
                        phone: a.phoneNumber ?? "",
                        email: (a as any)?.email ?? data.email ?? "",
                        address: a.address ? titleCase(a.address) : "",
                        apartment: "",
                        city: a.city ? titleCase(a.city) : "",
                        state: stateName ? titleCase(stateName) : "",
                        stateId,
                        postal: nextPostal,
                        country: a.country ? titleCase(sanitizeCountryName(a.country)) : "India",
                      });
                    }
                  }}
                  className={`w-full text-left rounded-xl border p-4 transition hover:-translate-y-0.5 ${
                    isDefault ? "border-secondary/40 bg-secondary/5" : "border-secondary/20 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-medium">
                      {label}{" "}
                      {isDefault ? (
                        <span className="text-xs text-secondary ml-2">(Default)</span>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-1 text-xs text-text-secondary leading-6">
                    {[a.address, a.city, a.pinCode].filter(Boolean).join(", ")}
                    {stateName ? ` · ${stateName}` : ""}
                  </div>
                </button>
              );
            })}
          </div>

          {showAddressBook ? (
            <div className="mt-4">
              <ProfileAddressesManager compact />
            </div>
          ) : null}
        </div>
      ) : (
        <div className="mb-7">
          <button
            type="button"
            onClick={() => setShowAddressBook((v) => !v)}
            className="px-5 h-12 rounded-xl border border-secondary/20 text-xs tracking-[2px]   hover:border-secondary transition"
          >
            {showAddressBook ? "Hide address form" : "Add address"}
          </button>
          {showAddressBook ? (
            <div className="mt-4">
              <ProfileAddressesManager compact />
            </div>
          ) : null}
        </div>
      )}

      {/* FORM */}
      <div className="space-y-5">
        {/* ROW 1 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <input
              id="checkout-field-firstName"
              className={inputClass("firstName")}
              placeholder="First Name"
              value={data.firstName}
              onChange={(e) =>
                setData({
                  ...data,
                  firstName: titleCase(e.target.value),
                })
              }
            />
            <FieldError field="firstName" />
          </div>

          <div>
            <input
              id="checkout-field-lastName"
              className={inputClass("lastName")}
              placeholder="Last Name"
              value={data.lastName}
              onChange={(e) =>
                setData({
                  ...data,
                  lastName: titleCase(e.target.value),
                })
              }
            />
            <FieldError field="lastName" />
          </div>
        </div>

        {/* ROW 2 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <input
              id="checkout-field-email"
              className={inputClass("email")}
              placeholder="Email Address"
              type="email"
              value={data.email}
              onChange={(e) =>
                setData({
                  ...data,
                  email: e.target.value,
                })
              }
            />
            <FieldError field="email" />
          </div>

          <div>
            <input
              id="checkout-field-phone"
              type="tel"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={10}
              className={inputClass("phone")}
              placeholder="Phone Number"
              value={data.phone}
              onChange={(e) => {
                const cleaned = e.target.value.replace(/\D/g, "").slice(0, 10);
                setData({
                  ...data,
                  phone: cleaned,
                });
              }}
            />
            <FieldError field="phone" />
          </div>
        </div>

        {/* ADDRESS */}
        <div>
          <input
            id="checkout-field-address"
            className={inputClass("address")}
            placeholder="Street Address"
            value={data.address}
            onChange={(e) =>
              setData({
                ...data,
                address: titleCase(e.target.value),
              })
            }
          />
          <FieldError field="address" />
        </div>

        <input
          className={input}
          placeholder="Apartment / Suite (Optional)"
          value={data.apartment}
          onChange={(e) =>
            setData({
              ...data,
              apartment: titleCase(e.target.value),
            })
          }
        />

        {/* POSTAL COUNTRY */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <input
              id="checkout-field-postal"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              className={inputClass("postal")}
              placeholder="PIN Code"
              value={data.postal}
              onChange={(e) => {
                const cleaned = sanitizeIndiaPin(e.target.value);
                if (cleaned.length < 6) lastPinLookupRef.current = "";
                setData({
                  ...data,
                  postal: cleaned,
                });
              }}
            />
            <FieldError field="postal" />
          </div>

          <div>
            <input
              id="checkout-field-country"
              type="text"
              className={inputClass("country")}
              placeholder="Country"
              value={data.country || "India"}
              onChange={(e) =>
                setData({
                  ...data,
                  country: titleCaseWords(sanitizeCountryName(e.target.value)),
                })
              }
            />
            <FieldError field="country" />
          </div>
        </div>

        {/* STATE CITY */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <select
              id="checkout-field-state"
              className={selectClass("state")}
              value={data.stateId}
              disabled={statesLoading}
              onChange={(e) => {
                const stateId = e.target.value;
                const hit = statesMaster.find((s) => String(s._id) === stateId);
                setData({
                  ...data,
                  stateId,
                  state: hit?.name?.trim() ?? "",
                });
              }}
            >
              <option value="">
                {statesLoading
                  ? "Loading states..."
                  : statesMaster.length
                    ? "Select State"
                    : "No states available"}
              </option>
              {statesMaster.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name}
                </option>
              ))}
            </select>
            {statesError ? (
              <p className="mt-2 px-1 text-xs font-medium text-red-600">
                Could not load states. Please refresh and try again.
              </p>
            ) : null}
            <FieldError field="state" />
          </div>

          <div>
            <input
              id="checkout-field-city"
              type="text"
              className={inputClass("city")}
              placeholder="City"
              value={data.city}
              onChange={(e) =>
                setData({
                  ...data,
                  city: titleCaseWords(sanitizeCityName(e.target.value)),
                })
              }
            />
            <FieldError field="city" />
          </div>
        </div>
      </div>

      {/* TRUST INFO */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
        <div className="rounded-xl border border-secondary/[0.15] p-4 flex gap-3">
          <Truck size={18} className="text-secondary mt-1 shrink-0" />
          <div>
            <p className="text-sm font-medium text-text-primary">Insured Delivery</p>
            <p className="text-xs text-text-secondary mt-1 leading-6">
              Premium protected shipping with tracking.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-secondary/[0.15] p-4 flex gap-3">
          <ShieldCheck size={18} className="text-secondary mt-1 shrink-0" />
          <div>
            <p className="text-sm font-medium text-text-primary">Secure Checkout</p>
            <p className="text-xs text-text-secondary mt-1 leading-6">
              Your information is encrypted end-to-end.
            </p>
          </div>
        </div>
      </div>

      {/* BUTTON */}
      <div className="pt-10">
        <button
          onClick={onNext}
          className="w-full md:w-auto min-w-[260px] h-14 px-10 bg-secondary text-white   tracking-[3px] text-sm rounded-xl btn-hover"
        >
          Continue to Payment →
        </button>
      </div>
    </div>
  );
}
