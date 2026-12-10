const getCookie = (name) => {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
  return match ? decodeURIComponent(match[2]) : "";
};

export const getMetaAttribution = () => {
  if (typeof window === "undefined") {
    return { fbc: "", fbp: "", fbclid: "" };
  }

  const searchParams = new URLSearchParams(window.location.search);
  const fbclid = searchParams.get("fbclid") || "";

  let fbc = getCookie("_fbc");
  const fbp = getCookie("_fbp");

  if (fbclid && !fbc) {
    fbc = `fb.1.${Date.now()}.${fbclid}`;
  }

  return { fbc, fbp, fbclid };
};
