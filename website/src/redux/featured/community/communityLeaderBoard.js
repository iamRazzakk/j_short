import { api } from "@/redux/baseUrl/baseUrl";

const communityLeaderBoardApi = api.injectEndpoints({
  endpoints: (builder) => ({
    communityLeaderBoard: builder.query({
      query: () => {
        return {
          method: "GET",
          url: `/community/leaderboard`,
        };
      },
      providesTags: ["Leaderboard"],
    }),

    leaderboardGlobalStatus: builder.query({
      query: () => {
        return {
          url: `/preference/get-is-leaderboard-shown`,
          method: "GET",
        };
      },
      providesTags: ["Leaderboard"],
    }),
  }),
});

export const {
  useCommunityLeaderBoardQuery,
  useLeaderboardGlobalStatusQuery,
} = communityLeaderBoardApi;

