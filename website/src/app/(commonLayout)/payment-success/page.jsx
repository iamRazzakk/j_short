"use client";

import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useDispatch } from "react-redux";
import { refreshAuthState } from "@/redux/featured/auth/authSlice";
import { useRunningPackageQuery } from "@/redux/featured/Package/packageApi";

function PaymentSuccessContent() {
  const [ready, setReady] = useState(false);
  const [tracked, setTracked] = useState(false);
  const [subscriptionReady, setSubscriptionReady] = useState(false);
  const hasFiredRef = useRef(false);
  const searchParams = useSearchParams();
  const dispatch = useDispatch();

  const { data: packageResponse } = useRunningPackageQuery(undefined, {
    refetchOnMountOrArgChange: true,
    pollingInterval: subscriptionReady || tracked ? 0 : 3000,
  });

  useEffect(() => {
    const token = searchParams.get("token") || searchParams.get("accessToken");
    const refreshToken = searchParams.get("refreshToken");
    if (token) {
      localStorage.setItem("token", token);
      if (refreshToken) {
        localStorage.setItem("refreshToken", refreshToken);
      }
      dispatch(refreshAuthState());
    }
  }, [searchParams, dispatch]);

  const subscription = packageResponse?.data;
  const subscriptionId =
    subscription?.subscriptionId ||
    subscription?.stripeSubscriptionId ||
    subscription?.subscription?.subscriptionId ||
    (typeof subscription?.id === "string" && subscription.id.startsWith("sub_")
      ? subscription.id
      : "");
  const packagePrice = Number(
    subscription?.package?.price || subscription?.price || 0
  );
  const packageName =
    subscription?.package?.title || subscription?.name || "Subscription Package";

  // Trigger Meta Pixel Subscribe only after fbq is available.
  // sessionStorage and tracked stay unset until the event actually fires,
  // or this subscription id was already sent in this browser session.
  useEffect(() => {
    if (!subscriptionId || hasFiredRef.current) return;

    setSubscriptionReady(true);

    const storageKey = `fb_sub_tracked_${subscriptionId}`;

    if (typeof window !== "undefined" && sessionStorage.getItem(storageKey)) {
      hasFiredRef.current = true;
      setTracked(true);
      return;
    }

    let attempts = 0;
    const maxAttempts = 20;

    const intervalId = setInterval(() => {
      attempts += 1;

      if (typeof window !== "undefined" && typeof window.fbq === "function") {
        try {
          window.fbq(
            "track",
            "Subscribe",
            {
              value: Number(packagePrice) || 0,
              currency: "USD",
              content_name: packageName,
            },
            {
              eventID: subscriptionId,
            }
          );

          sessionStorage.setItem(storageKey, "true");
          hasFiredRef.current = true;
          setTracked(true);
          console.log(
            `[Meta Pixel] Successfully tracked Subscribe for: ${subscriptionId}`
          );
        } catch (error) {
          console.error("[Meta Pixel] Error tracking Subscribe:", error);
        }

        clearInterval(intervalId);
      } else if (attempts >= maxAttempts) {
        console.warn("[Meta Pixel] window.fbq did not load in time.");
        clearInterval(intervalId);
      }
    }, 250);

    return () => clearInterval(intervalId);
  }, [subscriptionId, packagePrice, packageName]);

  useEffect(() => {
    const key = "payment_success_reloaded_once";

    try {
      const alreadyReloaded = sessionStorage.getItem(key) === "1";

      if (!alreadyReloaded) {
        sessionStorage.setItem(key, "1");
        const t = setTimeout(() => {
          window.location.reload();
        }, 10_000);

        return () => clearTimeout(t);
      }
    } catch {
      // If sessionStorage is unavailable, fall back to showing immediately.
    }

    setReady(true);
  }, []);

  if (!ready) {
    return (
      <div className="min-h-[55vh] flex items-center justify-center px-4 py-12 md:py-20">
        <div className="w-full max-w-lg mx-auto text-center space-y-6">
          <div
            className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary"
            aria-hidden
          >
            <div className="h-10 w-10 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground">
              Updating your access…
            </h1>
            <p className="text-muted-foreground text-sm md:text-base leading-relaxed max-w-md mx-auto">
              Please wait a few seconds. This page will refresh automatically.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[55vh] flex items-center justify-center px-4 py-12 md:py-20">
      <div className="w-full max-w-lg mx-auto text-center space-y-6">
        <div
          className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary"
          aria-hidden
        >
          <CircleCheck className="h-10 w-10" strokeWidth={2} />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground">
            Payment successful
          </h1>
          <p className="text-muted-foreground text-sm md:text-base leading-relaxed max-w-md mx-auto">
            Thank you. Your payment went through and your access is being
            updated.
          </p>
        </div>

        <Button asChild size="lg" className="mt-2 min-w-[200px]">
          <Link href="/">Go to home page</Link>
        </Button>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[55vh] flex items-center justify-center px-4 py-12">
          <div className="h-10 w-10 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
