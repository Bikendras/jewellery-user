import { baseApi } from "@/services/baseApi";

export type PublicSettings = {
  cashOnDelivery?: boolean;
};

export const settingsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPublicSettings: builder.query<PublicSettings, void>({
      query: () => ({
        url: "/settingspublic",
        method: "GET",
      }),
    }),
  }),
});

export const { useGetPublicSettingsQuery } = settingsApi;
