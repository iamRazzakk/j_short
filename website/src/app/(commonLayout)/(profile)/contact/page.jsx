import ContactForm from "@/components/contactUs/ContactUs";
import React from "react";

export const metadata = {
  title: "Contact",
  description:
    "Get in touch with Yoga With Jen for support, questions, or partnership inquiries.",
};

const page = () => {
  return (
    <div>
      <ContactForm />
    </div>
  );
};

export default page;
