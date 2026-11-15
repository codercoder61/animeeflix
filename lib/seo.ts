import { cache } from "react"
import type { Metadata } from "next"
import { cacheLife } from "next/cache"
import {
  getAnimeEpisodes,
  searchAnime,
  youtubeTrailer,
  type Anime,
  type AnimeDetail,
  type AnimeEpisodes,
} from "@/lib/anime"
import {
  absoluteUrl,
  defaultTitle,
  moviesDescription,
  moviesTitle,
  robotsFor,
  siteDescription,
  siteName,
} from "@/lib/site"

const CATALOG_SEEDS = [
  "naruto",
  "one piece",
  "bleach",
  "demon slayer",
  "attack on titan",
  "jujutsu",
  "spy x family",
  "death note",
  "hunter",
  "dragon ball",
  "pokemon",
  "gundam",
  "conan",
  "movie",
]

function plainText(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/\s*\(Source:.*?\)\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim()
}

function clip(value: string, max: number) {
  if (value.length <= max) return value
  const sliced = value.slice(0, max - 1)
  const boundary = sliced.lastIndexOf(" ")
  const trimmed = (boundary > 80 ? sliced.slice(0, boundary) : sliced).trimEnd()
  return `${trimmed}…`
}

function splitGenres(value: string) {
  return value
    .split(",")
    .map((genre) => genre.trim())
    .filter(Boolean)
    .slice(0, 8)
}

function isMovie(anime: { num_episodes: string }) {
  return anime.num_episodes === "1"
}

function branded(title: string) {
  return `${title} | ${siteName}`
}

function describeTitle(anime: AnimeDetail) {
  const synopsis = plainText(anime.synopsis)
  if (synopsis) return clip(synopsis, 160)
  const year = anime.airYear ? ` (${anime.airYear})` : ""
  const kind = isMovie(anime) ? "film" : "series"
  const genres = splitGenres(anime.genres).slice(0, 4).join(", ")
  const episodes = isMovie(anime) ? "" : `${anime.num_episodes} episodes. `
  const genreText = genres
    ? `${genres}.`
    : "Open the page for episodes and related titles."
  return clip(
    `Watch ${anime.anime_name}${year}, an anime ${kind}. ${episodes}${genreText}`,
    160
  )
}

function poster(anime: AnimeDetail) {
  if (
    !anime.anime_image.startsWith("http://") &&
    !anime.anime_image.startsWith("https://")
  ) {
    return undefined
  }
  return { url: anime.anime_image, alt: `${anime.anime_name} poster` }
}

async function shareMetadata(input: {
  title: string
  description: string
  path: string
  image?: { url: string; alt: string }
  imagePath?: string
  kind?: "website" | "video.movie" | "video.tv_show"
  tags?: string[]
}): Promise<Pick<Metadata, "openGraph" | "twitter">> {
  const images = input.image
    ? [{ url: input.image.url, alt: input.image.alt }]
    : [
        {
          url: await absoluteUrl(input.imagePath ?? "/opengraph-image"),
          alt: input.title,
          width: 1200,
          height: 630,
          type: "image/png",
        },
      ]
  const twitter = {
    card: "summary_large_image" as const,
    title: input.title,
    description: input.description,
    images,
  }
  const shared = {
    title: input.title,
    description: input.description,
    url: await absoluteUrl(input.path),
    siteName,
    locale: "en_US" as const,
    images,
  }

  if (input.kind === "video.movie") {
    return {
      openGraph: {
        ...shared,
        type: "video.movie",
        tags: input.tags,
      },
      twitter,
    }
  }

  if (input.kind === "video.tv_show") {
    return {
      openGraph: { ...shared, type: "video.tv_show" },
      twitter,
    }
  }

  return {
    openGraph: { ...shared, type: "website" },
    twitter,
  }
}

export async function homePageMetadata(params: {
  query?: string
  view?: string
}): Promise<Metadata> {
  const query = params.query?.trim().slice(0, 80) ?? ""
  const movies = params.view === "movies"

  if (query) {
    const title = `Search results for ${query}`
    const description = `Titles matching “${query}” in the AnimeFlix catalog.`
    const path = movies
      ? `/?query=${encodeURIComponent(query)}&view=movies`
      : `/?query=${encodeURIComponent(query)}`
    const brandedTitle = branded(title)
    return {
      title: { absolute: brandedTitle },
      description,
      robots: robotsFor(false),
      alternates: { canonical: path },
      ...(await shareMetadata({
        title: brandedTitle,
        description,
        path,
      })),
    }
  }

  if (movies) {
    const brandedTitle = branded(moviesTitle)
    return {
      title: { absolute: brandedTitle },
      description: moviesDescription,
      robots: robotsFor(true),
      alternates: { canonical: "/?view=movies" },
      keywords: ["anime movies", "anime films", siteName],
      ...(await shareMetadata({
        title: brandedTitle,
        description: moviesDescription,
        path: "/?view=movies",
      })),
    }
  }

  return {
    robots: robotsFor(true),
    alternates: { canonical: "/" },
    ...(await shareMetadata({
      title: defaultTitle,
      description: siteDescription,
      path: "/",
    })),
  }
}

export async function bookmarksPageMetadata(): Promise<Metadata> {
  const title = branded("Bookmarks")
  const description =
    "Titles you saved on this device. Open one to continue from the episode you left."
  return {
    title: { absolute: title },
    description,
    robots: robotsFor(false),
    alternates: { canonical: "/bookmarks" },
    ...(await shareMetadata({
      title,
      description,
      path: "/bookmarks",
    })),
  }
}

export async function animePageMetadata(id: string): Promise<Metadata> {
  const numeric = Number(id)
  if (!Number.isInteger(numeric) || numeric <= 0) {
    return {
      title: { absolute: branded("Title not found") },
      robots: { index: false, follow: false },
    }
  }

  const detail = await loadAnimeDetail(numeric)
  if (!detail) {
    return {
      title: { absolute: branded("Title not found") },
      robots: { index: false, follow: false },
    }
  }

  const anime = detail.anime_title
  const description = describeTitle(anime)
  const path = `/watch/${anime.id}`
  const genres = splitGenres(anime.genres)
  const brandedTitle = branded(anime.anime_name)
  return {
    title: { absolute: brandedTitle },
    description,
    keywords: [anime.anime_name, ...genres, "anime", siteName],
    robots: robotsFor(true),
    alternates: { canonical: path },
    ...(await shareMetadata({
      title: brandedTitle,
      description,
      path,
      image: poster(anime),
      imagePath: `/watch/${anime.id}/opengraph-image?v=3`,
      kind: isMovie(anime) ? "video.movie" : "video.tv_show",
      tags: genres,
    })),
  }
}

export async function websiteStructuredData() {
  const origin = await absoluteUrl("/")
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${origin}/#website`,
        url: origin,
        name: siteName,
        description: siteDescription,
        inLanguage: "en",
        publisher: { "@id": `${origin}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${origin}/?query={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        "@id": `${origin}/#organization`,
        name: siteName,
        url: origin,
        logo: `${origin}/icon.png`,
        sameAs: ["https://www.facebook.com/profile.php?id=61595728592791"],
      },
    ],
  }
}

export async function animeStructuredData(anime: AnimeDetail) {
  const pageUrl = await absoluteUrl(`/watch/${anime.id}`)
  const homeUrl = await absoluteUrl("/")
  const description = plainText(anime.synopsis) || describeTitle(anime)
  const genres = splitGenres(anime.genres)
  const episodes = Number(anime.num_episodes)
  const movie = isMovie(anime)
  const image = poster(anime)?.url
  const studio =
    anime.studio && anime.studio.toLowerCase() !== "studio" ? anime.studio : ""
  const trailer = youtubeTrailer(anime.trailer)

  const creativeWork: Record<string, unknown> = {
    "@type": movie ? "Movie" : "TVSeries",
    "@id": `${pageUrl}#title`,
    name: anime.anime_name,
    url: pageUrl,
    description,
    ...(image ? { image } : {}),
    ...(genres.length ? { genre: genres } : {}),
    ...(anime.airYear ? { datePublished: anime.airYear } : {}),
    ...(studio
      ? { productionCompany: { "@type": "Organization", name: studio } }
      : {}),
    ...(!movie && Number.isInteger(episodes) && episodes > 1
      ? { numberOfEpisodes: episodes }
      : {}),
    ...(trailer
      ? {
          trailer: {
            "@type": "VideoObject",
            name: `${anime.anime_name} trailer`,
            embedUrl: trailer.embedUrl,
            url: trailer.watchUrl,
            thumbnailUrl: image,
          },
        }
      : {}),
    ...(anime.malId > 0
      ? { sameAs: [`https://myanimelist.net/anime/${anime.malId}`] }
      : {}),
  }

  return {
    "@context": "https://schema.org",
    "@graph": [
      creativeWork,
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: siteName,
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: anime.anime_name,
            item: pageUrl,
          },
        ],
      },
    ],
  }
}

async function readAnimeEpisodes(id: number): Promise<AnimeEpisodes> {
  "use cache"
  cacheLife("hours")
  return getAnimeEpisodes(id)
}

export const loadAnimeDetail = cache(async (id: number) => {
  try {
    return await readAnimeEpisodes(id)
  } catch {
    return null
  }
})

async function readCatalogSeed(query: string): Promise<Anime[]> {
  "use cache"
  cacheLife("days")
  try {
    return await searchAnime(query)
  } catch {
    return []
  }
}

export async function discoverIndexableTitles(): Promise<Anime[]> {
  const batches = await Promise.all(
    CATALOG_SEEDS.map((query) => readCatalogSeed(query))
  )
  const seen = new Set<number>()
  const titles: Anime[] = []
  for (const batch of batches) {
    for (const anime of batch) {
      if (seen.has(anime.id)) continue
      seen.add(anime.id)
      titles.push(anime)
    }
  }
  titles.sort((left, right) => left.anime_name.localeCompare(right.anime_name))
  return titles
}
