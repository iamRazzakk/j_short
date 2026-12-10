import LoginUser from "@/components/login/Login";
import React from "react";

export const metadata = {
  title: "Login",
  description: "Sign in to your Yoga With Jen account.",
  robots: {
    index: false,
    follow: false,
  },
};

const page = () => {
  return (
    <div>
      <LoginUser />
    </div>
  );
};

export default page;
