import DailyInspiration from '@/components/video-play/DailyInisprationPlayer'
import React from 'react'

export const metadata = {
  title: "Daily Inspiration",
  description:
    "Start your day with mindful yoga inspiration and short practices from Yoga With Jen.",
};

const page = () => {
  return (
    <div>
      <DailyInspiration />
    </div>
  )
}

export default page