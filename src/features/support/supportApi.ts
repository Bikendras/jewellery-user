import { baseApi } from "@/services/baseApi";

export type FaqItem = {
  id: string;
  topicId: string;
  q: string;
  a: string;
};

export type Topic = {
  id: string;
  title: string;
  blurb: string;
};

type BackendFaq = {
  _id?: string;
  question?: string;
  answer?: string;
};

type BackendFaqCategory = {
  _id?: string;
  name?: string;
  faqs?: BackendFaq[];
};

type AllFaqsResponse = {
  result?: BackendFaqCategory[];
};

export const supportApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllFaqs: builder.query<{ topics: Topic[]; faqs: FaqItem[] }, void>({
      query: () => ({ url: "/cms/allFaqs", method: "GET" }),
      transformResponse: (response: AllFaqsResponse) => {
        const categories = Array.isArray(response?.result) ? response.result : [];
        const topics: Topic[] = categories.map((category, index) => {
          const faqCount = Array.isArray(category.faqs) ? category.faqs.length : 0;
          return {
            id: String(category._id ?? `topic-${index}`),
            title: String(category.name ?? "General").trim() || "General",
            blurb:
              faqCount > 0
                ? `${faqCount} question${faqCount > 1 ? "s" : ""} in this topic.`
                : "No questions available yet.",
          };
        });

        const faqs: FaqItem[] = categories
          .flatMap((category, categoryIndex) =>
            (Array.isArray(category.faqs) ? category.faqs : []).map((faq, faqIndex) => ({
              id: String(faq._id ?? `${category._id ?? categoryIndex}-${faqIndex}`),
              topicId: String(category._id ?? `topic-${categoryIndex}`),
              q: String(faq.question ?? "").trim(),
              a: String(faq.answer ?? "").trim(),
            })),
          )
          .filter((faq) => faq.q && faq.a);

        return { topics, faqs };
      },
    }),
  }),
});

export const { useGetAllFaqsQuery } = supportApi;
