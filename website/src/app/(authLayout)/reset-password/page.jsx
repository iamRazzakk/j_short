import ResetPasswordCom from "@/components/auth/ResetPassword";
import { Suspense } from "react";

export const metadata = {
  title: "Reset Password",
  description: "Set a new password for your Yoga With Jen account.",
  robots: {
    index: false,
    follow: false,
  },
};

const page = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
    <ResetPasswordCom />
  </Suspense>
  );
};

export default page;
