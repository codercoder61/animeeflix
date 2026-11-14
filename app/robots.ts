import type { MetadataRoute } from "next"
import { absoluteUrl, isPreviewDeployment } from "@/lib/site"

export default async function robots(): Promise<MetadataRoute.Robots> {
  return {
    rules: isPreviewDeployment()
      ? { userAgent: "*", disallow: "/" }
      : { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: await absoluteUrl("/sitemap.xml"),
    host: await absoluteUrl("/"),
  }
}
