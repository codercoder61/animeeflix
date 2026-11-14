"use client"

import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Clapperboard, LoaderCircle, Search, X } from "lucide-react"
import { PosterImage } from "@/components/poster-image"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { type Anime } from "@/lib/anime"

async function fetchAnime(query: string): Promise<Anime[]> {
  const response = await fetch(`/api/anime?query=${encodeURIComponent(query)}`)
  if (!response.ok) throw new Error("Anime search failed")
  const data: unknown = await response.json()
  return Array.isArray(data) ? (data as Anime[]) : []
}

function episodeMeta(anime: Anime) {
  const kind = anime.num_episodes === "1" ? "Movie" : `${anime.num_episodes} episodes`
  return anime.airYear ? `${anime.airYear} · ${kind}` : kind
}

export function SearchDialog() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState("")
  const [query, setQuery] = useState("")

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => setQuery(value.trim()), 280)
    return () => window.clearTimeout(timer)
  }, [value, open])

  useEffect(() => {
    if (open) return
    setValue("")
    setQuery("")
  }, [open])

  const { data = [], isFetching, isError } = useQuery({
    queryKey: ["anime", query],
    queryFn: () => fetchAnime(query),
    enabled: open && query.length > 0,
  })

  const showCount = query.length > 0 && !isError && !(isFetching && data.length === 0)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button variant="outline" size="icon" aria-label="Search anime" />}
      >
        <Search />
      </DialogTrigger>
      <DialogContent className="gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-lg">
        <div className="space-y-4 px-4 pt-5 pb-4 sm:px-5 sm:pt-6">
          <DialogHeader className="gap-1.5 pr-8 text-left">
            <DialogTitle className="text-xl font-semibold tracking-tight">
              Search
            </DialogTitle>
            <DialogDescription>
              Find a series or film and open it to watch.
            </DialogDescription>
          </DialogHeader>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={value}
              onChange={(event) => setValue(event.target.value)}
              autoFocus
              aria-label="Search anime"
              placeholder="Search titles, movies, or series"
              className="h-11 bg-muted/60 pr-10 pl-9 shadow-none"
            />
            {value ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setValue("")
                  setQuery("")
                }}
                className="absolute top-1/2 right-2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="border-t bg-muted/30">
          <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-1 sm:px-5">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {query.length === 0
                ? "Results"
                : isFetching && data.length === 0
                  ? "Searching"
                  : isError
                    ? "Error"
                    : data.length === 0
                      ? "No matches"
                      : "Results"}
            </p>
            {showCount ? (
              <p className="text-xs tabular-nums text-muted-foreground">
                {isFetching ? (
                  <span className="inline-flex items-center gap-1">
                    <LoaderCircle className="size-3 animate-spin" aria-hidden="true" />
                    Updating
                  </span>
                ) : (
                  `${data.length} title${data.length === 1 ? "" : "s"}`
                )}
              </p>
            ) : null}
          </div>

          <div className="max-h-[min(22rem,50vh)] overflow-y-auto overscroll-contain px-3 pb-3 [scrollbar-width:thin] sm:max-h-[min(26rem,55vh)] sm:px-4 sm:pb-4">
            {query.length === 0 ? (
              <EmptyState
                icon={Search}
                title="Start typing a title"
                detail="Results show up here as you type."
              />
            ) : isFetching && data.length === 0 ? (
              <ul className="flex flex-col gap-2 pt-1">
                {Array.from({ length: 4 }, (_, item) => (
                  <li
                    key={item}
                    className="flex items-center gap-3 rounded-xl bg-card/80 px-2.5 py-2.5 ring-1 ring-foreground/5"
                  >
                    <div className="aspect-[2/3] w-12 shrink-0 animate-pulse rounded-lg bg-muted" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="h-3.5 w-3/4 animate-pulse rounded bg-muted" />
                      <div className="h-3 w-2/5 animate-pulse rounded bg-muted" />
                    </div>
                  </li>
                ))}
              </ul>
            ) : isError ? (
              <EmptyState
                icon={Clapperboard}
                title="Could not search"
                detail="The catalog did not respond. Try again in a moment."
              />
            ) : data.length === 0 ? (
              <EmptyState
                icon={Search}
                title="Nothing found"
                detail={`No titles matched “${query}”.`}
              />
            ) : (
              <ul className="flex flex-col gap-2 pt-1">
                {data.map((anime) => (
                  <li key={anime.id}>
                    <a
                      href={`/watch/${anime.id}`}
                      className="flex items-center gap-3 rounded-xl bg-card px-2.5 py-2.5 ring-1 ring-foreground/8 transition-colors hover:bg-accent hover:ring-foreground/12"
                    >
                      <PosterImage
                        compact
                        src={anime.anime_image}
                        className="aspect-[2/3] w-12 shrink-0 rounded-lg object-cover shadow-sm ring-1 ring-foreground/10"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-sm leading-snug font-medium">
                          {anime.anime_name}
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {episodeMeta(anime)}
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function EmptyState({
  icon: Icon,
  title,
  detail,
}: {
  icon: typeof Search
  title: string
  detail: string
}) {
  return (
    <div className="flex flex-col items-center px-4 py-9 text-center sm:py-11">
      <span className="flex size-10 items-center justify-center rounded-full bg-card text-muted-foreground ring-1 ring-foreground/8">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <p className="mt-3 text-sm font-medium">{title}</p>
      <p className="mt-1 max-w-[16rem] text-sm leading-relaxed text-muted-foreground">
        {detail}
      </p>
    </div>
  )
}
