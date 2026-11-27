import type { MetadataRoute } from "next";
import { firm } from "@/lib/site";

// Live site: search engines welcome, private review pages kept out.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/reviews-admin", "/review"] },
    sitemap: `${firm.siteUrl}/sitemap.xml`,
  };
}
