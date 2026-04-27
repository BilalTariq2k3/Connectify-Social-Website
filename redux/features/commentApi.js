import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const commentApi = createApi({
  reducerPath: "commentApi",
  baseQuery: fetchBaseQuery({ baseUrl: "/" }),
  endpoints: (builder) => ({
    addComment: builder.mutation({
      query: (payload) => ({
        url: "api/comment",
        method: "POST",
        body: payload,
      }),
    }),
    getComments: builder.query({
      query: ({ postId, limit, parentId }) => {
        const params = new URLSearchParams();
        params.set("postId", postId);
        if (limit) params.set("limit", String(limit));
        if (parentId !== undefined && parentId !== null && String(parentId).trim()) {
          params.set("parentId", String(parentId).trim());
        }
        return {
          url: `api/comment?${params.toString()}`,
          method: "GET",
        };
      },
    }),
    deleteComment: builder.mutation({
      query: ({ commentId }) => ({
        url: "api/comment",
        method: "DELETE",
        body: { commentId },
      }),
    }),
  }),
});

export const {
  useAddCommentMutation,
  useLazyGetCommentsQuery,
  useDeleteCommentMutation,
} = commentApi;
