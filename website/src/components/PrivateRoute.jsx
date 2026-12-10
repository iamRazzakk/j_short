"use client";
import Spinner from "@/app/(commonLayout)/Spinner";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useGetMyAccessQuery } from "@/redux/featured/Package/packageApi";

const PrivateRoute = ({ children }) => {
  const router = useRouter();
  
  const checkToken = () => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token");
      return token && token !== "undefined" && token !== "null";
    }
    return false;
  };
  
  const [hasToken, setHasToken] = useState(checkToken());
  
  useEffect(() => {
    const updateTokenState = () => {
      const currentHasToken = checkToken();
      if (currentHasToken !== hasToken) {
        setHasToken(currentHasToken);
      }
    };
    
    updateTokenState();
    
    const timeout = setTimeout(updateTokenState, 300);
    
    return () => clearTimeout(timeout);
  }, [hasToken]);
  
  const { data: accessData, isLoading: accessLoading, error, refetch } = useGetMyAccessQuery(
    undefined,
    { skip: !hasToken }
  );
  
  // Refetch when token becomes available
  useEffect(() => {
    if (hasToken && !accessData && !accessLoading) {
      refetch();
    }
  }, [hasToken, accessData, accessLoading, refetch]);
  
  useEffect(() => {
    if (!hasToken) {
      if (typeof window !== "undefined") {
        localStorage.setItem("redirectPath", window.location.pathname);
      }
      router.push("/login");
      return;
    }
    
    if (accessLoading) {
      return; 
    }
    
    if (error) {
      const status = error?.status;
      if (status === 401 || status === 403) {
        localStorage.removeItem("token");
        setHasToken(false);
        router.push("/login");
        return;
      }
      return;
    }
    
    if (accessData) {
      const hasAccess = accessData?.data?.hasAccess;
      const subscribed = accessData?.data?.isSubscribed;

      const noAccess =
        hasAccess === false || (hasAccess == null && subscribed === false);

      if (noAccess) {
        router.push("/subscription");
      }
    }
  }, [router, accessData, accessLoading, error, hasToken]);
  
  if (!hasToken || accessLoading || (!accessData && !error)) {
    return <Spinner />;
  }
  
  return children;
};

export default PrivateRoute;



