import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

/* /admin and /api are not blocked here on purpose: a crawler must be able to
   request them to see the noindex header set in next.config.ts, and the home
   page needs /api to render its services, products and team. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
