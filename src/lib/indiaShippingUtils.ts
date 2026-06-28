import type { MasterState } from "@/features/profile/profileApi";

const INDIA_PIN_REGEX = /^\d{6}$/;
const LETTERS_ONLY_REGEX = /^[a-zA-Z\s.'-]+$/;

export function sanitizeIndiaPin(value: string): string {
  return value.replace(/\D/g, "").slice(0, 6);
}

export function isValidIndiaPin(value: string): boolean {
  return INDIA_PIN_REGEX.test(value.trim());
}

export function sanitizeCountryName(value: string): string {
  return value.replace(/[^a-zA-Z\s]/g, "");
}

export function isValidCountryName(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && LETTERS_ONLY_REGEX.test(trimmed);
}

export function sanitizeCityName(value: string): string {
  return value.replace(/[^a-zA-Z\s.'-]/g, "");
}

export function isValidCityName(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && LETTERS_ONLY_REGEX.test(trimmed);
}

export function titleCaseWords(value: string): string {
  return value
    .split(" ")
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ""))
    .join(" ");
}

export function resolveStateFromName(
  states: MasterState[],
  stateName: string,
): { stateId: string; stateName: string } | null {
  const normalized = stateName.trim().toLowerCase();
  if (!normalized || !states.length) return null;

  const exact = states.find((s) => (s.name ?? "").trim().toLowerCase() === normalized);
  if (exact?._id) {
    return { stateId: String(exact._id), stateName: exact.name?.trim() || stateName.trim() };
  }

  const partial = states.find((s) => {
    const name = (s.name ?? "").trim().toLowerCase();
    return name && (normalized.includes(name) || name.includes(normalized));
  });
  if (partial?._id) {
    return { stateId: String(partial._id), stateName: partial.name?.trim() || stateName.trim() };
  }

  return null;
}

type PincodeApiOffice = {
  Name?: string;
  District?: string;
  State?: string;
};

type PincodeApiResponse = {
  Status?: string;
  PostOffice?: PincodeApiOffice[];
};

export async function fetchPincodeDetails(pin: string): Promise<{
  cities: string[];
  stateName: string;
} | null> {
  const cleaned = sanitizeIndiaPin(pin);
  if (!isValidIndiaPin(cleaned)) return null;

  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${cleaned}`);
    if (!res.ok) return null;

    const payload = (await res.json()) as PincodeApiResponse[];
    const block = Array.isArray(payload) ? payload[0] : null;
    if (!block || block.Status !== "Success" || !Array.isArray(block.PostOffice)) {
      return null;
    }

    const cities = new Set<string>();
    let stateName = "";
    for (const office of block.PostOffice) {
      if (office.District?.trim()) cities.add(titleCaseWords(office.District.trim()));
      if (!stateName && office.State?.trim()) stateName = titleCaseWords(office.State.trim());
    }

    return {
      cities: Array.from(cities).filter(Boolean).sort((a, b) => a.localeCompare(b)),
      stateName,
    };
  } catch {
    return null;
  }
}

export function mergeCityOptions(existing: string[], ...incoming: string[]): string[] {
  const set = new Set<string>();
  for (const value of [...existing, ...incoming]) {
    const trimmed = sanitizeCityName(value).trim();
    if (trimmed) set.add(titleCaseWords(trimmed));
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}
