export type GiftWrapOption = {
  id: string;
  name: string;
  charge: number;
};

export const GIFT_WRAP_OPTIONS: GiftWrapOption[] = [
  { id: "classic", name: "Classic Gift Wrap", charge: 50 },
  { id: "premium", name: "Premium Gift Wrap", charge: 99 },
  { id: "luxury", name: "Luxury Gift Wrap", charge: 149 },
  { id: "festive", name: "Festive Gift Wrap", charge: 199 },
];

/** @deprecated Use `GIFT_WRAP_OPTIONS[0].charge` or selected option charge. */
export const GIFT_WRAP_FEE = GIFT_WRAP_OPTIONS[0].charge;

const BY_ID = new Map(GIFT_WRAP_OPTIONS.map((o) => [o.id, o]));

export function getGiftWrapOption(type: string | null | undefined): GiftWrapOption | null {
  if (!type) return null;
  return BY_ID.get(String(type).trim().toLowerCase()) ?? null;
}

type BasketGiftFields = {
  giftWrap?: boolean;
  giftWrapType?: string | null;
  giftWrapName?: string | null;
  giftWrapCharge?: number | null;
};

export function resolveGiftWrapFromBasket(basket: BasketGiftFields | null | undefined) {
  const type =
    basket?.giftWrapType != null && String(basket.giftWrapType).trim() !== ""
      ? String(basket.giftWrapType).trim().toLowerCase()
      : null;
  const option = type ? getGiftWrapOption(type) : null;
  const chargeFromServer = Number(basket?.giftWrapCharge ?? 0);
  const nameFromServer =
    typeof basket?.giftWrapName === "string" ? basket.giftWrapName.trim() : "";

  if (option) {
    return {
      enabled: true,
      type: option.id,
      name: nameFromServer || option.name,
      charge: Number.isFinite(chargeFromServer) && chargeFromServer > 0 ? chargeFromServer : option.charge,
    };
  }

  if (basket?.giftWrap === true && chargeFromServer > 0) {
    return {
      enabled: true,
      type: type ?? "classic",
      name: nameFromServer || "Gift wrap",
      charge: chargeFromServer,
    };
  }

  return { enabled: false, type: null as string | null, name: "", charge: 0 };
}
