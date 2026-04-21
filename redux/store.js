import { configureStore } from "@reduxjs/toolkit";
import { userApi } from "./features/userApi";
import { postApi } from "./features/postApi";
import { authApi } from "./features/authApi";

export const store = configureStore({
  reducer: {
    [userApi.reducerPath]: userApi.reducer,
    [postApi.reducerPath]: postApi.reducer,
    [authApi.reducerPath]: authApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      userApi.middleware,
      postApi.middleware,
      authApi.middleware,
    ),
});
