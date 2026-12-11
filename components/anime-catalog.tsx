"use client"

import { useEffect, useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { ChevronLeft, ChevronRight, Clapperboard, Library, Search, Star } from "lucide-react"
import { Navigation } from "swiper/modules"
import { Swiper, SwiperSlide } from "swiper/react"
import { PosterImage } from "@/components/poster-image"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { type Anime } from "@/lib/anime"
import "swiper/css"
import "swiper/css/navigation"

async function fetchAnime(query: string): Promise<Anime[]> {
  const response = await fetch(`/api/anime?query=${encodeURIComponent(query)}`)

  if (!response.ok) {
    throw new Error("Anime search failed")
  }

  const data: unknown = await response.json()
  if (!Array.isArray(data)) return []
  return data as Anime[]
}

function episodeLabel(count: string) {
  return count === "1" ? "Movie" : `${count} episodes`
}

function isMovie(anime: Anime) {
  return anime.num_episodes === "1"
}

const catalogPool = [
  "one piece",
  "demon slayer",
  "my hero",
  "attack on titan",
  "bleach",
  "naruto",
  "spy x family",
  "death note",
  "fullmetal",
  "hunter",
]

function pickRandom(values: string[], count: number) {
  const copy = [...values]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1))
    ;[copy[index], copy[swap]] = [copy[swap], copy[index]]
  }
  return copy.slice(0, count)
}

function CatalogSearch({ query, movies }: { query?: string; movies?: boolean }) {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 pt-8 text-center sm:px-6 sm:pt-12 lg:max-w-4xl lg:px-8 lg:pt-16 xl:max-w-5xl xl:pt-20">
      <Badge variant="outline">AnimeFlix</Badge>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:mt-4 sm:text-4xl lg:text-5xl xl:text-6xl">
        Find a series for tonight
      </h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:mt-3 sm:max-w-2xl sm:text-base lg:text-lg">
        Search the catalog by title. When the box is empty, the row below is a
        fresh mix that changes every time you reload.
      </p>
      <form
        action="/"
        className="mt-5 flex w-full flex-col gap-2 sm:mt-7 sm:flex-row sm:items-stretch sm:gap-3 lg:mt-8"
      >
        {movies ? <input type="hidden" name="view" value="movies" /> : null}
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground sm:left-4 sm:size-5 lg:size-6" />
          <Input
            key={query}
            name="query"
            defaultValue={query}
            aria-label="Search anime"
            placeholder="Search titles, movies, or series"
            className="h-12 rounded-xl bg-card pr-4 pl-10 text-base shadow-sm md:text-base lg:h-14 lg:rounded-2xl lg:pl-12 lg:text-lg xl:h-16 xl:pl-14"
          />
        </div>
        <Button
          type="submit"
          className="h-12 w-full shrink-0 rounded-xl px-6 text-base sm:w-auto sm:px-7 lg:h-14 lg:rounded-2xl lg:px-8 lg:text-lg xl:h-16 xl:px-10"
        >
          Search
        </Button>
      </form>
    </section>
  )
}

const highlights = [
  { value: "9,8K+", label: "Series", detail: "In the catalog", icon: Library },
  { value: "160K+", label: "Episodes", detail: "Ready to watch", icon: Clapperboard },
  { value: "4.8", label: "Rating", detail: "Average score", icon: Star },
]

function CatalogHighlights() {
  return (
    <section className="mx-auto grid w-full max-w-7xl grid-cols-3 gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
      {highlights.map((item) => (
        <article
          key={item.label}
          className="flex flex-col items-center rounded-xl border bg-card px-2 py-3.5 text-center shadow-sm shadow-black/5 sm:rounded-2xl sm:px-5 sm:py-6"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary sm:size-10">
            <item.icon className="size-4 sm:size-5" aria-hidden="true" />
          </span>
          <p className="mt-2 text-xl font-semibold tracking-tight sm:mt-3 sm:text-3xl">
            {item.value}
          </p>
          <p className="mt-0.5 text-xs font-medium sm:mt-1 sm:text-sm">{item.label}</p>
          <p className="mt-0.5 hidden text-xs text-muted-foreground sm:block">
            {item.detail}
          </p>
        </article>
      ))}
    </section>
  )
}

export function PosterRow({ title, items }: { title: string; items: Anime[] }) {
  const previous = useRef<HTMLButtonElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const [navigationReady, setNavigationReady] = useState(false)

  useEffect(() => {
    setNavigationReady(true)
  }, [])

  return (
    <section className="flex min-w-0 flex-col gap-3 overflow-hidden sm:gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight sm:text-xl">{title}</h2>
        {items.length > 2 ? (
          <div className="flex gap-1.5 sm:gap-2">
            <Button
              ref={previous}
              type="button"
              variant="outline"
              size="icon"
              className="poster-nav size-8 rounded-full bg-card shadow-sm sm:size-9"
              aria-label={`Previous ${title}`}
            >
              <ChevronLeft />
            </Button>
            <Button
              ref={next}
              type="button"
              variant="outline"
              size="icon"
              className="poster-nav size-8 rounded-full bg-card shadow-sm sm:size-9"
              aria-label={`Next ${title}`}
            >
              <ChevronRight />
            </Button>
          </div>
        ) : null}
      </div>
      <Swiper
        className="poster-swiper"
        modules={[Navigation]}
        navigation={
          navigationReady
            ? { prevEl: previous.current, nextEl: next.current }
            : false
        }
        spaceBetween={12}
        slidesPerView={2.15}
        breakpoints={{
          480: { slidesPerView: 2.4, spaceBetween: 14 },
          640: { slidesPerView: 3.2, spaceBetween: 16 },
          1024: { slidesPerView: 5, spaceBetween: 18 },
        }}
      >
        {items.map((anime) => (
          <SwiperSlide key={anime.id}>
            <a href={`/watch/${anime.id}`} className="group block pb-1">
              <div className="overflow-hidden rounded-lg bg-card shadow-md shadow-black/10 ring-1 ring-foreground/10 transition duration-200 group-hover:-translate-y-1 group-hover:shadow-xl sm:rounded-xl">
                <PosterImage
                  src={anime.anime_image}
                  className="aspect-[2/3] w-full object-cover transition duration-300 group-hover:scale-105"
                />
              </div>
              <p className="mt-2.5 line-clamp-2 text-sm leading-snug font-medium">
                {anime.anime_name}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {anime.airYear ? `${anime.airYear} · ` : ""}
                {episodeLabel(anime.num_episodes)}
              </p>
            </a>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  )
}

function HomeCatalog({ view }: { view: "all" | "movies" }) {
  const [picks, setPicks] = useState<string[] | null>(null)

  useEffect(() => {
    setPicks(pickRandom(catalogPool, 2))
  }, [])

  const mix = useQuery({
    queryKey: ["home-mix", picks],
    enabled: picks !== null,
    queryFn: async () => {
      const batches = await Promise.all((picks ?? []).map((query) => fetchAnime(query)))
      return batches
        .flat()
        .filter((item, index, list) => list.findIndex((other) => other.id === item.id) === index)
        .sort(() => Math.random() - 0.5)
    },
  })

  const items = (mix.data ?? []).filter((item) => (view === "movies" ? isMovie(item) : true))
  const isPending = picks === null || mix.isPending
  const isError = mix.isError

  return (
    <div className="flex flex-1 flex-col gap-8 pb-12 sm:gap-10 sm:pb-16 lg:gap-12">
      <CatalogSearch movies={view === "movies"} />
      <CatalogHighlights />
      <div
        id="browse"
        className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-4 overflow-hidden px-4 sm:px-6 lg:px-8"
      >
        {isPending ? (
          <PosterSkeletonRow title="Fresh mix" />
        ) : isError ? (
          <Card className="shadow-md shadow-black/10">
            <CardHeader>
              <CardTitle>Could not load the home catalog</CardTitle>
              <CardDescription>The catalog did not respond. Reload and try again.</CardDescription>
            </CardHeader>
          </Card>
        ) : items.length > 0 ? (
          <PosterRow title="Fresh mix" items={items} />
        ) : null}
      </div>
    </div>
  )
}

export function AnimeCatalog({
  query,
  view = "all",
}: {
  query: string
  view?: "all" | "movies"
}) {
  const trimmed = query.trim()
  const { data: anime = [], isPending, isError, refetch } = useQuery({
    queryKey: ["anime", trimmed],
    queryFn: () => fetchAnime(trimmed),
    enabled: trimmed.length > 0,
  })

  const visible = view === "movies" ? anime.filter(isMovie) : anime
  const series = visible.filter((item) => !isMovie(item))
  const films = visible.filter(isMovie)

  if (!trimmed) {
    return <HomeCatalog view={view} />
  }

  return (
    <div className="flex flex-1 flex-col gap-8 pb-12 sm:gap-10 sm:pb-16">
      <CatalogSearch query={trimmed} movies={view === "movies"} />
      <div
        id="browse"
        className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-8 overflow-hidden px-4 sm:gap-10 sm:px-6 lg:px-8"
      >
        <div className="flex items-end justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase sm:text-sm">
              Results
            </h2>
            <p className="mt-1 truncate text-xl font-semibold tracking-tight capitalize sm:text-2xl">
              {trimmed}
            </p>
          </div>
          {!isPending && !isError ? (
            <Badge variant="outline" className="shrink-0">
              {visible.length} titles
            </Badge>
          ) : null}
        </div>

        {isPending ? (
          <PosterSkeletonRow />
        ) : isError ? (
          <Card className="shadow-md shadow-black/10">
            <CardHeader>
              <CardTitle>Could not load titles</CardTitle>
              <CardDescription>
                The catalog did not respond. Try the search again in a moment.
              </CardDescription>
            </CardHeader>
            <CardFooter className="border-0 bg-transparent">
              <Button type="button" onClick={() => refetch()}>
                Try again
              </Button>
            </CardFooter>
          </Card>
        ) : visible.length === 0 ? (
          <Card className="shadow-md shadow-black/10">
            <CardHeader>
              <CardTitle>No titles found</CardTitle>
              <CardDescription>
                Nothing matched “{trimmed}”
                {view === "movies" ? " in movies" : ""}. Try another title.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="flex flex-col gap-8 sm:gap-10">
            {series.length > 0 ? <PosterRow title="Series" items={series} /> : null}
            {films.length > 0 ? <PosterRow title="Films" items={films} /> : null}
          </div>
        )}
      </div>
    </div>
  )
}

function PosterSkeletonRow({ title }: { title?: string }) {
  return (
    <section className="flex min-w-0 flex-col gap-3 overflow-hidden sm:gap-4">
      <div className="flex items-center justify-between gap-3">
        {title ? (
          <h2 className="text-lg font-semibold tracking-tight sm:text-xl">{title}</h2>
        ) : (
          <div className="h-6 w-28 animate-pulse rounded-md bg-muted sm:h-7 sm:w-36" />
        )}
        <div className="flex gap-1.5 sm:gap-2">
          <div className="size-8 animate-pulse rounded-full bg-muted sm:size-9" />
          <div className="size-8 animate-pulse rounded-full bg-muted sm:size-9" />
        </div>
      </div>
      <div className="flex gap-3 overflow-hidden sm:gap-4">
        {Array.from({ length: 5 }, (_, item) => (
          <div
            key={item}
            className="w-[42%] shrink-0 sm:w-40 md:w-44"
          >
            <div className="aspect-[2/3] animate-pulse rounded-lg bg-muted sm:rounded-xl" />
            <div className="mt-2.5 space-y-1.5">
              <div className="h-3.5 w-4/5 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function CatalogSearchSkeleton() {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 pt-8 text-center sm:px-6 sm:pt-12 lg:max-w-4xl lg:px-8 lg:pt-16 xl:max-w-5xl xl:pt-20">
      <div className="h-6 w-24 animate-pulse rounded-full bg-muted" />
      <div className="mt-3 h-9 w-72 max-w-full animate-pulse rounded-lg bg-muted sm:mt-4 sm:h-11 sm:w-[28rem] lg:h-12 xl:h-14" />
      <div className="mt-3 h-4 w-full max-w-md animate-pulse rounded bg-muted sm:mt-4 sm:h-5 lg:max-w-xl" />
      <div className="mt-2 h-4 w-2/3 max-w-sm animate-pulse rounded bg-muted" />
      <div className="mt-5 flex w-full flex-col gap-2 sm:mt-7 sm:flex-row sm:gap-3 lg:mt-8">
        <div className="h-12 min-w-0 flex-1 animate-pulse rounded-xl bg-muted lg:h-14 lg:rounded-2xl xl:h-16" />
        <div className="h-12 w-full animate-pulse rounded-xl bg-muted sm:w-28 lg:h-14 lg:w-32 lg:rounded-2xl xl:h-16 xl:w-36" />
      </div>
    </section>
  )
}

function CatalogHighlightsSkeleton() {
  return (
    <section className="mx-auto grid w-full max-w-7xl grid-cols-3 gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
      {Array.from({ length: 3 }, (_, item) => (
        <div
          key={item}
          className="flex flex-col items-center rounded-xl border bg-card px-2 py-3.5 shadow-sm shadow-black/5 sm:rounded-2xl sm:px-5 sm:py-6"
        >
          <div className="size-8 animate-pulse rounded-full bg-muted sm:size-10" />
          <div className="mt-2 h-6 w-12 animate-pulse rounded-md bg-muted sm:mt-3 sm:h-8 sm:w-16" />
          <div className="mt-1.5 h-3 w-14 animate-pulse rounded bg-muted sm:h-4 sm:w-16" />
          <div className="mt-1.5 hidden h-3 w-20 animate-pulse rounded bg-muted sm:block" />
        </div>
      ))}
    </section>
  )
}

export function AnimeCatalogFallback() {
  return (
    <div className="flex flex-1 flex-col gap-8 pb-12 sm:gap-10 sm:pb-16 lg:gap-12">
      <CatalogSearchSkeleton />
      <CatalogHighlightsSkeleton />
      <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-4 overflow-hidden px-4 sm:px-6 lg:px-8">
        <PosterSkeletonRow title="Fresh mix" />
      </div>
    </div>
  )
}
