import axios from "axios";
import { baseApi } from "@/services/baseApi";
import { env } from "@/config/env";

export type CustomerDetails = {
  _id?: string;
  name?: string;
  email?: string;
  emailVerified?: boolean;
  origPhoneInput?: string;
  phoneVerified?: boolean;
  profilePic?: string;
};

export type AddressItem = {
  _id: string;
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
  state?: { _id: string; name?: string } | string;
};

export type AddressPayload = {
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
  state?: string;
};

export type MasterState = {
  _id: string;
  name?: string;
  code?: string;
};

export type MasterCountry = {
  _id: string;
  name?: string;
  code2?: string;
  code3?: string;
  states?: { code?: string; name?: string }[];
};

function authHeader(): Record<string, string> | undefined {
  if (typeof document === "undefined") return undefined;
  const token = document.cookie
    .split("; ")
    .find((row) => row.startsWith("access_token_user=") || row.startsWith("auth_token="))
    ?.split("=")[1];
  if (!token) return undefined;
  try {
    return { authorization: decodeURIComponent(token) };
  } catch {
    return { authorization: token };
  }
}

/**
 * Normalize upload response for `updateProfilePic`.
 * Cloudinary returns a full `https://` URL (store as-is). Legacy uploads used a local path.
 */
export function normalizeProfileUploadPath(uploadPath: string): string {
  const normalized = uploadPath.replace(/\\/g, "/").trim();
  if (/^https?:\/\//i.test(normalized)) return normalized;
  const imagesIdx = normalized.indexOf("/images/");
  if (imagesIdx >= 0) return normalized.slice(imagesIdx + 1);
  const pub = normalized.indexOf("public/");
  if (pub >= 0) return normalized.slice(pub + "public/".length);
  return normalized.replace(/^\.\//, "");
}

export const profileApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyDetails: builder.query<CustomerDetails, void>({
      query: () => ({ url: "/customers/getMyDetails", method: "GET" }),
      transformResponse: (response: { success?: boolean; result?: CustomerDetails }) => response.result ?? {},
      providesTags: ["Profile"],
    }),
    updateCustomerName: builder.mutation<{ success?: boolean; message?: string }, { name: string }>({
      query: (body) => ({
        url: "/customers/updateCustomerName",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Profile"],
    }),
    updateProfilePic: builder.mutation<{ success?: boolean; message?: string }, { image: string }>({
      query: (body) => ({
        url: "/customers/updateProfilePic",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Profile"],
    }),
    sendVerificationEmail: builder.mutation<
      { success?: boolean; message?: string },
      { email: string }
    >({
      query: (body) => ({
        url: "/customers/sendVerificationEmail",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Profile"],
    }),
    changeMyPassword: builder.mutation<
      { messagge?: string; variant?: string },
      { currentPassword: string; newPassword: string }
    >({
      query: (body) => ({
        url: "/customers/changeMyPassword",
        method: "POST",
        data: body,
        // silent: true,
      }),
    }),
    getAddresses: builder.query<AddressItem[], void>({
      query: () => ({ url: "/customers/address", method: "GET" }),
      transformResponse: (response: {
        messagge?: string;
        variant?: string;
        result?: AddressItem[];
      }) => response.result ?? [],
      providesTags: ["Profile"],
    }),
    getStatesMaster: builder.query<MasterState[], void>({
      query: () => ({ url: "/masters/getStates", method: "GET" }),
      transformResponse: (response: { success?: boolean; result?: MasterState[] }) => response.result ?? [],
      providesTags: ["Profile"],
    }),
    getCountriesMaster: builder.query<MasterCountry[], void>({
      query: () => ({ url: "/country", method: "GET" }),
      transformResponse: (response: MasterCountry[] | { result?: MasterCountry[] }) =>
        Array.isArray(response) ? response : response.result ?? [],
      providesTags: ["Profile"],
    }),
    manageAddress: builder.mutation<{ messagge?: string; variant?: string }, AddressPayload>({
      query: (body) => ({
        url: "/customers/address/manage",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Profile"],
    }),
    manageAddressUpdate: builder.mutation<
      { messagge?: string; variant?: string },
      { id: string; data: AddressPayload }
    >({
      query: ({ id, data }) => ({
        url: `/customers/address/manage/${id}`,
        method: "POST",
        data,
      }),
      invalidatesTags: ["Profile"],
    }),
    uploadProfileImage: builder.mutation<{ path: string }, File>({
      queryFn: async (file) => {
        try {
          const formData = new FormData();
          formData.append("image", file);
          const res = await axios.post<{ msg?: string; path?: string }>(
            `${env.apiUrl}/upload/uploadProfileImage`,
            formData,
            { withCredentials: true, headers: authHeader() },
          );
          const path = res.data?.path;
          if (!path) {
            return { error: { status: 400, data: "Upload failed" } };
          }
          return { data: { path } };
        } catch (e) {
          const err = e as { response?: { data?: string }; message?: string };
          return {
            error: {
              status: 500,
              data: err.response?.data ?? err.message ?? "Upload failed",
            },
          };
        }
      },
    }),
  }),
});

export const {
  useGetMyDetailsQuery,
  useUpdateCustomerNameMutation,
  useUpdateProfilePicMutation,
  useSendVerificationEmailMutation,
  useChangeMyPasswordMutation,
  useGetAddressesQuery,
  useGetStatesMasterQuery,
  useGetCountriesMasterQuery,
  useManageAddressMutation,
  useManageAddressUpdateMutation,
  useUploadProfileImageMutation,
} = profileApi;
