import { siteUrl } from "@/lib/siteConfig";

const publicRoutes = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/explore", changeFrequency: "weekly", priority: 0.9 },
  { path: "/community", changeFrequency: "weekly", priority: 0.8 },
  { path: "/categories", changeFrequency: "weekly", priority: 0.9 },
  { path: "/categories/courses", changeFrequency: "weekly", priority: 0.8 },
  { path: "/challenge", changeFrequency: "weekly", priority: 0.8 },
  { path: "/inspiration", changeFrequency: "weekly", priority: 0.7 },
  { path: "/comingSoon", changeFrequency: "weekly", priority: 0.7 },
  { path: "/subscription", changeFrequency: "monthly", priority: 0.8 },
  { path: "/shop", changeFrequency: "weekly", priority: 0.7 },
  { path: "/review", changeFrequency: "monthly", priority: 0.5 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  { path: "/policy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/contact", changeFrequency: "yearly", priority: 0.4 },
];

export default function sitemap() {
  const lastModified = new Date();

  return publicRoutes.map(({ path, changeFrequency, priority }) => ({
    url: `${siteUrl}${path === "/" ? "" : path}`,
    lastModified,
    changeFrequency,
    priority,
  }));
}
