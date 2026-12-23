import type { MetadataRoute } from "next";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";

export default function robots(): MetadataRoute.Robots {
  const isExplicitNoIndex =
    process.env.NEXT_PUBLIC_IS_STAGING === "true" ||
    process.env.NEXT_PUBLIC_NOINDEX === "true";

  const siteUrl = BRAND_CONTACT.siteUrl.replace(/\/$/, "");

  if (isExplicitNoIndex) {
    return {
      rules: [
        {
          userAgent: "*",
          disallow: "/",
        },
      ],
      sitemap: `${siteUrl}/sitemap.xml`,
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/me/",
          "/api/",
          "/auth/",
          "/design-system",
          "/design-system/",
          "/admin/",
          "/dev/",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
