import ShopContainer from '@/components/shop/ShopContainer'
import React from 'react'

export const metadata = {
  title: "Shop",
  description:
    "Explore Yoga With Jen shop essentials and products that support your wellness practice.",
};

const page = () => {
  return (
    <div>
      <ShopContainer />
    </div>
  )
}

export default page
