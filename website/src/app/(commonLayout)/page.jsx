import HomePageContainer from "@/components/home/HomePageContainer";
import React from "react";
import { siteDescription, siteName } from "@/lib/siteConfig";

export const metadata = {
  title: {
    absolute: siteName,
  },
  description: siteDescription,
  keywords: [
    "yoga with jen",
    "yoga for beginners",
    "home yoga practice",
    "daily inspiration",
    "yoga challenge",
    "yoga inspiration",
    "wellness and mindfulness",
    "daily yoga routine",
    "healthy lifestyle",
    "guided yoga sessions",
    "online yoga classes",
  ],
};


const page = () => {
  return (
    <div>
      <HomePageContainer />
    </div>
  );
};

export default page;
