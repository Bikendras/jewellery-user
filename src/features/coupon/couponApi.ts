import { baseApi } from "@/services/baseApi";

export type AppliedCoupon = {
  couponCode: string;
  couponId?: string;
  couponName?: string;
  offerType?: "fixed" | "percent" | string;
  offerValue?: number;
  couponDiscount: number;
  finalPrice: number;
  payableAmount: number;
};

type ApplyCouponProductLine = {
  product_id: string;
  selectedVariant: string;
  qty: number;
  seo?: string;
  inventoryBindingKey?: string;
};

type ApplyCouponRequest = {
  couponCode: string;
  products?: ApplyCouponProductLine[];
  buyNow?: boolean;
};
type ApplyCouponResponse = {
  success: boolean;
  message?: string;
  result?: AppliedCoupon;
};

type RemoveCouponResponse = {
  success: boolean;
  message?: string;
};

export const couponApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    applyCoupon: builder.mutation<ApplyCouponResponse, ApplyCouponRequest>({
      query: (body) => ({
        url: "/coupons/apply",
        method: "POST",
        data: body,
      }),
      invalidatesTags: (result) => (result?.success ? ["Cart"] : []),
    }),
    removeCoupon: builder.mutation<RemoveCouponResponse, void>({
      query: () => ({
        url: "/coupons/remove",
        method: "POST",
        data: {},
      }),
      invalidatesTags: ["Cart"],
    }),
  }),
});

export const { useApplyCouponMutation, useRemoveCouponMutation } = couponApi;
