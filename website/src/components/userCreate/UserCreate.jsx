"use client";

import { useCallback, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Turnstile } from "@marsidev/react-turnstile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import Image from "next/image";
import { useRegisterMutation } from "@/redux/featured/auth/authApi";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useDispatch } from "react-redux";
import { registerSuccess } from "@/redux/featured/auth/authSlice";
import { getMetaAttribution } from "@/lib/metaAttribution";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export default function UserCreate() {
  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
  } = useForm();
  const [registerUser, { isLoading }] = useRegisterMutation();
  const dispatch = useDispatch();
  const router = useRouter();
  const turnstileRef = useRef(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaError, setCaptchaError] = useState("");
  const [registrationStatus, setRegistrationStatus] = useState("");

  const handleCaptchaSuccess = useCallback((token) => {
    setCaptchaToken(token);
    setCaptchaError("");
  }, []);

  const handleCaptchaExpire = useCallback(() => {
    setCaptchaToken("");
  }, []);

  const handleCaptchaError = useCallback(() => {
    // Do NOT call reset() here — it retriggers load and causes an infinite loop on 400 errors.
    setCaptchaToken("");
    setCaptchaError(
      "Security verification failed. Add this domain (e.g. localhost) in Cloudflare Turnstile settings."
    );
  }, []);

  const resetCaptchaAfterSubmit = useCallback(() => {
    setCaptchaToken("");
    setCaptchaError("");
    turnstileRef.current?.reset();
  }, []);

  const onSubmit = async (data) => {
    if (!captchaToken) {
      toast.error("Please complete the security verification.");
      return;
    }

    try {
      const attribution = getMetaAttribution();

      const res = await registerUser({
        name: data.name,
        email: data.email,
        password: data.password,
        captchaToken,
        fbc: attribution.fbc,
        fbp: attribution.fbp,
        fbclid: attribution.fbclid,
      }).unwrap();

      const { accessToken, refreshToken, user } = res?.data || {};

      if (accessToken) {
        localStorage.setItem("token", accessToken);
        if (refreshToken) {
          localStorage.setItem("refreshToken", refreshToken);
        }
        if (user) {
          localStorage.setItem("user", JSON.stringify(user));
        }
        dispatch(registerSuccess({ user, accessToken }));
      }

      if (typeof window !== "undefined" && window.fbq) {
        window.fbq(
          "track",
          "CompleteRegistration",
          {
            content_name: "User Registration",
            status: "success",
          },
          {
            eventID: `reg_${user?._id || user?.id}`,
          }
        );
      }

      toast.success("Account created successfully!");
      router.push("/subscription");
    } catch (error) {
      console.error("Registration failed:", error);
      const message =
        typeof error === "string"
          ? error
          : error?.data?.message || "Failed to create account. Please try again.";
      toast.error(message);
      setRegistrationStatus(message);
      resetCaptchaAfterSubmit();
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-end p-4 md:p-8 lg:pr-16 xl:pr-24">
      <div className="bg-[#FCFCFC3B]  backdrop-blur-md rounded-lg p-6 md:p-8 w-full max-w-md">
          <div className="flex justify-center mb-4">
            <Image
              src="/assests/logo.png"
              height={80}
              width={120}
              alt="Logo"
              className="mx-auto"
              style={{ height: "auto" }}
            />
          </div>
<p className="text-center text-white">
  Start Your Free 7-Day Trial for Full Access!<br /> <span className="font-semibold italic"> Cancel Anytime</span>
</p>
          <h2 className="text-3xl md:text-4xl font-semibold mb-2 text-center text-white">
            Create an account
          </h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Full Name */}
            <div>
              <label htmlFor="name" className="block text-sm mb-2 text-white">
                Name*
              </label>
              <Input
                id="name"
                placeholder="Enter your full name"
                {...register("name", { required: " Name is required" })}
                className="w-full py-5 md:py-6 text-black bg-white border border-primary rounded-lg"
              />
              {errors.name && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm mb-2 text-white">
                Email Address*
              </label>
              <Input
                id="email"
                placeholder="Enter your email address"
                type="email"
                {...register("email", {
                  required: "Email is required",
                  pattern: {
                    value: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,4}$/,
                    message: "Please enter a valid email address",
                  },
                })}
                className="w-full py-5 md:py-6 text-black bg-white border border-primary rounded-lg"
              />
              {errors.email && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm mb-2 text-white"
              >
                Password*
              </label>
              <div className="relative">
                <Input
                  id="password"
                  placeholder="Enter your password"
                  type={showPassword ? "text" : "password"}
                  {...register("password", {
                    required: "Password is required",
                    minLength: {
                      value: 8,
                      message: "Password must have at least 8 characters",
                    },
                  })}
                  className="w-full py-5 md:py-6 text-black bg-white border border-primary rounded-lg"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 flex items-center pr-3"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="w-5 h-5 text-gray-700"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
                      />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="w-5 h-5 text-gray-700"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm mb-2 text-white"
              >
                Confirm Password*
              </label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  placeholder="Confirm your password"
                  type={showConfirmPassword ? "text" : "password"}
                  {...register("confirmPassword", {
                    required: "Confirm Password is required",
                    validate: (value) => 
                      value === getValues("password") || "Passwords do not match"
                  })}
                  className="w-full py-5 md:py-6 text-black bg-white border border-primary rounded-lg"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 flex items-center pr-3"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="w-5 h-5 text-gray-700"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
                      />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="w-5 h-5 text-gray-700"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            {TURNSTILE_SITE_KEY ? (
              <div className="flex flex-col items-center gap-2">
                <Turnstile
                  ref={turnstileRef}
                  siteKey={TURNSTILE_SITE_KEY}
                  onSuccess={handleCaptchaSuccess}
                  onExpire={handleCaptchaExpire}
                  onError={handleCaptchaError}
                  retry="never"
                  options={{ refreshExpired: "manual" }}
                />
                {captchaError && (
                  <p className="text-xs text-red-300 text-center">{captchaError}</p>
                )}
              </div>
            ) : (
              <p className="text-xs text-red-300 text-center">
                Security verification is not configured. Please contact support.
              </p>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              className="bg-button text-white w-full h-10 md:h-12 rounded-md my-4 md:my-6"
              disabled={isLoading || !captchaToken || !TURNSTILE_SITE_KEY}
            >
              {isLoading ? "Creating Account..." : "Continue to Free Trial"}
            </Button>
          </form>

          {registrationStatus && (
            <p className="text-center mt-4 text-red-500">
              {registrationStatus}
            </p>
          )}

          <p className="text-sm md:text-base mt-4 text-center text-white">
            If you already have an account, please{" "}
            <Link
              className="text-white font-bold md:font-semibold  md:text-2xl ml-1 hover:text-red-400"
              href="/login"
            >
              Login
            </Link>
          </p>
        </div>
    </div>
  );
}
