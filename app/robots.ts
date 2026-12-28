import type { MetadataRoute } from "next";
import { absolute, origin } from "../lib/seo";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: origin ? { userAgent: "*", allow: "/", disallow: ["/admin/reset-pin", "/api/admin/", "/api/inquiries", "/api/search"] }
      : { userAgent: "*", disallow: "/" },
    sitemap: absolute("/sitemap.xml"),
  };
}
