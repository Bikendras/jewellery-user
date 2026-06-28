import { baseApi } from "@/services/baseApi";

type PlaceOrderResponse = {
  success?: boolean;
  message?: string;
  result?: any;
};

type BasketAddressPayload = {
  firstName?: string;
  lastName?: string;
  country?: string;
  phoneNumber?: string;
  pinCode?: string;
  city?: string;
  address?: string;
  state?: string;
  email?: string;
};

export const paymentApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    buyNow: builder.mutation<
      PlaceOrderResponse,
      {
        selectedVariant?: string;
        qty?: number;
        inventoryBindingKey?: string;
        products?: Array<{
          product_id?: string;
          selectedVariant: string;
          qty: number;
          seo?: string;
          inventoryBindingKey?: string;
        }>;
        paymentType: "gateway" | "cash";
        shipping_address?: BasketAddressPayload;
        billing_address?: BasketAddressPayload;
        shipToDiffAddress?: boolean;
        couponCode?: string | null;
        giftWrap?: boolean;
        giftWrapType?: string | null;
        note?: string;
      }
    >({
      query: (body) => ({
        url: "/payment/buyNow",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Orders", "Cart"],
    }),
    placeOrder: builder.mutation<
      PlaceOrderResponse,
      {
        paymentType: "gateway" | "cash";
        selectedVariant?: string;
        inventoryBindingKey?: string;
        checkoutLines?: Array<{
          product_id?: string;
          selectedVariant: string;
          qty: number;
          seo?: string;
          inventoryBindingKey?: string;
        }>;
      }
    >({
      query: (body) => ({
        url: "/payment/placeOrder",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Orders", "Cart"],
    }),
    updatePaymentResponse: builder.mutation<
      { success?: boolean; message?: string; result?: any },
      { orderId: string; type: "success" | "failed"; result: any }
    >({
      query: (body) => ({
        url: "/payment/updatePaymentResponse",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Orders", "Cart"],
    }),
    razorpayRetryPayment: builder.mutation<
      { success?: boolean; message?: string; result?: any },
      { orderId: string }
    >({
      query: (body) => ({
        url: "/payment/razorpay/retry",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Orders"],
    }),
  }),
});

export const {
  useBuyNowMutation,
  usePlaceOrderMutation,
  useUpdatePaymentResponseMutation,
  useRazorpayRetryPaymentMutation,
} = paymentApi;

