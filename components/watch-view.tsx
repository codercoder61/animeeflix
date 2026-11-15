"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { useSearchParams } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import {
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GalleryVertical,
  Grid2x2,
  List,
  Play,
  Search,
} from "lucide-react"
import { cn } from "cn"
import { PosterRow } from "@/components/anime-catalog"
import { PosterImage } from "@/components/poster-image"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  progressForAnime,
  saveProgress,
  useBookmarks,
  watchHref,
  type EpisodeLanguage,
  type TitleKind,
} from "@/lib/bookmarks"
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  type Anime,
  type AnimeCharacter,
  type AnimeDetail,
  type AnimeEpisodes,
  youtubeTrailer,
} from "@/lib/anime"

async function fetchDetail(id: string): Promise<AnimeEpisodes> {
  const response = await fetch(`/api/anime/${encodeURIComponent(id)}`)

  if (!response.ok) {
    throw new Error("Anime detail failed")
  }

  return response.json() as Promise<AnimeEpisodes>
}

function WatchShell({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-7xl flex-col px-4 sm:px-6 lg:px-8",
        className
      )}
    >
      {children}
    </div>
  )
}

export function WatchView({ id }: { id: string }) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["anime-detail", id],
    queryFn: () => fetchDetail(id),
  })

  if (isPending) return <WatchViewFallback />

  if (isError || !data) {
    return (
      <WatchShell className="flex-1 py-10 sm:py-16">
        <Card className="mx-auto w-full max-w-lg shadow-md shadow-black/10">
          <CardHeader>
            <CardTitle>Could not load this title</CardTitle>
            <CardDescription>
              The catalog did not respond. Try again in a moment.
            </CardDescription>
          </CardHeader>
          <CardFooter className="border-0 bg-transparent">
            <Button type="button" onClick={() => refetch()}>
              Try again
            </Button>
          </CardFooter>
        </Card>
      </WatchShell>
    )
  }

  const anime = data.anime_title
  const malId = Number(anime.malId)
  const genres = (anime.genres ?? "")
    .split(",")
    .map((genre) => genre.trim())
    .filter(Boolean)

  return (
    <div className="flex w-full flex-1 flex-col overflow-x-clip">
      <Player
        animeId={anime.id}
        title={anime.anime_name}
        artwork={anime.anime_image}
        kind={anime.num_episodes === "1" ? "movie" : "series"}
        malId={Number.isInteger(malId) && malId > 0 ? malId : null}
        episodes={data.episodes}
      >
        <TitlePanel anime={anime} genres={genres} />
        <TitleExtras id={id} />
      </Player>
    </div>
  )
}

async function fetchCharacters(id: string): Promise<AnimeCharacter[]> {
  const response = await fetch(`/api/anime/${encodeURIComponent(id)}/characters`)
  if (!response.ok) throw new Error("Anime characters failed")
  const data: unknown = await response.json()
  return Array.isArray(data) ? (data as AnimeCharacter[]) : []
}

async function fetchRelated(id: string): Promise<Anime[]> {
  const response = await fetch(`/api/anime/${encodeURIComponent(id)}/related`)
  if (!response.ok) throw new Error("Related anime failed")
  const data: unknown = await response.json()
  return Array.isArray(data) ? (data as Anime[]) : []
}

function TitleExtras({ id }: { id: string }) {
  const characters = useQuery({
    queryKey: ["anime-characters", id],
    queryFn: () => fetchCharacters(id),
  })
  const related = useQuery({
    queryKey: ["anime-related", id],
    queryFn: () => fetchRelated(id),
  })

  const hasCharacters = (characters.data?.length ?? 0) > 0
  const hasRelated = (related.data?.length ?? 0) > 0
  const showCharacters = characters.isPending || hasCharacters
  const showRelated = related.isPending || hasRelated

  if (!showCharacters && !showRelated) return null

  return (
    <WatchShell className="flex flex-col gap-8 pb-12 sm:gap-10 sm:pb-16 lg:pb-20">
      {showCharacters ? (
        <CharactersRow
          items={characters.data ?? []}
          pending={characters.isPending}
        />
      ) : null}
      {showRelated ? (
        related.isPending ? (
          <RelatedSkeleton />
        ) : hasRelated ? (
          <PosterRow title="Related titles" items={related.data ?? []} />
        ) : null
      ) : null}
    </WatchShell>
  )
}

function CharactersRow({
  items,
  pending,
}: {
  items: AnimeCharacter[]
  pending: boolean
}) {
  return (
    <section className="flex min-w-0 flex-col gap-3 sm:gap-4">
      <div className="flex items-baseline gap-2">
        <h2 className="text-lg font-semibold tracking-tight sm:text-xl">
          Characters
        </h2>
        {!pending && items.length > 0 ? (
          <span className="text-xs tabular-nums text-muted-foreground">
            {items.length}
          </span>
        ) : null}
      </div>
      {pending ? (
        <div className="flex gap-3 overflow-hidden sm:gap-4">
          {Array.from({ length: 8 }, (_, item) => (
            <div key={item} className="flex w-20 shrink-0 flex-col items-center gap-2 sm:w-24">
              <Pulse className="aspect-square w-full rounded-full" />
              <Pulse className="h-3 w-16 rounded-md" />
            </div>
          ))}
        </div>
      ) : (
        <ul className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:thin] sm:gap-4">
          {items.map((character) => (
            <li
              key={character.id}
              className="flex w-20 shrink-0 flex-col items-center text-center sm:w-24"
            >
              <PosterImage
                compact
                src={character.image_url}
                alt=""
                className="aspect-square w-full rounded-full object-cover shadow-sm ring-1 ring-foreground/10"
              />
              <p className="mt-2 line-clamp-2 text-xs leading-snug font-medium sm:text-sm">
                {character.character_name}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function RelatedSkeleton() {
  return (
    <section className="flex min-w-0 flex-col gap-3 sm:gap-4">
      <Pulse className="h-6 w-36 rounded-md" />
      <div className="flex gap-3 overflow-hidden sm:gap-4">
        {Array.from({ length: 5 }, (_, item) => (
          <Pulse
            key={item}
            className="aspect-[2/3] w-[42%] shrink-0 rounded-lg sm:w-40 sm:rounded-xl md:w-44"
          />
        ))}
      </div>
    </section>
  )
}

function episodeRanges(count: number) {
  const size = 100
  const ranges: { start: number; end: number; label: string }[] = []
  for (let start = 0; start < count; start += size) {
    const end = Math.min(start + size, count)
    ranges.push({ start, end, label: `${start + 1} - ${end}` })
  }
  return ranges
}

function parseEpisodeParam(value: string | null, count: number) {
  const episode = Number(value)
  if (!Number.isInteger(episode) || episode < 1 || episode > count) return 0
  return episode - 1
}

function parseLanguageParam(value: string | null): EpisodeLanguage {
  return value === "dub" ? "dub" : "sub"
}

function syncWatchPath(
  animeId: number,
  episodeNumber: number,
  language: EpisodeLanguage
) {
  const path = watchHref(animeId, { episodeNumber, language })
  const current = `${window.location.pathname}${window.location.search}`
  if (current === path) return
  window.history.replaceState(window.history.state, "", path)
}

function initialWatch(
  animeId: number,
  epParam: string | null,
  langParam: string | null,
  count: number
) {
  if (epParam) {
    return {
      index: parseEpisodeParam(epParam, count),
      language: parseLanguageParam(langParam),
    }
  }
  const progress = progressForAnime(animeId)
  if (progress) {
    return {
      index: parseEpisodeParam(String(progress.episodeNumber), count),
      language: progress.language,
    }
  }
  return { index: 0, language: parseLanguageParam(langParam) }
}

function AmbientGlow({
  src,
  fallback,
  videoSrc,
}: {
  src: string
  fallback: string
  videoSrc?: string | null
}) {
  const [source, setSource] = useState(src)
  const [live, setLive] = useState(false)

  useEffect(() => {
    setSource(src)
  }, [src])

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setLive(Boolean(videoSrc) && !motion.matches)
    update()
    motion.addEventListener("change", update)
    return () => motion.removeEventListener("change", update)
  }, [videoSrc])

  if (!source && !live) return null

  return (
    <>
      <div aria-hidden className="player-ambient">
        {live && videoSrc ? (
          <iframe
            key={videoSrc}
            src={videoSrc}
            title=""
            tabIndex={-1}
            className="player-ambient-frame"
            allow="autoplay; encrypted-media"
          />
        ) : source ? (
          <img
            key={source}
            src={source}
            alt=""
            className="player-ambient-image"
            onError={() => {
              setSource(fallback && fallback !== source ? fallback : "")
            }}
          />
        ) : null}
      </div>
      {source ? (
        <div aria-hidden className="player-ambient-rim">
          <img
            key={source}
            src={source}
            alt=""
            className="player-ambient-rim-image"
          />
        </div>
      ) : null}
    </>
  )
}

function Player({
  animeId,
  title,
  artwork,
  kind,
  malId,
  episodes,
  children,
}: {
  animeId: number
  title: string
  artwork?: string | null
  kind: TitleKind
  malId: number | null
  episodes: AnimeEpisodes["episodes"]
  children?: ReactNode
}) {
  const searchParams = useSearchParams()
  const bookmarks = useBookmarks()
  const [selected, setSelected] = useState(
    () =>
      initialWatch(
        animeId,
        searchParams.get("ep"),
        searchParams.get("lang"),
        episodes.length
      ).index
  )
  const [language, setLanguage] = useState<EpisodeLanguage>(
    () =>
      initialWatch(
        animeId,
        searchParams.get("ep"),
        searchParams.get("lang"),
        episodes.length
      ).language
  )
  const [rangeIndex, setRangeIndex] = useState(() => {
    const index = initialWatch(
      animeId,
      searchParams.get("ep"),
      searchParams.get("lang"),
      episodes.length
    ).index
    const next = episodeRanges(episodes.length).findIndex(
      (item) => index >= item.start && index < item.end
    )
    return next >= 0 ? next : 0
  })
  const [layout, setLayout] = useState<"numbers" | "list" | "images">("numbers")
  const [query, setQuery] = useState("")
  const listRef = useRef<HTMLOListElement>(null)
  const ranges = episodeRanges(episodes.length)
  const epParam = searchParams.get("ep")
  const langParam = searchParams.get("lang")
  const titleBookmarked = bookmarks.has(animeId)
  const range = ranges[rangeIndex] ?? ranges[0]
  const visible = range
    ? episodes.slice(range.start, range.end).map((episode, offset) => ({
        episode,
        index: range.start + offset,
      }))
    : []
  const needle = query.trim().toLowerCase()
  const shown = needle
    ? episodes
        .map((episode, index) => ({ episode, index }))
        .filter(
          ({ episode, index }) =>
            String(index + 1).includes(needle) ||
            episode.name_episode.toLowerCase().includes(needle)
        )
    : visible
  const current = episodes[selected]
  const episodeNumber = selected + 1
  const src =
    malId && current
      ? `https://megaplay.buzz/stream/mal/${malId}/${episodeNumber}/${language}`
      : null
  function rememberProgress(
    index: number,
    option: EpisodeLanguage
  ) {
    const episode = episodes[index]
    if (!episode) return
    saveProgress({
      animeId,
      animeName: title,
      artwork: artwork?.trim() || "",
      episodeId: episode.id,
      episodeNumber: index + 1,
      episodeName: episode.name_episode,
      language: option,
      kind,
      image: episode.image_episode?.trim() || artwork?.trim() || "",
    })
  }

  function selectEpisode(index: number) {
    if (index < 0 || index >= episodes.length) return
    setSelected(index)
    setQuery("")
    const nextRange = ranges.findIndex(
      (item) => index >= item.start && index < item.end
    )
    if (nextRange >= 0) setRangeIndex(nextRange)
    syncWatchPath(animeId, index + 1, language)
    rememberProgress(index, language)
  }

  function selectLanguage(option: EpisodeLanguage) {
    setLanguage(option)
    syncWatchPath(animeId, selected + 1, option)
    rememberProgress(selected, option)
  }

  useEffect(() => {
    if (!epParam) return
    const nextIndex = parseEpisodeParam(epParam, episodes.length)
    const nextLanguage = parseLanguageParam(langParam)
    setSelected(nextIndex)
    setLanguage(nextLanguage)
    setQuery("")
    const nextRange = episodeRanges(episodes.length).findIndex(
      (item) => nextIndex >= item.start && nextIndex < item.end
    )
    if (nextRange >= 0) setRangeIndex(nextRange)
  }, [epParam, langParam, episodes.length])

  useEffect(() => {
    rememberProgress(selected, language)
    syncWatchPath(animeId, selected + 1, language)
    // Persist leftover episode once, then leave later changes to select handlers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animeId])

  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const item = list.querySelector<HTMLElement>("[data-selected]")
    if (!item) {
      list.scrollTop = 0
      return
    }
    const delta = item.getBoundingClientRect().top - list.getBoundingClientRect().top
    if (delta < 0) list.scrollTop += delta
    else if (delta + item.offsetHeight > list.clientHeight) {
      list.scrollTop += delta + item.offsetHeight - list.clientHeight
    }
  }, [selected, rangeIndex, layout])

  return (
    <>
      <WatchShell className="gap-4 pt-4 sm:gap-5 sm:pt-6 lg:gap-6 lg:pt-8">
        {src ? (
          <div className="relative isolate">
            <AmbientGlow
              src={current?.image_episode?.trim() || artwork?.trim() || ""}
              fallback={artwork?.trim() || ""}
              videoSrc={src}
            />
            <div className="relative aspect-video overflow-hidden rounded-xl bg-black shadow-lg shadow-black/25 ring-1 ring-foreground/10 sm:rounded-2xl">
              <iframe
                key={src}
                src={src}
                title={`${title} episode ${episodeNumber}`}
                className="h-full w-full"
                allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        ) : (
          <Card className="shadow-md shadow-black/10">
            <CardHeader>
              <CardTitle>Playback is unavailable</CardTitle>
              <CardDescription>
                This title has no episode that can be opened in the player.
              </CardDescription>
            </CardHeader>
          </Card>
        )}

        <div className="flex flex-col gap-3 rounded-xl bg-card px-3.5 py-3 shadow-md shadow-black/10 ring-1 ring-foreground/10 sm:rounded-2xl sm:px-5 sm:py-3.5 md:flex-row md:items-center md:gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                disabled={selected === 0}
                aria-label="Previous episode"
                onClick={() => selectEpisode(selected - 1)}
                className="inline-flex h-8 items-center gap-1 rounded-lg px-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40 sm:px-2"
              >
                <ChevronLeft className="size-4" />
                <span className="hidden sm:inline">Prev</span>
              </button>
              <button
                type="button"
                disabled={selected >= episodes.length - 1}
                aria-label="Next episode"
                onClick={() => selectEpisode(selected + 1)}
                className="inline-flex h-8 items-center gap-1 rounded-lg px-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40 sm:px-2"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="size-4" />
              </button>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                Now playing
              </p>
              <h2 className="truncate text-sm font-semibold sm:text-base">
                {current ? `${episodeNumber}. ${current.name_episode}` : title}
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-2 self-stretch md:self-auto">
            <button
              type="button"
              aria-pressed={titleBookmarked}
              aria-label={
                titleBookmarked
                  ? "Remove title bookmark"
                  : "Bookmark this title"
              }
              onClick={() => {
                bookmarks.toggle({
                  animeId,
                  animeName: title,
                  artwork: artwork?.trim() || "",
                  kind,
                })
                rememberProgress(selected, language)
              }}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2 text-sm font-medium transition-colors",
                titleBookmarked
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {titleBookmarked ? (
                <BookmarkCheck className="size-4 fill-current" />
              ) : (
                <Bookmark className="size-4" />
              )}
              <span className="hidden sm:inline">
                {titleBookmarked ? "Bookmarked" : "Bookmark"}
              </span>
            </button>
            <div className="inline-flex flex-1 rounded-full bg-muted p-1 md:flex-none">
              {(["sub", "dub"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => selectLanguage(option)}
                  className={cn(
                    "flex-1 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors md:flex-none md:py-1",
                    language === option
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {option === "sub" ? "Sub" : "Dub"}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-card p-3.5 shadow-md shadow-black/10 ring-1 ring-foreground/10 sm:rounded-2xl sm:p-5">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-baseline gap-2">
                <h3 className="text-base font-semibold tracking-tight">Episodes</h3>
                {episodes.length > 0 ? (
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {episodes.length}
                  </span>
                ) : null}
              </div>
              <div className="inline-flex shrink-0 rounded-lg bg-muted p-0.5">
                {(
                  [
                    ["numbers", "Numbers", Grid2x2],
                    ["list", "List", List],
                    ["images", "Images", GalleryVertical],
                  ] as const
                ).map(([value, label, Icon]) => (
                  <button
                    key={value}
                    type="button"
                    aria-label={label}
                    aria-pressed={layout === value}
                    onClick={() => setLayout(value)}
                    className={cn(
                      "grid size-8 place-items-center rounded-md transition-colors",
                      layout === value
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Icon className="size-3.5" />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex min-w-0 flex-col gap-2 md:flex-row md:items-center">
              {ranges.length > 1 ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant="outline"
                        size="lg"
                        className="w-full shrink-0 justify-between bg-muted px-3 md:w-auto"
                      />
                    }
                    aria-label="Episode range"
                  >
                    <span>{range?.label ?? "Episodes"}</span>
                    <ChevronDown className="size-4 text-muted-foreground" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-max min-w-[8.5rem]">
                    {ranges.map((item, index) => (
                      <DropdownMenuItem
                        key={item.label}
                        onClick={() => {
                          setRangeIndex(index)
                          setQuery("")
                        }}
                      >
                        {item.label}
                        {index === rangeIndex ? (
                          <Check className="ml-auto size-4" />
                        ) : null}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Filter episodes"
                  aria-label="Filter episodes"
                  className="h-9 w-full rounded-lg bg-muted pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              </div>
            </div>
          </div>

          {shown.length === 0 ? (
            <p className="px-1 py-10 text-center text-sm text-muted-foreground">
              {needle ? "No episodes match that filter." : "No episodes yet."}
            </p>
          ) : layout === "numbers" ? (
            <div className="mt-4 grid grid-cols-5 gap-1.5 sm:grid-cols-6 sm:gap-2 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12">
              {shown.map(({ episode, index }) => {
                const active = index === selected
                return (
                  <button
                    key={episode.id}
                    type="button"
                    title={episode.name_episode}
                    aria-label={`Episode ${index + 1}. ${episode.name_episode}`}
                    aria-current={active ? "true" : undefined}
                    onClick={() => selectEpisode(index)}
                    className={cn(
                      "h-9 rounded-lg px-1 text-sm font-medium tabular-nums transition-colors",
                      active
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "bg-muted text-foreground hover:bg-accent"
                    )}
                  >
                    {index + 1}
                  </button>
                )
              })}
            </div>
          ) : (
            <ol
              ref={listRef}
              className={cn(
                "mt-4 max-h-[28rem] overflow-y-auto sm:max-h-[32rem]",
                layout === "images"
                  ? "grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4"
                  : "divide-y divide-border/70"
              )}
            >
              {shown.map(({ episode, index }) => {
                const active = index === selected
                const thumb = episode.image_episode?.trim()
                if (layout === "images") {
                  return (
                    <li key={episode.id}>
                      <button
                        type="button"
                        aria-current={active ? "true" : undefined}
                        data-selected={active ? "true" : undefined}
                        onClick={() => selectEpisode(index)}
                        className={cn(
                          "relative block w-full overflow-hidden rounded-xl ring-1 ring-foreground/10 transition duration-200 hover:-translate-y-0.5 hover:shadow-md",
                          active ? "ring-2 ring-primary" : ""
                        )}
                      >
                        <PosterImage
                          compact
                          src={thumb}
                          className="aspect-video w-full object-cover"
                        />
                        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2.5 pt-6 pb-2 text-left">
                          <span className="text-[11px] font-semibold tracking-wide text-white uppercase">
                            EP {index + 1}
                          </span>
                        </span>
                      </button>
                    </li>
                  )
                }
                return (
                  <li key={episode.id}>
                    <button
                      type="button"
                      aria-current={active ? "true" : undefined}
                      data-selected={active ? "true" : undefined}
                      onClick={() => selectEpisode(index)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition-colors",
                        active ? "bg-primary/10" : "hover:bg-muted"
                      )}
                    >
                      {thumb ? (
                        <span className="relative shrink-0">
                          <PosterImage
                            compact
                            src={thumb}
                            className="aspect-video w-20 rounded-md object-cover sm:w-24"
                          />
                          <span className="absolute top-1 left-1 rounded bg-black/70 px-1 py-0.5 text-[10px] font-semibold text-white">
                            {index + 1}
                          </span>
                        </span>
                      ) : (
                        <span
                          className={cn(
                            "grid size-9 shrink-0 place-items-center rounded-md text-xs font-semibold tabular-nums",
                            active
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          {index + 1}
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "text-[11px] font-semibold tabular-nums",
                              active ? "text-primary" : "text-muted-foreground"
                            )}
                          >
                            EP {index + 1}
                          </span>
                          {active ? (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold tracking-wide text-primary uppercase">
                              <Play className="size-2.5 fill-current" />
                              Playing
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-0.5 block truncate text-sm">
                          {episode.name_episode}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          )}
        </div>
      </WatchShell>

      {children}
    </>
  )
}

function studioName(value: string | null | undefined) {
  const name = value?.trim()
  if (!name || /^(studio|unknown|n\/a|none|null|-)$/i.test(name)) return null
  return name
}

function WatchTrailer({ title, trailer }: { title: string; trailer: string }) {
  const [open, setOpen] = useState(false)
  const video = youtubeTrailer(trailer)
  if (!video) return null

  const src = `${video.embedUrl}&autoplay=1`

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            size="lg"
            className="mt-3 bg-background/80 sm:mt-4"
          />
        }
      >
        <Play className="size-3.5 fill-current" />
        Watch trailer
      </DialogTrigger>
      <DialogContent className="w-[calc(100%-1.5rem)] gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogHeader className="px-4 py-3 pr-12 text-left">
          <DialogTitle>Trailer</DialogTitle>
          <DialogDescription className="sr-only">
            {title} official trailer
          </DialogDescription>
        </DialogHeader>
        <div className="aspect-video bg-black">
          {open ? (
            <iframe
              src={src}
              title={`${title} trailer`}
              className="h-full w-full"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function TitlePanel({
  anime,
  genres,
}: {
  anime: AnimeDetail
  genres: string[]
}) {
  const studio = studioName(anime.studio)
  const details = [
    ["Format", anime.num_episodes === "1" ? "Film" : "Series"],
    anime.status ? ["Status", anime.status] : null,
    anime.num_episodes ? ["Episodes", anime.num_episodes] : null,
    anime.rating ? ["Rating", anime.rating] : null,
    anime.airYear ? ["Year", anime.airYear] : null,
    studio ? ["Studio", studio] : null,
  ].filter((item): item is [string, string] => item !== null)
  const isFilm = anime.num_episodes === "1"

  return (
    <section className="relative mt-8 sm:mt-10 lg:mt-12">
      <KeyArt src={anime.anime_image} />
      <WatchShell className="relative pt-6 pb-8 sm:pt-8 sm:pb-10 lg:pt-10">
        <div className="grid grid-cols-[5.75rem_minmax(0,1fr)] items-start gap-x-3.5 gap-y-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-6 sm:gap-y-5 md:grid-cols-[11.5rem_minmax(0,1fr)] md:gap-x-8 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <PosterImage
            src={anime.anime_image}
            alt=""
            className="aspect-[2/3] w-full rounded-xl object-cover shadow-lg shadow-black/20 ring-1 ring-foreground/10 sm:row-span-2 sm:rounded-2xl"
          />
          <div className="min-w-0 pt-0.5 sm:pt-1">
            <p className="text-[11px] font-medium tracking-wide text-primary uppercase sm:text-xs">
              {isFilm ? "Film" : "Series"}
            </p>
            <h1 className="mt-1 text-lg font-semibold tracking-tight text-balance sm:text-3xl lg:text-4xl">
              {anime.anime_name}
            </h1>
            {genres.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap gap-1.5 sm:mt-4">
                {genres.map((genre) => (
                  <Badge key={genre} variant="secondary">
                    {genre}
                  </Badge>
                ))}
              </div>
            ) : null}
            <WatchTrailer title={anime.anime_name} trailer={anime.trailer} />
          </div>
          <div className="col-span-2 min-w-0 sm:col-span-1">
            <TitleMeta synopsis={anime.synopsis} details={details} />
          </div>
        </div>
      </WatchShell>
    </section>
  )
}

function TitleMeta({
  synopsis,
  details,
}: {
  synopsis: string
  details: [string, string][]
}) {
  return (
    <>
      {synopsis.trim() ? <Synopsis text={synopsis} /> : null}
      {details.length > 0 ? (
        <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3.5 border-t border-border/70 pt-5 text-sm sm:mt-6 sm:grid-cols-3 sm:gap-x-8 sm:gap-y-4 sm:pt-6">
          {details.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs tracking-wide text-muted-foreground uppercase">
                {label}
              </dt>
              <dd className="mt-1 truncate font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </>
  )
}

function KeyArt({ src }: { src?: string | null }) {
  const [hidden, setHidden] = useState(false)
  if (hidden || !src?.trim()) return null

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-64 overflow-hidden sm:h-80 lg:h-96">
      <img
        src={src}
        alt=""
        className="h-full w-full scale-110 object-cover opacity-20 blur-3xl dark:opacity-30"
        onError={() => setHidden(true)}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-background/10 via-background/75 to-background" />
    </div>
  )
}

function Synopsis({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  const long = text.trim().length > 280

  return (
    <div className="mt-4 max-w-3xl sm:mt-6">
      <p
        className={cn(
          "text-sm leading-6 text-muted-foreground sm:leading-7",
          open || !long ? "" : "line-clamp-4"
        )}
      >
        {text}
      </p>
      {long ? (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="mt-2 text-sm font-medium text-primary"
        >
          {open ? "Show less" : "Show more"}
        </button>
      ) : null}
    </div>
  )
}

function Pulse({ className }: { className?: string }) {
  return <div className={cn("animate-pulse bg-muted", className)} />
}

export function WatchViewFallback() {
  return (
    <div className="flex w-full flex-1 flex-col">
      <WatchShell className="gap-4 pt-4 sm:gap-5 sm:pt-6 lg:gap-6 lg:pt-8">
        <Pulse className="aspect-video rounded-xl sm:rounded-2xl" />
        <Pulse className="h-[4.5rem] rounded-xl sm:h-16 sm:rounded-2xl" />
        <div className="rounded-xl bg-card p-3.5 ring-1 ring-foreground/10 sm:rounded-2xl sm:p-5">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <Pulse className="h-5 w-24 rounded-md" />
              <Pulse className="h-8 w-28 shrink-0 rounded-lg" />
            </div>
            <Pulse className="h-9 w-full rounded-lg" />
          </div>
          <div className="mt-4 grid grid-cols-5 gap-1.5 sm:grid-cols-6 sm:gap-2 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12">
            {Array.from({ length: 24 }, (_, item) => (
              <Pulse key={item} className="h-9 rounded-lg" />
            ))}
          </div>
        </div>
      </WatchShell>
      <WatchShell className="mt-8 pt-6 pb-8 sm:mt-10 sm:pt-8 sm:pb-10 lg:mt-12 lg:pt-10">
        <div className="grid grid-cols-[5.75rem_minmax(0,1fr)] items-start gap-x-3.5 gap-y-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-6 sm:gap-y-5 md:grid-cols-[11.5rem_minmax(0,1fr)] md:gap-x-8 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <Pulse className="aspect-[2/3] w-full rounded-xl sm:row-span-2 sm:rounded-2xl" />
          <div className="min-w-0 space-y-2.5 pt-1 sm:space-y-4">
            <Pulse className="h-3 w-14 rounded-md" />
            <Pulse className="h-7 w-3/4 max-w-md rounded-lg sm:h-10" />
            <div className="flex flex-wrap gap-1.5">
              <Pulse className="h-5 w-16 rounded-full" />
              <Pulse className="h-5 w-20 rounded-full" />
              <Pulse className="h-5 w-14 rounded-full" />
            </div>
          </div>
          <div className="col-span-2 space-y-3 sm:col-span-1">
            <Pulse className="h-4 w-full rounded-md" />
            <Pulse className="h-4 w-5/6 rounded-md" />
            <Pulse className="h-4 w-2/3 rounded-md" />
            <div className="grid grid-cols-2 gap-4 border-t pt-5 sm:grid-cols-3 sm:gap-6 sm:pt-6">
              <Pulse className="h-10 rounded-md" />
              <Pulse className="h-10 rounded-md" />
              <Pulse className="h-10 rounded-md" />
            </div>
          </div>
        </div>
      </WatchShell>
      <WatchShell className="flex flex-col gap-8 pb-12 sm:gap-10 sm:pb-16 lg:pb-20">
        <div className="flex min-w-0 flex-col gap-3 sm:gap-4">
          <Pulse className="h-6 w-28 rounded-md" />
          <div className="flex gap-3 overflow-hidden sm:gap-4">
            {Array.from({ length: 8 }, (_, item) => (
              <div key={item} className="flex w-20 shrink-0 flex-col items-center gap-2 sm:w-24">
                <Pulse className="aspect-square w-full rounded-full" />
                <Pulse className="h-3 w-16 rounded-md" />
              </div>
            ))}
          </div>
        </div>
        <RelatedSkeleton />
      </WatchShell>
    </div>
  )
}
