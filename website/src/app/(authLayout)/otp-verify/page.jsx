import OTPVerify from "@/components/auth/OTPVerify";
import React, { Suspense } from "react";

export const metadata = {
  title: "Verify OTP",
  description: "Verify your Yoga With Jen account with a one-time code.",
  robots: {
    index: false,
    follow: false,
  },
};

const OTPVerifyPage = () => {
  return (
    <div>
      <Suspense fallback={<div className="flex justify-center items-center h-screen">Loading...</div>}>
        <OTPVerify />
      </Suspense>
    </div>
  );
};

export default OTPVerifyPage;
