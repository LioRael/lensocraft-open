import type { MetadataRoute } from "next";

import { siteConfig } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    host: siteConfig.url,
    rules: [
      {
        allow: "/",
        disallow: [
          "/api/",
          "/verify",
          "/new/",
          "/manage/",
          "/edit/",
          "/sign-in",
          "/sign-up",
          "/invitations/",
          "/verifications/",
        ],
        userAgent: "*",
      },
      {
        allow: "/",
        disallow: [
          "/api/",
          "/verify",
          "/new/",
          "/manage/",
          "/edit/",
          "/sign-in",
          "/sign-up",
        ],
        userAgent: "Googlebot",
      },
      {
        allow: "/",
        disallow: [
          "/api/",
          "/verify",
          "/new/",
          "/manage/",
          "/edit/",
          "/sign-in",
          "/sign-up",
        ],
        userAgent: "Baiduspider",
      },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
