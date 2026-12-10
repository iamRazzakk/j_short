import ReviewCom from '@/components/reviewCom/ReviewCom'
import React from 'react'

export const metadata = {
  title: "Reviews",
  description:
    "Read member reviews and stories from the Yoga With Jen community.",
};

const page = () => {
  return (
    <div>
      <ReviewCom />
    </div>
  )
}

export default page
