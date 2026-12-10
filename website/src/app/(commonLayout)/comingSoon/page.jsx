
import ComingSoonPlayer from "@/components/video-play/ComingSoorPlayer";

export const metadata = {
  title: "Coming Soon",
  description:
    "Preview upcoming Yoga With Jen classes and stay ready for what’s next on the mat.",
};

const page = () => {


  return (
    <div>
      {/* {
        isLoading ? <Spinner /> : <VideoPlayer data={data?.data} />

      } */}
      <ComingSoonPlayer/>
    </div>
  );
};

export default page;