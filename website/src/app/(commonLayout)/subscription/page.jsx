import SubscriptionBeforeLogin from '@/components/subscriptionBeforLogin/SubscriptionBeforeLogin'
import React from 'react'

export const metadata = {
  title: "Subscription",
  description:
    "Choose a Yoga With Jen membership plan and get unlimited access to classes, challenges, and community.",
};

const Subscription = () => {
  return (
    <div>
      <SubscriptionBeforeLogin />
    </div>
  )
}

export default Subscription