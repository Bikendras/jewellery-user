import { baseApi } from "@/services/baseApi";
import type { Product } from "@/data/products";
import { mapWishlistVariantToProduct } from "@/features/products/productMapper";
import {
  extractBasketFromMutation,
  mergeCustomerBasketCache,
  type CustomerBasketRow,
} from "@/features/cart/cartBasketSync";
import type { RootState } from "@/store/store";

type BasketProductPayload = {
  product_id: string;
  selectedVariant: string;
  qty: number;
  seo?: string;
  inventoryBindingKey?: string;
};

export type BasketAddressPayload = {
  title?: string;
  firstName?: string;
  lastName?: string;
  country?: string;
  countryCode?: string;
  phoneNumber?: string;
  pinCode?: string;
  city?: string;
  address?: string;
  landmark?: string;
  nickName?: string;
  defaultAddress?: boolean;
  state?: any;
  email?: string;
};

type BasketRow = CustomerBasketRow & {
  shipping_address?: BasketAddressPayload;
  billing_address?: BasketAddressPayload;
};

function syncCustomerCartCache(
  dispatch: (action: unknown) => void,
  getState: () => unknown,
  response: unknown,
) {
  const incoming = extractBasketFromMutation(response);
  if (!incoming) return;
  const customerId = String((getState() as RootState).auth.user?.id ?? "").trim();
  if (!customerId) return;
  dispatch(
    cartApi.util.updateQueryData("getCustomerCart", customerId, (draft) =>
      mergeCustomerBasketCache(draft, incoming),
    ),
  );
}

export const cartApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCustomerCart: builder.query<BasketRow | null, string>({
      query: (customerId) => ({
        url: `/basket/customer/${encodeURIComponent(customerId)}`,
        method: "GET",
      }),
      transformResponse: (response: unknown) => (response && typeof response === "object" ? (response as BasketRow) : null),
      providesTags: ["Cart"],
    }),
    getCartProducts: builder.query<
      Product[],
      {
        variantIds: string[];
        lines?: Array<{
          selectedVariant: string;
          inventoryBindingKey?: string;
          product_id?: string;
        }>;
      }
    >({
      query: (body) => ({
        url: "/basket/allproducts",
        method: "POST",
        data: body,
      }),
      transformResponse: (response: unknown) =>
        Array.isArray(response) ? response.map((item) => mapWishlistVariantToProduct(item as never)) : [],
    }),
    previewCheckoutLines: builder.mutation<
      {
        success?: boolean;
        message?: string;
        stockError?: boolean;
        pricing?: {
          subtotalExclTax: number;
          taxTotal: number;
          totalInclTax: number;
        };
      },
      { products: BasketProductPayload[] }
    >({
      query: (body) => ({
        url: "/basket/previewLines",
        method: "POST",
        data: body,
        silent: true,
      }),
    }),
    addCustomerCart: builder.mutation<
      { success?: boolean; data?: unknown; message?: string; stockError?: boolean },
      { products: BasketProductPayload[] }
    >({
      query: (body) => ({
        url: "/basket/customer",
        method: "POST",
        data: body,
        silent: true,
      }),
      invalidatesTags: (result) => (extractBasketFromMutation(result) ? [] : ["Cart"]),
      async onQueryStarted(_arg, { dispatch, getState, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          syncCustomerCartCache(dispatch, getState, data);
        } catch {
          /* rollback handled by caller */
        }
      },
    }),
    updateCustomerCart: builder.mutation<
      { success?: boolean; data?: unknown; result?: unknown },
      {
        products?: BasketProductPayload[];
        shipping_address?: BasketAddressPayload;
        billing_address?: BasketAddressPayload;
        shipToDiffAddress?: boolean;
        couponCode?: string | null;
        paymentType?: string | null;
        giftWrap?: boolean;
        giftWrapType?: string | null;
        giftWrapName?: string;
        giftWrapCharge?: number;
        note?: string;
        silent?: boolean;
      }
    >({
      query: ({ silent, ...data }) => ({
        url: "/basket/customerUpdate",
        method: "POST",
        data,
        silent: Boolean(silent),
      }),
      invalidatesTags: (result) => (extractBasketFromMutation(result) ? [] : ["Cart"]),
      async onQueryStarted(_arg, { dispatch, getState, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          syncCustomerCartCache(dispatch, getState, data);
        } catch {
          /* rollback handled by caller */
        }
      },
    }),
  }),
});

export const {
  useGetCustomerCartQuery,
  useGetCartProductsQuery,
  usePreviewCheckoutLinesMutation,
  useAddCustomerCartMutation,
  useUpdateCustomerCartMutation,
} = cartApi;
