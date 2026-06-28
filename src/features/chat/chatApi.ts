import { baseApi } from "@/services/baseApi";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt?: string;
};

export const chatApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getChatHistory: builder.query<
      { messages: ChatMessage[] },
      { limit?: number; cacheBuster?: string } | void
    >({
      query: (args) => ({
        url: `/ai/chat/history${args?.limit ? `?limit=${args.limit}` : ""}`,
        method: "GET",
      }),
      providesTags: ["Auth"],
    }),
    sendChatMessage: builder.mutation<{ reply: string }, { message: string }>({
      query: (body) => ({
        url: "/ai/chat",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Auth"],
    }),
  }),
});

export const { useGetChatHistoryQuery, useSendChatMessageMutation } = chatApi;

