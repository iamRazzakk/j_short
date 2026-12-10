import FavoriteComponents from "@/components/favorite/FavoriteComponent";
import React from "react";

export const metadata = {
  title: "Favorites",
  description: "Favorite the world of yoga and share your favorite videos with your friends.",
  robots: {
    index: false,
    follow: false,
  },
  keywords: [
    "yoga favorite",
    "online yoga classes",
    "yoga with jen",
    "wellness",
    "daily inspiration",
    "coming soon",
    "challenge",
    "inspiration",
    "yoga challenge",
    "yoga inspiration",
    "yoga challenge",
    "wellness and mindfulness",
    "daily yoga routine",
    "healthy lifestyle",
    "guided yoga sessions",
    "online yoga classes",
    "yoga for beginners",
    "home yoga practice",
    "wellness and mindfulness",
    "daily yoga routine",
    "healthy lifestyle",
    "guided yoga sessions",
    "mindfulness",
    "healthy lifestyle",
    "beginner yoga",
    "yoga practice"
  ],
};
const page = () => {
  return (
    <div>
      <FavoriteComponents />
    </div>
  );
};

export default page;
