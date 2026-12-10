import { siteUrl } from "@/lib/siteConfig";

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/login",
        "/register",
        "/otp-verify",
        "/forgot-password",
        "/reset-password",
        "/profile-dashboard",
        "/edit-profile",
        "/change-password",
        "/my-feed",
        "/my-post",
        "/my-download",
        "/transaction",
        "/subscription-package",
        "/payment-success",
        "/favorite",
        "/leaderboard",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
