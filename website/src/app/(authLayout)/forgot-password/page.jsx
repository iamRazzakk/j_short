import ForgotPassword from "@/components/auth/ForgottenPassword";
import React from "react";

export const metadata = {
  title: "Forgot Password",
  description: "Reset your Yoga With Jen account password.",
  robots: {
    index: false,
    follow: false,
  },
};

const page = () => {
  return (
    <div>
      <ForgotPassword />
    </div>
  );
};

export default page;
