import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://iblox-studyhall.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/guide`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE}/join`, changeFrequency: "monthly", priority: 0.4 },
  ];
}
