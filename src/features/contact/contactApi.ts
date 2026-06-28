import { baseApi } from "@/services/baseApi";

export type ContactRequestType = "General" | "Feedback" | "Support" | "Footer Newsletter";

export type ContactRequestBody = {
  name: string;
  email: string;
  countryCode: string;
  phone: string;
  type: ContactRequestType;
  comments: string;
};

type ContactRequestResponse = {
  success: boolean;
  message?: string;
};

export type ContactPageLocation = {
  placeName?: string;
  address?: string;
  latitude?: number | null;
  longitude?: number | null;
};

export type ContactPageContent = {
  channel?: string;
  eyebrow?: string;
  title?: string;
  contentHtml?: string;
  location?: ContactPageLocation;
  isActive?: boolean;
};

export const contactApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getContactPage: builder.query<ContactPageContent, void>({
      query: () => ({
        url: "/contactpagepublic/web",
        method: "GET",
      }),
    }),
    submitContactRequest: builder.mutation<ContactRequestResponse, ContactRequestBody>({
      query: (body) => ({
        url: "/customers/contactRequest",
        method: "POST",
        data: body,
        silent: true,
      }),
    }),
  }),
});

export const { useGetContactPageQuery, useSubmitContactRequestMutation } = contactApi;
