export type Anime = {
  id: number
  anime_name: string
  anime_image: string
  airYear: string | null
  num_episodes: string
  animeUrl: string
}

export type Episode = {
  id: number
  name_episode: string
  image_episode: string
  anime_title_id: number
}

export type AnimeDetail = {
  id: number
  anime_name: string
  rating: string
  num_episodes: string
  animeUrl: string
  genres: string
  anime_image: string
  airYear: string | null
  trailer: string
  studio: string
  synopsis: string
  status: string
  malId: number
}

export type AnimeEpisodes = {
  episodes: Episode[]
  anime_title: AnimeDetail
}

export type AnimeCharacter = {
  id: number
  character_name: string
  image_url: string
  anime_title_id: number
}

const SEARCH_URL = "https://pneuexpress.online/anime_gang/search.php"
const EPISODES_URL = "https://pneuexpress.online/anime_gang/getEpisodes.php"
const CHARACTERS_URL = "https://pneuexpress.online/anime_gang/getAnimeCharacters.php"
const RELATED_URL = "https://pneuexpress.online/anime_gang/getRelatedAnime.php"

function isAnime(value: unknown): value is Anime {
  if (typeof value !== "object" || value === null) return false
  const anime = value as Record<string, unknown>
  return (
    typeof anime.id === "number" &&
    typeof anime.anime_name === "string" &&
    typeof anime.anime_image === "string" &&
    typeof anime.num_episodes === "string" &&
    typeof anime.animeUrl === "string" &&
    (typeof anime.airYear === "string" || anime.airYear === null)
  )
}

export async function searchAnime(query: string): Promise<Anime[]> {
  const response = await fetch(
    `${SEARCH_URL}?query=${encodeURIComponent(query)}`,
    { headers: { accept: "application/json" } }
  )

  if (!response.ok) {
    throw new Error(`Anime search failed (${response.status})`)
  }

  const data: unknown = await response.json()
  if (!Array.isArray(data)) return []
  return data.filter(isAnime)
}

function asText(value: unknown): string {
  if (typeof value === "string") return value
  if (typeof value === "number" && Number.isFinite(value)) return String(value)
  if (Array.isArray(value)) {
    return value.flatMap((item) => (typeof item === "string" ? [item] : [])).join(", ")
  }
  return ""
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/

function youtubeHost(hostname: string) {
  const host = hostname.replace(/^www\./, "").toLowerCase()
  return (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com" ||
    host === "youtube-nocookie.com" ||
    host === "youtu.be"
  )
}

function youtubeVideoId(value: string): string | null {
  const trailer = value.trim()
  if (!trailer) return null
  if (YOUTUBE_ID.test(trailer)) return trailer

  try {
    const url = new URL(trailer)
    if (!youtubeHost(url.hostname)) return null

    const fromQuery = url.searchParams.get("v")?.trim()
    if (fromQuery && YOUTUBE_ID.test(fromQuery)) return fromQuery

    const parts = url.pathname.split("/").filter(Boolean)
    const markers = new Set(["embed", "shorts", "live", "v", "e"])
    const marked = parts.findIndex((part) => markers.has(part.toLowerCase()))
    const candidate = marked >= 0 ? parts[marked + 1] : parts[0]
    if (candidate && YOUTUBE_ID.test(candidate)) return candidate
  } catch {
    return null
  }

  return null
}

export function youtubeTrailer(trailer: string): {
  id: string
  embedUrl: string
  watchUrl: string
} | null {
  const id = youtubeVideoId(trailer)
  if (!id) return null
  return {
    id,
    embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
    watchUrl: `https://www.youtube.com/watch?v=${id}`,
  }
}

function asId(value: unknown): number | null {
  const id = typeof value === "number" ? value : Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

function parseEpisode(value: unknown): Episode | null {
  if (typeof value !== "object" || value === null) return null
  const episode = value as Record<string, unknown>
  const id = asId(episode.id)
  const titleId = asId(episode.anime_title_id)
  const name = asText(episode.name_episode).trim()
  if (id === null || titleId === null || !name) return null
  return {
    id,
    name_episode: name,
    image_episode: asText(episode.image_episode),
    anime_title_id: titleId,
  }
}

function parseAnimeDetail(value: unknown): AnimeDetail | null {
  if (typeof value !== "object" || value === null) return null
  const anime = value as Record<string, unknown>
  const id = asId(anime.id)
  const name = asText(anime.anime_name).trim()
  if (id === null || !name) return null
  const airYear = asText(anime.airYear).trim()
  const malId = asId(anime.malId)
  return {
    id,
    anime_name: name,
    rating: asText(anime.rating),
    num_episodes: asText(anime.num_episodes) || "1",
    animeUrl: asText(anime.animeUrl),
    genres: asText(anime.genres),
    anime_image: asText(anime.anime_image),
    airYear: airYear || null,
    trailer: asText(anime.trailer),
    studio: asText(anime.studio),
    synopsis: asText(anime.synopsis),
    status: asText(anime.status),
    malId: malId ?? 0,
  }
}

export async function getAnimeEpisodes(id: number): Promise<AnimeEpisodes> {
  const response = await fetch(`${EPISODES_URL}?id=${id}`, {
    headers: { accept: "application/json" },
  })

  if (!response.ok) {
    throw new Error(`Anime episodes failed (${response.status})`)
  }

  const data: unknown = await response.json()
  if (typeof data !== "object" || data === null) {
    throw new Error("Anime episodes failed")
  }

  const payload = data as Record<string, unknown>
  const anime_title = parseAnimeDetail(payload.anime_title)
  if (!anime_title) {
    throw new Error("Anime episodes failed")
  }

  const episodes = Array.isArray(payload.episodes)
    ? payload.episodes.flatMap((item) => {
        const episode = parseEpisode(item)
        return episode ? [episode] : []
      })
    : []

  return { anime_title, episodes }
}

function parseCharacter(value: unknown): AnimeCharacter | null {
  if (typeof value !== "object" || value === null) return null
  const character = value as Record<string, unknown>
  const id = asId(character.id)
  const titleId = asId(character.anime_title_id)
  const name = asText(character.character_name).trim()
  if (id === null || titleId === null || !name) return null
  return {
    id,
    character_name: name,
    image_url: asText(character.image_url),
    anime_title_id: titleId,
  }
}

function parseCatalogAnime(value: unknown): Anime | null {
  if (typeof value !== "object" || value === null) return null
  const anime = value as Record<string, unknown>
  const id = asId(anime.id)
  const name = asText(anime.anime_name).trim()
  if (id === null || !name) return null
  const airYear = asText(anime.airYear).trim()
  const episodes = asText(anime.num_episodes).trim()
  return {
    id,
    anime_name: name,
    anime_image: asText(anime.anime_image),
    airYear: airYear || null,
    num_episodes: episodes || "1",
    animeUrl: asText(anime.animeUrl),
  }
}

export async function getAnimeCharacters(id: number): Promise<AnimeCharacter[]> {
  const response = await fetch(`${CHARACTERS_URL}?id=${id}`, {
    headers: { accept: "application/json" },
  })

  if (!response.ok) {
    throw new Error(`Anime characters failed (${response.status})`)
  }

  const data: unknown = await response.json()
  if (!Array.isArray(data)) return []
  return data.flatMap((item) => {
    const character = parseCharacter(item)
    return character ? [character] : []
  })
}

export async function getRelatedAnime(id: number): Promise<Anime[]> {
  const response = await fetch(`${RELATED_URL}?id=${id}`, {
    headers: { accept: "application/json" },
  })

  if (!response.ok) {
    throw new Error(`Related anime failed (${response.status})`)
  }

  const data: unknown = await response.json()
  if (!Array.isArray(data)) return []

  const seen = new Set<number>()
  const related: Anime[] = []
  for (const item of data) {
    const anime = parseCatalogAnime(item)
    if (!anime || anime.id === id || seen.has(anime.id)) continue
    seen.add(anime.id)
    related.push(anime)
    if (related.length >= 20) break
  }
  return related
}
