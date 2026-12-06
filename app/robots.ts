import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/report/", "/account", "/welcome", "/join/", "/*/cook", "/*/cooked", "/*/fork", "/*/edit", "/*/new"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
