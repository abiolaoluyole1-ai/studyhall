import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://iblox-studyhall.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/", "/guide", "/join"], disallow: ["/app", "/api", "/me", "/q", "/hall", "/school/join", "/login"] }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
