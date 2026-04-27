import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const postApi = createApi({
  reducerPath: "postApi",
  baseQuery: fetchBaseQuery({ baseUrl: "/" }),
  tagTypes: ["Post","User"],
  endpoints: (builder) => ({
    createPost: builder.mutation({
      query: (payload) => ({
        url: "api/mypost",
        method: "POST",
        body: payload,
      }),
      invalidatesTags: ["Post"],
    }),

    getMyPosts:builder.query({
        query: () => ({
        url: "api/mypost",
        method: "GET",
      }),
      providesTags: ["Post","User"],
    })
  }),
});

export const {
  useCreatePostMutation,useGetMyPostsQuery
} = postApi;
