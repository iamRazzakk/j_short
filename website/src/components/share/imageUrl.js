import { imageUrl } from "@/redux/baseUrl/baseUrlApi";

export const getImageUrl = (path) => {
  if (!path || typeof path !== "string") {
    return "";
  }

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  } else {
    const baseUrl = imageUrl;
    return `${baseUrl}/${path}`;
  }
};


export function getVideoAndThumbnail(url) {
  if (!url) return ''; 
  
  let cleanUrl = String(url).trim();
  
  if (!cleanUrl) return '';
  
  cleanUrl = cleanUrl.replace(/^(https?:\/\/)+/i, '');
  
  cleanUrl = `https://${cleanUrl}`;
  
  return cleanUrl;
}
