"use client";
import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Clock,
  Flame,
  Calendar,
  DollarSign,
  Crown,
  CheckCircle,
  Upload,
  User,
  Trophy,
} from "lucide-react";

const LEVEL_COLORS = [
  "#00E5FF", // Cyan          — levels 1-2
  "#69F0AE", // Mint Green    — levels 3-4
  "#FFD740", // Amber Gold    — levels 5-6
  "#FF6D00", // Deep Orange   — levels 7-8
  "#E040FB", // Purple        — levels 9-10
  "#40C4FF", // Light Blue    — levels 11-12
  "#B2FF59", // Lime          — levels 13-14
  "#FF4081", // Pink          — levels 15-16
  "#64FFDA", // Teal Accent   — levels 17-18
  "#FFAB40", // Orange Accent — levels 19-20+
];

const SESSIONS_PER_LEVEL = 5;

const getLevelColor = (level) => {
  const idx = Math.min(
    Math.max(Math.floor((level - 1) / 2), 0),
    LEVEL_COLORS.length - 1
  );
  return LEVEL_COLORS[idx];
};
const LevelProgressRing = ({ sessions = 0 }) => {
  const safeSessions = Math.max(0, Number(sessions) || 0);
  const level = Math.floor(safeSessions / SESSIONS_PER_LEVEL) + 1;
  const sessionsIntoLevel = safeSessions % SESSIONS_PER_LEVEL;
  const progress = sessionsIntoLevel / SESSIONS_PER_LEVEL;
  const color = getLevelColor(level);

  const size = 98;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#E5E7EB"
            strokeWidth={stroke}
            fill="none"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            style={{
              transition:
                "stroke-dashoffset 600ms ease-out, stroke 300ms ease",
              filter: `drop-shadow(0 0 6px ${color}55)`,
            }}
          />
        </svg>

        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className="text-4xl font-extrabold leading-none"
            style={{ color }}
          >
            {level}
          </span>
        </div>
      </div>
    </div>
  );
};
import Image from "next/image";
import { useMyProfileQuery, useUpdateProfileMutation } from "@/redux/featured/auth/authApi";
import ProfileIcon from "./ProfileIcon";
import { getImageUrl } from "../share/imageUrl";
import { toast } from "sonner";
import {
  useRunningPackageQuery,
  useCancelSubscriptionMutation,
} from "@/redux/featured/Package/packageApi";
import Spinner from "../../app/(commonLayout)/Spinner";
import PhoneInput from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import { isValidPhoneNumber } from 'react-phone-number-input';

const SubscriptionCard = ({ packageData, userData }) => {
  const router = useRouter();
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelSubscription, { isLoading: isCancelling }] =
    useCancelSubscriptionMutation();

  const provider = String(packageData?.provider || "").toLowerCase();
  const canCancelByProvider =
    provider === "stripe" || provider === "google" || provider === "apple";
  const isAlreadyScheduledToCancel = packageData?.cancelAtPeriodEnd === true;
  const canCancelSubscription =
    canCancelByProvider &&
    userData?.isSubscribed &&
    !isAlreadyScheduledToCancel;

  const handleCancelSubscription = async () => {
    try {
      const res = await cancelSubscription().unwrap();
      const targetUrl = res?.data?.url || res?.url;

      if ((res?.success || res?.data?.success) && targetUrl) {
        toast.success(
          res?.message ||
            res?.data?.message ||
            "Redirecting to subscription management..."
        );
        setCancelDialogOpen(false);
        window.location.href = targetUrl;
        return;
      }

      toast.success(
        res?.message || res?.data?.message || "Subscription cancelled successfully"
      );
      setCancelDialogOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(
        error?.data?.message || "Failed to cancel subscription. Please try again."
      );
    }
  };

  const isFreeTrial = Boolean(userData?.isFreeTrial);
  const expirationDate = isFreeTrial
    ? userData?.trialExpireAt
    : packageData?.currentPeriodEnd;
  const remainingDaysLabel = isFreeTrial
    ? "Days Remaining in Free Trial"
    : "Days Remaining in Subscription";

  const calculateDaysRemaining = () => {
    if (!expirationDate) return 0;

    const expireDate = new Date(expirationDate);
    const today = new Date();
    const diffTime = expireDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  const formatExpirationDate = () => {
    if (!expirationDate) return "N/A";

    const expireDate = new Date(expirationDate);
    return expireDate.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatStartDate = () => {
    const trialStartDate = userData?.joinDate || userData?.createdAt || packageData?.currentPeriodStart;
    if (!trialStartDate) return "N/A";

    const startDate = new Date(trialStartDate);
    return startDate.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const isActive = packageData?.status === "active";
  const packageTitle = packageData?.package?.title || packageData?.name || "No Package";
  const packageDuration = packageData?.package?.duration || "";
  const currentPackageName = userData?.packageName || packageTitle || "No Package";

  return (
    <Card className="mb-6 overflow-hidden border border-gray-200 shadow-sm">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div
              className={`${isActive ? "text-yellow-500" : "text-gray-400"}`}
            >
              {packageTitle === "Gold" ? (
                <Crown size={28} />
              ) : (
                <DollarSign size={28} />
              )}
            </div>
            <div>
              <h3 className="font-semibold text-lg">
                {userData?.isFreeTrial ? "Free Trial Period" : packageTitle}
              </h3>
              {packageDuration && (
                <p className="text-sm text-gray-600">{packageDuration} plan</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle
              size={20}
              className={`${userData?.isSubscribed  ? "text-green-500" : "text-gray-400"}`}
            />
            <span
              className={`text-sm font-medium ${
                userData?.isSubscribed  ? "text-green-600" : "text-gray-500"
              }`}
            >
              {userData?.isSubscribed ? "Active" : "Inactive"}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col items-center justify-center p-6 bg-gradient-to-br from-primary/10 to-primary/20 rounded-lg border border-primary/20">
            <p className="text-5xl font-bold text-primary  mb-2">
              {calculateDaysRemaining()}
            </p>
            <p className="text-lg font-medium text-gray-700 mb-4">
              {remainingDaysLabel}
            </p>
            <div className="flex items-center gap-2 text-gray-600">
              <Calendar size={18} />
              <p className="text-sm">Expires: {formatExpirationDate()}</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-200">
              <span className="text-sm font-medium text-gray-600">
                Package Name
              </span>
              <span className="text-lg font-bold text-gray-800">
                {currentPackageName}
              </span>
            </div>

            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-200">
              <span className="text-sm font-medium text-gray-600">
               Stripe Customer ID
              </span>
              <span className="text-sm text-gray-700 font-mono">
                {userData?.stripeCustomerId || "N/A"}
              </span>
            </div>

            <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
              {canCancelSubscription ? (
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full mt-4 py-5 border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700 font-medium transition-colors duration-200 cursor-pointer disabled:cursor-not-allowed"
                    disabled={isCancelling}
                  >
                    {isCancelling ? "Cancelling..." : "Cancel Subscription"}
                  </Button>
                </AlertDialogTrigger>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full mt-4 py-5 border-red-300 text-red-600 font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed "
                  disabled
                  title={
                    !canCancelByProvider
                      ? "Cancellation is available for Stripe, Google, and Apple subscriptions only"
                      : isAlreadyScheduledToCancel
                        ? "Cancellation is already scheduled for the end of your billing period"
                        : "No active subscription to cancel"
                  }
                >
                  {isAlreadyScheduledToCancel
                    ? "Cancelled Subscription"
                    : "Cancel Subscription"}
                </Button>
              )}
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel subscription?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Your subscription will remain active until{" "}
                    {formatExpirationDate()}. After that, you will lose access
                    unless you subscribe again.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={isCancelling}>
                    Keep subscription
                  </AlertDialogCancel>
                  <Button
                    type="button"
                    className="bg-red-600 hover:bg-red-700 text-white"
                    disabled={isCancelling}
                    onClick={handleCancelSubscription}
                  >
                    {isCancelling ? "Cancelling..." : "Yes, cancel"}
                  </Button>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            {!canCancelByProvider && provider && (
              <p className="text-xs text-gray-500 mt-2 text-center">
                Cancellation is available for Stripe, Google, and Apple subscriptions
                only.
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default function ProfileDashboardComponents() {
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const { data: userData, isLoading, refetch } = useMyProfileQuery();
  const [updateProfile, { isLoading: updating }] = useUpdateProfileMutation();
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
  });
  const [phoneError, setPhoneError] = useState("");
  const { data: packageResponse } = useRunningPackageQuery();
  const packageData = packageResponse?.data;

  useEffect(() => {
    if (userData) {
      setFormData({
        name: userData.name || "",
        email: userData.email || "",
        phone: userData.phone || "",
        address: userData.address || "",
      });
      setImagePreview(getImageUrl(userData.image));
    }
  }, [userData]);

  useEffect(() => {
    if (!imageFile) return;

    const previewUrl = URL.createObjectURL(imageFile);
    setImagePreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [imageFile]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePhoneChange = (value) => {
    setFormData({ ...formData, phone: value || "" });
    
    if (value) {
      if (!isValidPhoneNumber(value)) {
        setPhoneError("Invalid phone number for selected country");
      } else {
        setPhoneError("");
      }
    } else {
      setPhoneError("");
    }
  };

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (formData.phone && !isValidPhoneNumber(formData.phone)) {
      setPhoneError("Please enter a valid phone number for the selected country");
      return;
    }
    
    try {
      const userData = {
        name: formData.name,
        email: formData.email,
        address: formData.address,
        phone: formData.phone,
      };

      const formDataToSend = new FormData();
      formDataToSend.append("data", JSON.stringify(userData));

      if (imageFile) {
        formDataToSend.append("image", imageFile);
      }
      const response = await updateProfile({ data: formDataToSend }).unwrap();

      if (response.success) {
        toast.success("Profile updated successfully!");
        if (response.token) {
          localStorage.setItem("accessToken", response.token);
        }
        refetch();
        setOpen(false);
        setImageFile(null);
      } else {
        toast.error(response.toast || "Failed to update profile!");
      }
    } catch (error) {
      toast.error(
        error.data?.toast || "please png, jpg or jpeg file only"
      );
    }
  };

  if (isLoading) return <Spinner />;

  return (
    <div className="max-w-4xl mx-auto p-6 md:p-8 bg-white rounded-xl border border-gray-200 shadow-sm mt-6">
      <div className="flex flex-col md:flex-row items-center justify-between mb-8 gap-6 relative">
        <div className="flex flex-col md:flex-row items-center gap-6">
          <div className="relative group">
            <ProfileIcon 
              image={userData?.image}
              size={112} /* 28*4 */
              showBorder={true}
              borderColor="border-white"
              className="shadow-md"
            />

          </div>
          <div className="text-center md:text-left">
            <h2 className="text-2xl font-bold text-gray-800">
              {userData?.name}
            </h2>
            <p className="text-gray-600">{userData?.email}</p>
            <p className="text-gray-500 mt-1">{userData?.phone}</p>
          </div>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button
              variant="destructive"
              className="bg-primary py-5 hover:bg-primary/80 shadow-sm"
            >
              Edit Profile
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg rounded-lg">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold text-gray-800">
                Edit Profile
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex flex-col items-center">
                <label
                  htmlFor="image-upload"
                  className="relative cursor-pointer group"
                >
                  <div className="w-32 h-32 rounded-full border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden bg-gray-100">
                    {imagePreview ? (
                      <Image
                        src={imagePreview}
                        alt="Profile Preview"
                        width={100}
                        height={100}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center text-gray-400">
                        <Upload size={24} className="mb-2" />
                        <span className="text-sm">Upload Image</span>
                      </div>
                    )}
                  </div>
                  {/* <div className="absolute inset-0 bg-black bg-opacity-30 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Upload className="text-white" size={20} />
                  </div> */}
                </label>
                <input
                  id="image-upload"
                  type="file"
                  name="image"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden "
                />
                <p className="text-xs text-gray-500 mt-2">
                  Click to upload profile picture
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Name
                  </label>
                  <Input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="py-5"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <Input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="py-5  cursor-not-allowed"
                    disabled
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone
                  </label>
                  <PhoneInput
                    international
                    defaultCountry="US"
                    value={formData.phone}
                    onChange={handlePhoneChange}
                    className={`w-full border p-2 rounded-md focus:ring-2 focus:ring-primary focus:border-primary ${
                      phoneError ? "border-primary" : "border-gray-300"
                    }`}
                  />
                  {phoneError && (
                    <p className="text-sm text-primary mt-1">{phoneError}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Address
                  </label>
                  <Input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    required
                    className="py-5"
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full py-5 bg-primary hover:bg-primary/80 text-white font-medium transition-colors duration-200"
                disabled={updating || (formData.phone && phoneError)}
              >
                {updating ? "Updating..." : "Update Profile"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-10 mb-8">
        <Card className="border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="pt-6 text-center">
            <div className="flex items-center  justify-center gap-3 mb-2">
              <div className="text-primary">
                <Flame size={32} />
              </div>
              <h3 className="font-medium text-gray-700">Streak</h3>
            </div>
            <p className="text-4xl font-bold mt-4 text-gray-800">
              {userData?.loginCount || 0} Days
            </p>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="pt-6 text-center">
            <div className="flex items-center  justify-center gap-3 mb-2">
              <div className="text-primary">
                <Clock size={32} />
              </div>
              <h3 className="font-medium text-gray-700">Yoga Sessions</h3>
            </div>
            <p className="text-4xl font-bold mt-4 text-gray-800">
              {userData?.completedSessions?.length || 0} Session
              {userData?.completedSessions?.length !== 1 ? "s" : ""}
            </p>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="pt-6 text-center">
            <div className="flex items-center justify-center gap-3 mb-2">
              <div className="text-primary">
                <Trophy size={32} />
              </div>
              <h3 className="font-medium text-gray-700">Level</h3>
            </div>
            <div className="mt-2 flex justify-center">
              <LevelProgressRing
                sessions={userData?.completedSessions?.length || 0}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <SubscriptionCard packageData={packageData} userData={userData} />
    </div>
  );
}
