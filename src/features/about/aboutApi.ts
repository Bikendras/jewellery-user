import { baseApi } from "@/services/baseApi";

export type AboutFeature = {
  title?: string;
  description?: string;
};

export type AboutTimelineItem = {
  year: string;
  title?: string;
  description?: string;
  image?: string;
  order?: number;
};

export type AboutPageContent = {
  hero?: {
    backgroundImage?: string;
    eyebrow?: string;
    titleBefore?: string;
    titleHighlight?: string;
    description?: string;
  };
  timeline?: AboutTimelineItem[];
  vision?: {
    label?: string;
    heading?: string;
    linkText?: string;
    linkUrl?: string;
    centerImage?: string;
    rightTitle?: string;
    rightDescription?: string;
    featuresHeading?: string;
    features?: AboutFeature[];
  };
  marquee?: { items?: string[] };
  coreValues?: {
    mainImage?: string;
    floatingImage?: string;
    badgeText?: string;
    title?: string;
    descriptionHtml?: string;
    linkText?: string;
    linkUrl?: string;
  };
  cta?: {
    imageTopLeft?: string;
    imageTopRight?: string;
    imageBottomRight?: string;
    imageBottomLeft?: string;
    eyebrow?: string;
    title?: string;
    description?: string;
    buttonText?: string;
    buttonUrl?: string;
  };
};

export const aboutApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAboutPage: builder.query<AboutPageContent, void>({
      query: () => ({
        url: "/aboutpagepublic/web",
        method: "GET",
      }),
    }),
  }),
});

export const { useGetAboutPageQuery } = aboutApi;
