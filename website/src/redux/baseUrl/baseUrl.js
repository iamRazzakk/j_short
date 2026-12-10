import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { baseUrlApi } from "./baseUrlApi";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: baseUrlApi,
  prepareHeaders: (headers) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token");
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
    }
    return headers;
  },
});

// Wrapper to handle global auth-related errors (e.g. "User not found", 401, 403)
const baseQueryWithAuthHandling = async (args, apiCtx, extraOptions) => {
  const result = await rawBaseQuery(args, apiCtx, extraOptions);

  if (result?.error) {
    const status = result.error.status;
    const errMessage =
      result.error?.data?.message ||
      result.error?.data?.error?.[0]?.message ||
      "";

    const isUserNotFound =
      typeof errMessage === "string" &&
      /user is not found|user not found/i.test(errMessage);

    // If unauthorized / forbidden, or backend explicitly says user not found,
    // clear auth state and send the user to the login page.
    if (status === 401 || (status === 404 && isUserNotFound)) {
      if (typeof window !== "undefined") {
        try {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          
          // Preserve current path so we can redirect back after login
          const currentPath = window.location.pathname + window.location.search;
          if (currentPath && !currentPath.startsWith("/login")) {
            localStorage.setItem("redirectPath", currentPath);
          }
        } catch (_) {
          // ignore storage errors
        }

        if (!window.location.pathname.startsWith("/login")) {
          window.location.replace("/login");
        }
      }
    }
  }

  return result;
};

export const api = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithAuthHandling,
  tagTypes: [
    "User",
    "Posts",
    "Comments",
    "Likes",
    "Community",
    "Package",
    "Subscription",
    "Access",
    "Favorite",
    "Notification",
    "Comment",
    "ChallengeVideo",
    "Videos",
    "Leaderboard",
    "GreetingMessage",
    "VideoComments",
  ],

  endpoints: () => ({}),
});
