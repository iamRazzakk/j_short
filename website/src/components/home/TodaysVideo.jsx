"use client"
import { useTodayLetestVideoQuery } from "@/redux/featured/CommingSoon/commingSoonApi";
import { VideoCard } from "./VideoCard";
import { getVideoAndThumbnail } from "@/components/share/imageUrl";

export const TodaysVideo = () => {
   const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { data } = useTodayLetestVideoQuery(timezone);

 if (!data?.data) return null;

   const image = data?.data?.thumbnailUrl
    ? getVideoAndThumbnail(data?.data?.thumbnailUrl)
    : null;

  const title = data?.data?.title;

  return (
    <div className="mb-4 px-4 md:px-8 lg:px-12 ">
      <h2 className="text-xl lg:text-2xl font-bold mb-2">Today's Video</h2>
      <VideoCard
        title={title}
        imageUrl={image}
        overlayText="Cooling Yoga Flow"
        route={"/today-video"}
      />
    </div>
  );
};


