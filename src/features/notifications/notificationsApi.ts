import { baseApi } from "@/services/baseApi";

export const MY_NOTIFICATIONS_PAGE_SIZE = 20;

export type CustomerNotification = {
  _id: string;
  title: string;
  body: string;
  type?: string;
  isRead?: boolean;
  readAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  channel?: string;
  data?: Record<string, unknown>;
};

export type GetMyNotificationsResponse = {
  notifications: CustomerNotification[];
  total: number;
  page: number;
  limit: number;
};

export type MyNotificationsQueryArg = {
  page: number;
  limit?: number;
};

function normalizeListResponse(response: unknown): GetMyNotificationsResponse {
  if (Array.isArray(response)) {
    const list = response as CustomerNotification[];
    return {
      notifications: list,
      total: list.length,
      page: 1,
      limit: list.length || MY_NOTIFICATIONS_PAGE_SIZE,
    };
  }
  if (!response || typeof response !== "object") {
    return {
      notifications: [],
      total: 0,
      page: 1,
      limit: MY_NOTIFICATIONS_PAGE_SIZE,
    };
  }
  const r = response as Record<string, unknown>;
  const notifications = Array.isArray(r.notifications) ? (r.notifications as CustomerNotification[]) : [];
  return {
    notifications,
    total: Math.max(0, Number(r.total ?? 0)),
    page: Math.max(1, Number(r.page ?? 1)),
    limit: Math.max(1, Number(r.limit ?? MY_NOTIFICATIONS_PAGE_SIZE)),
  };
}

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyNotifications: builder.query<GetMyNotificationsResponse, MyNotificationsQueryArg>({
      query: (arg) => ({
        url: "/notifications/me",
        method: "GET",
        params: {
          page: arg.page,
          limit: arg.limit ?? MY_NOTIFICATIONS_PAGE_SIZE,
        },
      }),
      transformResponse: (response: unknown): GetMyNotificationsResponse => normalizeListResponse(response),
      providesTags: [{ type: "Notifications", id: "LIST" }],
    }),
    markNotificationRead: builder.mutation<{ messagge?: string; variant?: string }, string>({
      query: (id) => ({
        url: `/notifications/read/${encodeURIComponent(id)}`,
        method: "POST",
      }),
      invalidatesTags: [{ type: "Notifications", id: "LIST" }],
    }),
  }),
});

export const { useGetMyNotificationsQuery, useMarkNotificationReadMutation } = notificationsApi;
