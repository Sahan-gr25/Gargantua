import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

/* Public, indexable pages only. Add new public pages here; never /admin. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${siteUrl}/` }];
}
