"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import Link from "next/link";
import Image from "next/image";
import { useLoginMutation } from "@/redux/featured/auth/authApi";
import { useDispatch } from "react-redux";
import { loginSuccess } from "@/redux/featured/auth/authSlice"; 
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useGetMyAccessQuery, useLazyGetMyAccessQuery } from "@/redux/featured/Package/packageApi";
import ButtonSpinner from "@/app/(commonLayout)/ButtonSpinner";
import { requestForToken } from "@/lib/firebase";
import { getMetaAttribution } from "@/lib/metaAttribution"; 

export default function LoginUser() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [login, { isLoading }] = useLoginMutation();
  const [triggerGetMyAccess, { isLoading: isCheckingAccess }] = useLazyGetMyAccessQuery();
  const dispatch = useDispatch();
  const router = useRouter();

  const handleTogglePassword = () => setShowPassword((prev) => !prev);

  // Function to get user's timezone
  const getUserTimezone = () => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch (error) {
      console.warn("Could not detect timezone, using UTC as fallback");
      return "UTC";
    }
  }


  // Helper to get or create a persistent device ID
  const getDeviceId = () => {
    let deviceId = localStorage.getItem("deviceId");
    if (!deviceId) {
      deviceId = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : "web-" + Date.now() + "-" + Math.random().toString(36).substr(2, 9);
      localStorage.setItem("deviceId", deviceId);
    }
    return deviceId;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      // Get user's timezone
      const timezone = getUserTimezone();

      // Get FCM Token and persist for logout cleanup
      let fcmToken = "";
      const deviceId = getDeviceId();
      try {
        fcmToken = await requestForToken();
      } catch (err) {
        console.error("Error fetching FCM token:", err);
      }

      if (fcmToken) {
        localStorage.setItem("fcmToken", fcmToken);
      }

      const attribution = getMetaAttribution();

      const res = await login({
        email,
        password,
        timezone,
        fcmToken: fcmToken || "",
        deviceId,
        deviceType: "web",
        fbc: attribution.fbc,
        fbp: attribution.fbp,
        fbclid: attribution.fbclid,
      }).unwrap();

      const token = res?.data?.accessToken || res?.data?.token || res?.accessToken || res?.token;
      const user = res?.data?.user || res?.user || null;

      if (!token) {
        toast.error("Login response did not contain a valid token.");
        return;
      }

      localStorage.setItem("token", token);
      if (user) {
        localStorage.setItem("user", JSON.stringify(user));
      }
      // Keep fcmToken + deviceId so logout can remove device token from backend
      if (fcmToken) {
        localStorage.setItem("fcmToken", fcmToken);
      }
      localStorage.setItem("deviceId", deviceId);
      dispatch(loginSuccess({ accessToken: token, user }));

      toast.success("Login successful! Welcome back.");

      // Check user access before determining target redirect path
      let targetPath = "/";
      const redirectPath = localStorage.getItem("redirectPath");
      if (redirectPath) {
        localStorage.removeItem("redirectPath");
        targetPath = redirectPath;
      } else {
        try {
          const accessRes = await triggerGetMyAccess().unwrap();
          const hasAccess = accessRes?.data?.hasAccess;
          const isSubscribed = accessRes?.data?.isSubscribed;
          const noAccess = hasAccess === false || (hasAccess == null && isSubscribed === false);
          if (noAccess) {
            targetPath = "/subscription";
          }
        } catch (accessErr) {
          console.error("Access check error during login:", accessErr);
        }
      }

      router.replace(targetPath);
      setTimeout(() => router.refresh(), 100);
    } catch (error) {
      console.error("Login failed:", error);

      toast.error(error?.data?.message || "Login failed. Please try again.");
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-end p-4 md:p-8 lg:pr-16 xl:pr-24">
      <div className="bg-[#FCFCFC3B] backdrop-blur-md rounded-lg p-6 md:p-8 w-full max-w-md">
          <div className="flex justify-center mb-4">
            <Image
              src="/assests/logo.png"
              height={120}
              width={160}
              sizes="(max-width: 768px) 120px, 160px"
              alt="Logo"
              className="mx-auto"
              style={{ height: "auto" }}
              quality={90}
              priority
            />
          </div>

          <h2 className="font-bold text-center mb-6 text-white text-xl md:text-2xl">
            Welcome back! Enter your information
          </h2>

          <form onSubmit={handleSubmit}>
            {/* User Name or Email */}
            <div className="mb-4">
              <label htmlFor="email" className="block text-sm mb-2 text-white">
                User name or email
              </label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full py-5 md:py-6 text-black bg-white "
                required
              />
            </div>

            {/* Password */}
            <div className="mb-6">
              <label
                htmlFor="password"
                className="block text-sm mb-2 text-white"
              >
                Password
              </label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full py-5 md:py-6 text-black bg-white"
                  required
                />
                <button
                  type="button"
                  onClick={handleTogglePassword}
                  className="absolute top-1/2 right-4 transform -translate-y-1/2 text-black"
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>

            {/* Sign In Button */}
            <Button
              type="submit"
              className="w-full h-10 md:h-12 bg-button text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isLoading || isCheckingAccess}
            >
              {isLoading || isCheckingAccess ? <div><ButtonSpinner /></div> : "Sign In"}
            </Button>

            {/* Links */}
            <div className="flex justify-between text-sm text-center mt-6 md:mt-8 gap-4 md:gap-0">
              <Link href="/register" className="text-white hover:text-red-400">
                Create account
              </Link>
              <Link
                href="/forgot-password"
                className="text-white hover:text-red-400"
              >
                Forgot password?
              </Link>
            </div>
          </form>
        </div>
    </div>
  );
}