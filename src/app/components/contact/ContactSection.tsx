"use client";

import Link from "next/link";
import { useState } from "react";
import type { ContactRequestType } from "@/features/contact/contactApi";
import {
  useGetContactPageQuery,
  useSubmitContactRequestMutation,
} from "@/features/contact/contactApi";
import Loader from "../ui/Loader";

const TYPES: ContactRequestType[] = ["General", "Feedback", "Support"];

const COUNTRY_CODES = [
  { code: "+91", label: "India (+91)" },
  // { code: "+1", label: "United States (+1)" },
  // { code: "+44", label: "United Kingdom (+44)" },
  // { code: "+971", label: "UAE (+971)" },
  // { code: "+61", label: "Australia (+61)" },
];

const NAME_MAX = 100;
const EMAIL_MIN = 5;
const EMAIL_MAX = 254;
const MESSAGE_MAX = 1000;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const titleCase = (value: string) =>
  value
    .split(" ")
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ""))
    .join(" ");

const inputErrorClass = (hasError: boolean) =>
  hasError ? "border-red-500" : "border-secondary/20";

function getSubmitErrorMessage(err: unknown): string {
  if (!err || typeof err !== "object") return "Something went wrong. Please try again.";
  const maybe = err as { status?: number; data?: unknown };
  const data = maybe.data;
  if (typeof data === "string" && data.trim()) return data;
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
  }
  return "Something went wrong. Please try again.";
}

function buildMapEmbedUrl(location?: {
  placeName?: string;
  address?: string;
  latitude?: number | null;
  longitude?: number | null;
}): string {
  const q = [location?.placeName, location?.address]
    .map((s) => String(s || "").trim())
    .filter(Boolean)
    .join(", ");
  if (q) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&hl=en&z=15&output=embed`;
  }
  const lat = location?.latitude;
  const lng = location?.longitude;
  if (lat != null && lng != null && !Number.isNaN(lat) && !Number.isNaN(lng)) {
    return `https://maps.google.com/maps?q=${lat},${lng}&hl=en&z=15&output=embed`;
  }
  return "";
}

export default function ContactSection() {
  const { data: pageContent, isLoading: pageLoading } = useGetContactPageQuery();
  const [submitContact, { isLoading }] = useSubmitContactRequestMutation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [type, setType] = useState<ContactRequestType>("General");
  const [comments, setComments] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({
    name: "",
    email: "",
    phone: "",
    comments: "",
  });

  const clearFieldError = (field: keyof typeof fieldErrors) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: "" } : prev));
  };

  const validateForm = () => {
    const next = { name: "", email: "", phone: "", comments: "" };
    let isValid = true;
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const cleanedPhone = phone.replace(/\D/g, "");
    const trimmedComments = comments.trim();

    if (!trimmedName) {
      next.name = "Name is required";
      isValid = false;
    } else if (trimmedName.length > NAME_MAX) {
      next.name = `Name must be at most ${NAME_MAX} characters`;
      isValid = false;
    } else if (trimmedName !== titleCase(trimmedName)) {
      next.name = "Each word in the name must start with a capital letter";
      isValid = false;
    }

    if (!trimmedEmail) {
      next.email = "Email is required";
      isValid = false;
    } else if (trimmedEmail.length < EMAIL_MIN) {
      next.email = `Email must be at least ${EMAIL_MIN} characters`;
      isValid = false;
    } else if (trimmedEmail.length > EMAIL_MAX) {
      next.email = `Email must be at most ${EMAIL_MAX} characters`;
      isValid = false;
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      next.email = "Please enter a valid email address";
      isValid = false;
    }

    if (!cleanedPhone) {
      next.phone = "Phone number is required";
      isValid = false;
    } else if (!/^\d{10}$/.test(cleanedPhone)) {
      next.phone = "Phone number must be exactly 10 digits";
      isValid = false;
    }

    if (!trimmedComments) {
      next.comments = "Message is required";
      isValid = false;
    } else if (trimmedComments.length > MESSAGE_MAX) {
      next.comments = `Message must be at most ${MESSAGE_MAX} characters`;
      isValid = false;
    }

    setFieldErrors(next);
    return isValid;
  };

  const eyebrow = pageContent?.eyebrow?.trim() || "";
  const title = pageContent?.title?.trim() || "";
  const contentHtml = pageContent?.contentHtml?.trim() || "";
  const hasCopy = Boolean(eyebrow || title || contentHtml);
  const location = pageContent?.location;
  const mapUrl = buildMapEmbedUrl(location);
  const hasLocationText = Boolean(
    location?.placeName?.trim() || location?.address?.trim()
  );

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!validateForm()) return;
    try {
      const res = await submitContact({
        name: name.trim(),
        email: email.trim(),
        countryCode,
        phone: phone.replace(/\D/g, ""),
        type,
        comments: comments.trim(),
      }).unwrap();
      if (res.success) {
        setSuccess(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
        setName("");
        setEmail("");
        setPhone("");
        setType("General");
        setComments("");
        setFieldErrors({ name: "", email: "", phone: "", comments: "" });
      }
    } catch (err) {
      setError(getSubmitErrorMessage(err));
    }
  };

  if (success) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 md:py-24">
        <div className="rounded-sm border border-secondary/20 bg-white/80 px-8 py-12 text-center shadow-sm">
          <h1 className="heading-font text-3xl font-light text-secondary md:text-4xl">Message received</h1>
          <p className="mt-4 text-text-secondary">
            Thank you for reaching out. Our team will respond as soon as possible.
          </p>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => setSuccess(false)}
              className="h-12 bg-secondary px-8 text-sm font-medium tracking-[2px] text-white   btn-hover rounded-xl"
            >
              Send another message
            </button>
            <Link
              href="/"
              className="inline-flex rounded-xl h-12 items-center justify-center border border-secondary/40 px-8 text-sm font-medium tracking-wide text-secondary hover:bg-secondary/5"
            >
              Back to home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 md:py-20">
      {isLoading && <Loader text="Sending your message..." />}
      <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          {/* <p className="text-xs font-medium   tracking-[0.35em] text-secondary">Get in touch</p>
          <h1 className="heading-font mt-3 text-4xl font-light text-text-primary md:text-5xl">Contact us</h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-text-secondary">
            Whether you have a question about an order, need styling advice, or want to share feedback — we are
            here to help. Fill out the form and we will get back to you shortly.
          </p>
          <ul className="mt-10 space-y-4 text-sm text-text-secondary">
            <li className="flex gap-3">
              <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-secondary" aria-hidden />
              <span>We typically reply within one business day.</span>
            </li>
            <li className="flex gap-3">
              <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-secondary" aria-hidden />
              <span>For order updates, you can also check your account after signing in.</span>
            </li>
          </ul> */}
          {pageLoading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-3 w-24 rounded bg-gray-200" />
              <div className="h-10 w-48 rounded bg-gray-200" />
              <div className="h-20 rounded bg-gray-100" />
            </div>
          ) : hasCopy ? (
            <>
              {eyebrow ? (
                <p className="text-xs font-medium uppercase tracking-[0.35em] text-secondary">{eyebrow}</p>
              ) : null}
              {title ? (
                <h1 className="heading-font mt-3 text-4xl font-light text-text-primary md:text-5xl">{title}</h1>
              ) : null}
              {contentHtml ? (
                <div
                  className="contact-page-content mt-6 max-w-md text-base leading-relaxed text-text-secondary [&_a]:text-secondary [&_a]:underline [&_li]:flex [&_li]:gap-3 [&_li]:items-start [&_p+p]:mt-4 [&_ul]:mt-6 [&_ul]:space-y-4 [&_ul]:text-sm"
                  dangerouslySetInnerHTML={{ __html: contentHtml }}
                />
              ) : null}
            </>
          ) : null}

          {!pageLoading && (mapUrl || hasLocationText) ? (
            <div className={`space-y-4 ${hasCopy ? "mt-10" : ""}`}>
              {location?.placeName?.trim() ? (
                <p className="text-sm font-medium text-text-primary">{location.placeName}</p>
              ) : null}
              {location?.address?.trim() ? (
                <p className="text-sm leading-relaxed text-text-secondary whitespace-pre-line">
                  {location.address}
                </p>
              ) : null}
              {mapUrl ? (
                <div className="overflow-hidden rounded-sm border border-secondary/10 shadow-sm">
                  <iframe
                    title="Store location"
                    src={mapUrl}
                    width="100%"
                    height="260"
                    className="block border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="rounded-sm border border-secondary/8 bg-white p-6 shadow-sm md:p-10">
          <form className="space-y-6" onSubmit={(e) => void onSubmit(e)} noValidate>
            <div>
              <label htmlFor="contact-name" className="mb-2 block text-xs font-medium   tracking-wider text-text-secondary">
                Name
              </label>
              <input
                id="contact-name"
                type="text"
                autoComplete="name"
                maxLength={NAME_MAX}
                className={`w-full border-b bg-transparent py-3 outline-none transition focus:border-secondary rounded-xl ${inputErrorClass(Boolean(fieldErrors.name))}`}
                placeholder="Your full name"
                value={name}
                onChange={(e) => {
                  setName(titleCase(e.target.value));
                  clearFieldError("name");
                }}
              />
              {fieldErrors.name ? <p className="mt-1 text-sm text-red-600">{fieldErrors.name}</p> : null}
            </div>

            <div>
              <label htmlFor="contact-email" className="mb-2 block text-xs font-medium   tracking-wider text-text-secondary">
                Email
              </label>
              <input
                id="contact-email"
                type="email"
                autoComplete="email"
                maxLength={EMAIL_MAX}
                className={`w-full border-b bg-transparent py-3 outline-none transition focus:border-secondary rounded-xl ${inputErrorClass(Boolean(fieldErrors.email))}`}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError("email");
                }}
              />
              {fieldErrors.email ? <p className="mt-1 text-sm text-red-600">{fieldErrors.email}</p> : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-[minmax(0,140px)_1fr]">
              <div>
                <label htmlFor="contact-cc" className="mb-2 block text-xs font-medium   tracking-wider text-text-secondary">
                  Code
                </label>
                <select
                  id="contact-cc"
                  className="w-full cursor-pointer border-b border-secondary/20 bg-transparent py-3 outline-none focus:border-secondary rounded-xl"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="contact-phone" className="mb-2 block text-xs font-medium   tracking-wider text-text-secondary">
                  Phone
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={10}
                  autoComplete="tel"
                  className={`w-full border-b bg-transparent py-3 outline-none transition focus:border-secondary rounded-xl ${inputErrorClass(Boolean(fieldErrors.phone))}`}
                  placeholder="Phone number"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
                    clearFieldError("phone");
                  }}
                />
                {fieldErrors.phone ? <p className="mt-1 text-sm text-red-600">{fieldErrors.phone}</p> : null}
              </div>
            </div>

            <div>
              <label htmlFor="contact-type" className="mb-2 block text-xs font-medium   tracking-wider text-text-secondary">
                Type
              </label>
              <select
                id="contact-type"
                className="w-full cursor-pointer border-b border-secondary/20 bg-transparent py-3 outline-none focus:border-secondary rounded-xl"
                value={type}
                onChange={(e) => setType(e.target.value as ContactRequestType)}
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="contact-message" className="mb-2 block text-xs font-medium   tracking-wider text-text-secondary">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={5}
                maxLength={MESSAGE_MAX}
                className={`w-full resize-y border bg-[#faf9f7] px-3 py-3 text-sm outline-none transition focus:border-secondary rounded-xl ${fieldErrors.comments ? "border-red-500" : "border-secondary/15"}`}
                placeholder="How can we help?"
                value={comments}
                onChange={(e) => {
                  setComments(e.target.value);
                  clearFieldError("comments");
                }}
              />
              {fieldErrors.comments ? <p className="mt-1 text-sm text-red-600">{fieldErrors.comments}</p> : null}
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-14 bg-secondary text-white tracking-[2px]   btn-hover rounded-xl disabled:cursor-not-allowed disabled:opacity-70"
            >
              Submit
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
