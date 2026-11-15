import { loadAnimeDetail } from "@/lib/seo"
import {
  loadShareImage,
  ogContentType,
  ogSize,
  renderShareImage,
  renderSiteShareImage,
} from "@/lib/og-image"
import { siteName } from "@/lib/site"

export const alt = `Watch anime on ${siteName}`
export const size = ogSize
export const contentType = ogContentType

function metaLine(anime: {
  airYear: string | null
  num_episodes: string
  genres: string
}) {
  const genres = anime.genres
    .split(",")
    .map((genre) => genre.trim())
    .filter(Boolean)
    .slice(0, 3)
    .join(" · ")
  const episodes = Number(anime.num_episodes)
  const kind =
    anime.num_episodes === "1"
      ? "Movie"
      : Number.isInteger(episodes) && episodes > 0
        ? `${episodes} episodes`
        : "Ongoing"

  return [anime.airYear, kind, genres].filter(Boolean).join("  •  ")
}

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const numeric = Number(id)
  const detail =
    Number.isInteger(numeric) && numeric > 0
      ? await loadAnimeDetail(numeric)
      : null

  if (!detail) {
    return renderSiteShareImage()
  }

  const anime = detail.anime_title

  try {
    return renderShareImage({
      title: anime.anime_name,
      kicker: siteName,
      meta: metaLine(anime),
      posterSrc: await loadShareImage(anime.anime_image),
    })
  } catch {
    return renderShareImage({
      title: anime.anime_name,
      kicker: siteName,
      meta: metaLine(anime),
    })
  }
}
