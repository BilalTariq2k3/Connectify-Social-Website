import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const alluserpostApi = createApi({
  reducerPath: "alluserpostApi",
  baseQuery: fetchBaseQuery({ baseUrl: "/" }),
  tagTypes: ["AllUserPost"],
  endpoints: (builder) => ({
    getAllUserPosts: builder.query({
      query: () => ({
        url: "api/allUserPosts",
        method: "GET",
      }),
      providesTags: ["AllUserPost"],
    }),
  }),
});

export const { useGetAllUserPostsQuery } = alluserpostApi;
