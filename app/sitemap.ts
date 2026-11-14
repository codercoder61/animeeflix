import type { MetadataRoute } from "next"
import { discoverIndexableTitles } from "@/lib/seo"
import { absoluteUrl } from "@/lib/site"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const titles = await discoverIndexableTitles()
  const updated = new Date()
  const entries: MetadataRoute.Sitemap = [
    {
      url: await absoluteUrl("/"),
      lastModified: updated,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: await absoluteUrl("/?view=movies"),
      lastModified: updated,
      changeFrequency: "daily",
      priority: 0.8,
    },
  ]

  for (const anime of titles) {
    const images = anime.anime_image.startsWith("https://")
      ? [anime.anime_image]
      : undefined
    entries.push({
      url: await absoluteUrl(`/watch/${anime.id}`),
      lastModified: updated,
      changeFrequency: "weekly",
      priority: 0.7,
      images,
    })
  }

  return entries
}
