"use client";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input"; // Assuming you're using ShadCN's Input component
import { Button } from "@/components/ui/button"; // Assuming you're using ShadCN's Button component
import { useRouter } from "next/navigation";
import { toast } from "sonner"; // For toast notifications
import { useOtpVerifyMutation, useResendOtpMutation } from "@/redux/featured/auth/authApi";
import Image from "next/image";
import { useSearchParams } from "next/navigation";


export default function OTPVerify() {
  const router = useRouter();
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [email, setEmail] = useState("");
  const [type, setType] = useState(""); 
  const [otpVerify, { isLoading, error }] = useOtpVerifyMutation(); 
  const [resendOtp, { isLoading: isResendingOtp }] = useResendOtpMutation(); 

  // Get query parameters from the URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const emailParam = urlParams.get("email");
    const typeParam = urlParams.get("type");
   

    if (emailParam && typeParam) {
      setEmail(decodeURIComponent(emailParam)); // Decode the email
      setType(typeParam);
    }
  }, []);

  // Handle OTP change
  const handleOtpChange = (e, index) => {
    const value = e.target.value;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Move to next input after entering a digit
    if (value && index < 5) {
      document.getElementById(`otp-${index + 1}`).focus();
    }
  };


  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").trim();
    
    if (/^\d{6}$/.test(pastedData)) {
      const otpArray = pastedData.split("");
      setOtp(otpArray);
  
      // Autofocus the last input field
      const lastInput = document.getElementById(`otp-5`);
      if (lastInput) lastInput.focus();
    } else {
      toast.error("Please paste a 6-digit OTP.");
    }
  };
  

  // Handle OTP submit
  const handleSubmit = async (e) => {
    e.preventDefault();

    const enteredOtp = otp.join(""); // Join the OTP array to create a string
    const oneTimeCode = parseInt(enteredOtp); // Convert OTP to integer for backend

    if (isNaN(oneTimeCode) || oneTimeCode.toString().length !== 6) {
      toast.error("Please enter a valid 6-digit OTP.");
      return;
    }

    setIsSubmitting(true); // Start submitting

    try {
      // Send OTP and email to the backend to verify
      const response = await otpVerify({ email, oneTimeCode });

      // Handle success response
      if (response?.data?.success) {
        localStorage.setItem("verifyToken", response?.data?.data?.verifyToken);
        if (type === "password-reset") {
          router.push(
            `/reset-password?email=${encodeURIComponent(email)}`
          );  
        } else if (type === "user-registration") {
          router.push("/login"); 
        }

        toast.success("OTP verified successfully!");
      } else {
        toast.error("Invalid OTP. Please try again.");
      }
    } catch (error) {
      console.error("Error verifying OTP:", error);
      toast.error("There was an error verifying the OTP.");
    } finally {
      setIsSubmitting(false); // End submitting
    }
  };


  // Handle Resend OTP
  const handleResendOTP  = async () => {
    try {
      // Resend OTP to the email
      const response = await resendOtp({ email }).unwrap();

      if (response?.success) {
        toast.success("OTP resent successfully!");
      } else {
        toast.error("There was an issue resending the OTP. Please try again.");
      }
    } catch (error) {
      console.error("Error resending OTP:", error);
      toast.error("There was an error resending the OTP.");
    }
  };

  return (
      <div className="min-h-screen w-full flex items-center justify-end p-4 md:p-8 lg:pr-16 xl:pr-24">
      <div className="bg-[#FCFCFC3B]  backdrop-blur-md rounded-lg p-6 md:p-8 w-full max-w-md">

        {/* Email icon */}
        <div className="flex items-center justify-center mb-6 md:mb-10">
          <div className="flex items-center justify-center bg-white w-12 h-12 md:w-16 md:h-16 rounded-full">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
            >
              <path
                d="M25.6693 6.99984C25.6693 5.7165 24.6193 4.6665 23.3359 4.6665H4.66927C3.38594 4.6665 2.33594 5.7165 2.33594 6.99984M25.6693 6.99984V20.9998C25.6693 22.2832 24.6193 23.3332 23.3359 23.3332H4.66927C3.38594 23.3332 2.33594 22.2832 2.33594 20.9998V6.99984M25.6693 6.99984L14.0026 15.1665L2.33594 6.99984"
                stroke="#656565"
                strokeWidth="2.33333"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        <div>
          <h2 className="text-xl md:text-2xl font-bold text-center mb-4 text-white">
            Enter Verification Code
          </h2>

          {email && (
            <p className="text-center mb-4 text-sm md:text-base text-white">
              We've sent a verification code to <strong>{email}</strong>
            </p>
          )}

          <div className="text-center mb-4 md:mb-6 text-sm md:text-base text-white font-semibold">
            <p>
              If you didn't receive a code.{" "}
              <span
                className="text-white cursor-pointer hover:underline"
                onClick={handleResendOTP}
              >
                Resend
              </span>
            </p>
          </div>

          {/* {verificationStatus && (
            <div className="text-center mb-4 text-yellow-400">
              {verificationStatus}
            </div>
          )} */}

          <form onSubmit={handleSubmit}>
            <div className="flex justify-around mb-4 mx-2 md:mx-10 gap-1 md:gap-2">
              {/* Changed from 6 digits to 4 digits */}
              {otp.map((digit, index) => (
                <Input
                  key={index}
                  id={`otp-${index}`}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(e, index)}
                  onPaste={index === 0 ? handlePaste : undefined}
                  onFocus={(e) => e.target.select()}
                  className="w-10 h-10 md:w-12 md:h-12 text-center bg-white text-black border border-red-500 rounded-lg p-0"
                />
              ))}
            </div>

            <Button
              type="submit"
              className="w-full h-10 md:h-12 bg-button mt-6 md:mt-10"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Verifying..." : "Verify OTP"}
            </Button>
          </form>
        </div>
      </div>
  </div>
  );
}