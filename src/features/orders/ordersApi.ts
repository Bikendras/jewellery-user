import { baseApi } from "@/services/baseApi";
import type { BackendOrder } from "@/features/orders/orderMapper";
import { statusKeyFromOrder } from "@/features/orders/orderMapper";

export const MY_ORDERS_PAGE_SIZE = 20;

export type MyOrdersQueryArg = {
  page: number;
  limit: number;
  statusFilter?: string;
  search?: string;
};

export function defaultMyOrdersQuery(): MyOrdersQueryArg {
  return {
    page: 1,
    limit: MY_ORDERS_PAGE_SIZE,
    statusFilter: "all",
    search: "",
  };
}

export type MyOrdersStatsPayload = {
  total: number;
  shipped: number;
  delivered: number;
  processing: number;
  failed: number;
  cancelled: number;
  refunded: number;
};

export type GetMyOrdersResponse = {
  orders: BackendOrder[];
  total: number;
  page: number;
  limit: number;
  stats: MyOrdersStatsPayload;
  lifetimeValue: number;
};

function emptyStats(): MyOrdersStatsPayload {
  return {
    total: 0,
    shipped: 0,
    delivered: 0,
    processing: 0,
    failed: 0,
    cancelled: 0,
    refunded: 0,
  };
}

function normalizeStats(raw: unknown): MyOrdersStatsPayload {
  if (!raw || typeof raw !== "object") return emptyStats();
  const s = raw as Record<string, unknown>;
  return {
    total: Number(s.total ?? 0),
    shipped: Number(s.shipped ?? 0),
    delivered: Number(s.delivered ?? 0),
    processing: Number(s.processing ?? 0),
    failed: Number(s.failed ?? 0),
    cancelled: Number(s.cancelled ?? 0),
    refunded: Number(s.refunded ?? 0),
  };
}

function aggregateFromOrdersList(orders: BackendOrder[]): {
  stats: MyOrdersStatsPayload;
  lifetimeValue: number;
} {
  const stats = emptyStats();
  stats.total = orders.length;
  let lifetimeValue = 0;
  for (const o of orders) {
    stats[statusKeyFromOrder(o)] += 1;
    lifetimeValue += Number(o.payableAmount ?? o.finalPrice ?? o.price ?? 0);
  }
  return { stats, lifetimeValue };
}

export type MyReturnLineItem = {
  _id?: string;
  qty?: number;
  total?: number;
  price?: number;
  inventoryBindingKey?: string;
  finishLabel?: string;
  lineImage?: string;
  product?: { productName?: string; seo?: string };
};

export type MyReturnRecord = {
  _id: string;
  returnNumber?: string;
  reason?: string;
  description?: string;
  total_price?: number;
  createdAt?: string;
  updatedAt?: string;
  isRefunded?: boolean;
  isCancelled?: boolean;
  waybill?: string;
  returnStatus?: { _id?: string; type?: string; title?: string };
  order?: { _id?: string; orderNumber?: string };
  lineItems?: MyReturnLineItem[];
};

export type GetMyReturnsResponse = {
  returns: MyReturnRecord[];
  stats: { total: number; pending: number; completed: number };
  total: number;
  page: number;
  limit: number;
};

export type MyReturnsQueryArg = {
  statusBucket?: "all" | "pending" | "approved" | "completed" | "cancelled";
  search?: string;
  page?: number;
  limit?: number;
};

export const MY_RETURNS_PAGE_SIZE = 20;

export function defaultMyReturnsQuery(): MyReturnsQueryArg {
  return { statusBucket: "all", search: "", page: 1, limit: MY_RETURNS_PAGE_SIZE };
}

export const ordersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyOrders: builder.query<GetMyOrdersResponse, MyOrdersQueryArg | void>({
      query: (arg) => {
        const resolved = arg ?? defaultMyOrdersQuery();
        return {
          url: "/orders/getMyOrders",
          method: "POST",
          data: {
            page: resolved.page,
            limit: resolved.limit,
            statusFilter: resolved.statusFilter ?? "all",
            search: resolved.search ?? "",
          },
        };
      },
      transformResponse: (response: unknown, _meta, arg): GetMyOrdersResponse => {
        const limit = arg?.limit ?? MY_ORDERS_PAGE_SIZE;
        if (response && typeof response === "object" && "orders" in response) {
          const r = response as Record<string, unknown>;
          return {
            orders: Array.isArray(r.orders) ? (r.orders as BackendOrder[]) : [],
            total: Number(r.total ?? 0),
            page: Number(r.page ?? 1),
            limit: Number(r.limit ?? limit),
            stats: normalizeStats(r.stats),
            lifetimeValue: Number(r.lifetimeValue ?? 0),
          };
        }
        if (Array.isArray(response)) {
          const orders = response as BackendOrder[];
          const { stats, lifetimeValue } = aggregateFromOrdersList(orders);
          return {
            orders,
            total: orders.length,
            page: 1,
            limit: orders.length || MY_ORDERS_PAGE_SIZE,
            stats,
            lifetimeValue,
          };
        }
        return {
          orders: [],
          total: 0,
          page: 1,
          limit,
          stats: emptyStats(),
          lifetimeValue: 0,
        };
      },
      providesTags: ["Orders"],
    }),
    getMyOrderDetail: builder.query<BackendOrder | null, string>({
      query: (orderNumber) => ({
        url: `/orders/myOrder/${encodeURIComponent(orderNumber)}`,
        method: "POST",
        data: {},
      }),
      transformResponse: (response: unknown) => {
        if (!response || typeof response !== "object") return null;
        return response as BackendOrder;
      },
      providesTags: (_result, _err, orderNumber) => [{ type: "Orders", id: orderNumber }],
    }),
    getMyReturns: builder.query<GetMyReturnsResponse, MyReturnsQueryArg | void>({
      query: (arg) => {
        const resolved = arg ?? defaultMyReturnsQuery();
        return {
          url: "/orders/myReturns",
          method: "POST",
          data: {
            statusBucket: resolved.statusBucket ?? "all",
            search: resolved.search ?? "",
            page: resolved.page ?? 1,
            limit: resolved.limit ?? MY_RETURNS_PAGE_SIZE,
          },
        };
      },
      transformResponse: (response: unknown, _meta, arg): GetMyReturnsResponse => {
        const limit = arg?.limit ?? MY_RETURNS_PAGE_SIZE;
        if (response && typeof response === "object" && "returns" in response) {
          const r = response as Record<string, unknown>;
          const statsRaw = r.stats && typeof r.stats === "object" ? (r.stats as Record<string, unknown>) : {};
          return {
            returns: Array.isArray(r.returns) ? (r.returns as MyReturnRecord[]) : [],
            stats: {
              total: Number(statsRaw.total ?? 0),
              pending: Number(statsRaw.pending ?? 0),
              completed: Number(statsRaw.completed ?? 0),
            },
            total: Number(r.total ?? 0),
            page: Number(r.page ?? 1),
            limit: Number(r.limit ?? limit),
          };
        }
        return {
          returns: [],
          stats: { total: 0, pending: 0, completed: 0 },
          total: 0,
          page: 1,
          limit,
        };
      },
      providesTags: ["Returns"],
    }),
    createReturnRequest: builder.mutation<
      unknown,
      { orderId: string; products: string[]; reason: string; description?: string; images?: string[] }
    >({
      query: ({ orderId, ...body }) => ({
        url: `/orders/returnRequest/${encodeURIComponent(orderId)}`,
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Returns", "Orders"],
    }),
    cancelUserReturn: builder.mutation<unknown, string>({
      query: (returnId) => ({
        url: `/orders/cancelReturnUser/${encodeURIComponent(returnId)}`,
        method: "POST",
        data: {},
      }),
      invalidatesTags: ["Returns", "Orders"],
    }),
    cancelMyOrder: builder.mutation<
      unknown,
      { orderId: string; cancelReason: string; cancelDescription?: string }
    >({
      query: ({ orderId, cancelReason, cancelDescription }) => ({
        url: `/orders/cancelOrderUser/${encodeURIComponent(orderId)}`,
        method: "POST",
        data: {
          cancelReason,
          cancelDescription: cancelDescription ?? "",
        },
      }),
      invalidatesTags: ["Orders"],
    }),
  }),
});

export const {
  useGetMyOrdersQuery,
  useGetMyOrderDetailQuery,
  useLazyGetMyOrdersQuery,
  useGetMyReturnsQuery,
  useCreateReturnRequestMutation,
  useCancelUserReturnMutation,
  useCancelMyOrderMutation,
} = ordersApi;
