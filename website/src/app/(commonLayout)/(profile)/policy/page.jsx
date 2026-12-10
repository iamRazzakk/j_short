import PrivacyPolicy from "@/components/privacyPolicy/PrivacyPolicy";
import React from "react";

export const metadata = {
  title: "Privacy Policy",
  description:
    "Learn how Yoga With Jen collects, uses, and protects your personal information.",
};

const page = () => {
  return (
    <div>
      <PrivacyPolicy />
    </div>
  );
};

export default page;
