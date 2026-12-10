import UserCreate from "@/components/userCreate/UserCreate";
import React from "react";

export const metadata = {
  title: "Register",
  description: "Create your Yoga With Jen account and start practicing.",
  robots: {
    index: false,
    follow: false,
  },
};

const page = () => {
  return (
    <div>
      <UserCreate />
    </div>
  );
};

export default page;
