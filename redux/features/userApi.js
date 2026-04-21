import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const userApi = createApi({
  reducerPath: "userApi",
  baseQuery: fetchBaseQuery({ baseUrl: "/" }),
  endpoints: (builder) => ({
    checkUserAvailability: builder.query({
      query: ({ username, email }) => {
        const params = new URLSearchParams();

        if (username) {
          params.set("username", username);
        }

        if (email) {
          params.set("email", email);
        }

        const queryString = params.toString();

        return {
          url: queryString ? `api/user?${queryString}` : "api/user",
          method: "GET",
        };
      },
    }),
    createUser: builder.mutation({
      query: (payload) => ({
        url: "api/user",
        method: "POST",
        body: payload,
      }),
    }),
    getProfile: builder.query({
      query: () => ({
        url: "api/profile",
        method: "GET",
      }),
    }),
    updateProfile: builder.mutation({
      query: (payload) => ({
        url: "api/profile",
        method: "PUT",
        body: payload,
      }),
    }),
    uploadProfileImage: builder.mutation({
      query: (formData) => ({
        url: "api/upload",
        method: "POST",
        body: formData,
      }),
    }),
  }),
});

export const {
  useCreateUserMutation,
  useLazyCheckUserAvailabilityQuery,
  useGetProfileQuery,
  useUpdateProfileMutation,
  useUploadProfileImageMutation,
} = userApi;
