import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const reactionApi = createApi({
  reducerPath: "reactionApi",
  baseQuery: fetchBaseQuery({ baseUrl: "/" }),
  endpoints: (builder) => ({
    saveReaction: builder.mutation({
      query: (payload) => ({
        url: "api/reaction",
        method: "POST",
        body: payload,
      }),
    }),
  }),
});

export const { useSaveReactionMutation } = reactionApi;
