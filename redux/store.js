import { configureStore } from "@reduxjs/toolkit";
import { userApi } from "./features/userApi";
import { postApi } from "./features/postApi";
import { authApi } from "./features/authApi";
import { alluserpostApi } from "./features/alluserpostApi";
import { reactionApi } from "./features/reactionApi";
import { commentApi } from "./features/commentApi";

export const store = configureStore({
  reducer: {
    [userApi.reducerPath]: userApi.reducer,
    [postApi.reducerPath]: postApi.reducer,
    [authApi.reducerPath]: authApi.reducer,
    [alluserpostApi.reducerPath]: alluserpostApi.reducer,
    [reactionApi.reducerPath]: reactionApi.reducer,
    [commentApi.reducerPath]: commentApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      userApi.middleware,
      postApi.middleware,
      authApi.middleware,
      alluserpostApi.middleware,
      reactionApi.middleware,
      commentApi.middleware,
    ),
});
