"use client"

import { Fragment, useMemo, useState } from "react"
import {
  Bookmark,
  Check,
  ChevronDown,
  Clapperboard,
  Search,
  X,
} from "lucide-react"
import { cn } from "cn"
import { PosterImage } from "@/components/poster-image"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  useBookmarks,
  watchHref,
  type LibraryItem,
} from "@/lib/bookmarks"

type LibraryFilter = "all" | "series" | "movie" | "sub" | "dub"

const LIBRARY_FILTERS: { value: LibraryFilter; label: string }[] = [
  { value: "all", label: "All titles" },
  { value: "series", label: "Series" },
  { value: "movie", label: "Movies" },
  { value: "sub", label: "Sub" },
  { value: "dub", label: "Dub" },
]

export function BookmarksLink({ active = false }: { active?: boolean }) {
  const { items } = useBookmarks()
  const count = items.length

  return (
    <a
      href="/bookmarks"
      aria-current={active ? "page" : undefined}
      aria-label={count === 0 ? "Bookmarks" : `Bookmarks, ${count} saved`}
      className={cn(
        buttonVariants({ variant: "outline", size: "icon" }),
        "relative",
        active ? "bg-muted text-foreground" : ""
      )}
    >
      <Bookmark className={active ? "fill-current" : undefined} />
      {count > 0 ? (
        <span className="absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </a>
  )
}

function matchesQuery(item: LibraryItem, needle: string) {
  if (item.animeName.toLowerCase().includes(needle)) return true
  const progress = item.progress
  if (!progress) return false
  return (
    progress.episodeName.toLowerCase().includes(needle) ||
    String(progress.episodeNumber).includes(needle) ||
    `ep ${progress.episodeNumber}`.includes(needle)
  )
}

function matchesLibraryFilter(item: LibraryItem, filter: LibraryFilter) {
  if (filter === "all") return true
  if (filter === "sub" || filter === "dub") return item.progress?.language === filter
  return item.kind === filter
}

export function BookmarksView() {
  const bookmarks = useBookmarks()
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<LibraryFilter>("all")
  const count = bookmarks.items.length
  const needle = query.trim().toLowerCase()
  const shown = useMemo(
    () =>
      bookmarks.items.filter(
        (item) =>
          matchesLibraryFilter(item, filter) &&
          (!needle || matchesQuery(item, needle))
      ),
    [bookmarks.items, filter, needle]
  )
  const shownCount = shown.length
  const filterLabel =
    LIBRARY_FILTERS.find((item) => item.value === filter)?.label ?? "All titles"
  const filtered = Boolean(needle) || filter !== "all"

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pt-8 pb-16 sm:px-6 sm:pt-12 sm:pb-20 lg:px-8 lg:pt-16">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-medium tracking-wide text-primary uppercase sm:text-xs">
            Saved on this device
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
            Bookmarks
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Open a title to continue from the episode you left.
          </p>
        </div>
        {bookmarks.ready && count > 0 ? (
          <div className="flex items-center gap-3">
            <p className="text-sm tabular-nums text-muted-foreground">
              {filtered
                ? `${shownCount} of ${count}`
                : `${count} title${count === 1 ? "" : "s"}`}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => bookmarks.clear()}
            >
              Clear all
            </Button>
          </div>
        ) : null}
      </header>

      {!bookmarks.ready ? (
        <BookmarksSkeleton />
      ) : count === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="mt-6 flex w-full max-w-xl min-w-0 flex-col gap-2 sm:mt-8 md:flex-row md:items-center">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full shrink-0 justify-between bg-muted px-3 md:w-auto"
                  />
                }
                aria-label="Filter bookmarks"
              >
                <span>{filterLabel}</span>
                <ChevronDown className="size-4 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-max min-w-[8.5rem]">
                {LIBRARY_FILTERS.map((item, index) => (
                  <Fragment key={item.value}>
                    {index === 3 ? <DropdownMenuSeparator /> : null}
                    <DropdownMenuItem onClick={() => setFilter(item.value)}>
                      {item.label}
                      {filter === item.value ? (
                        <Check className="ml-auto size-4" />
                      ) : null}
                    </DropdownMenuItem>
                  </Fragment>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter titles"
                aria-label="Filter titles"
                className="h-9 w-full rounded-lg bg-muted pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>
          </div>
          {shownCount === 0 ? (
            <p className="mt-10 text-center text-sm text-muted-foreground">
              No titles match that filter.
            </p>
          ) : (
            <ul className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 lg:gap-5">
              {shown.map((item) => (
                <li key={item.animeId}>
                  <AnimeBookmarkCard
                    item={item}
                    onRemove={() => bookmarks.remove(item.animeId)}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

function AnimeBookmarkCard({
  item,
  onRemove,
}: {
  item: LibraryItem
  onRemove: () => void
}) {
  const poster = item.artwork || item.progress?.image || ""
  const languageLabel =
    item.progress?.language === "dub" ? "Dub" : item.progress ? "Sub" : null
  const continueLabel = item.kind === "movie"
    ? ["Movie", languageLabel].filter(Boolean).join(" · ")
    : item.progress
      ? `EP ${item.progress.episodeNumber} · ${languageLabel} · ${item.progress.episodeName}`
      : "Start watching"

  return (
    <article className="relative">
      <a href={watchHref(item.animeId, item.progress)} className="group block pb-1">
        <div className="overflow-hidden rounded-lg bg-card shadow-md shadow-black/10 ring-1 ring-foreground/10 transition duration-200 group-hover:-translate-y-1 group-hover:shadow-xl sm:rounded-xl">
          <PosterImage
            src={poster}
            className="aspect-[2/3] w-full object-cover transition duration-300 group-hover:scale-105"
          />
        </div>
        <h2 className="mt-2.5 line-clamp-2 text-sm leading-snug font-medium">
          {item.animeName}
        </h2>
        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
          {continueLabel}
        </p>
      </a>
      <button
        type="button"
        aria-label={`Remove ${item.animeName} from bookmarks`}
        onClick={onRemove}
        className="absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-full bg-black/70 text-white shadow-sm ring-1 ring-white/15 transition-colors hover:bg-black/85"
      >
        <X className="size-3.5" />
      </button>
    </article>
  )
}

function EmptyState() {
  return (
    <div className="mx-auto mt-16 flex max-w-sm flex-col items-center px-4 text-center sm:mt-24">
      <span className="flex size-12 items-center justify-center rounded-full bg-card text-muted-foreground ring-1 ring-foreground/8">
        <Clapperboard className="size-5" aria-hidden="true" />
      </span>
      <p className="mt-4 text-base font-medium">No bookmarked titles</p>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
        Bookmark a series from the player. When you come back, it opens on the
        episode you left.
      </p>
      <a href="/" className={cn(buttonVariants(), "mt-5")}>
        Browse catalog
      </a>
    </div>
  )
}

function BookmarksSkeleton() {
  return (
    <ul className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 lg:gap-5">
      {Array.from({ length: 5 }, (_, item) => (
        <li key={item}>
          <div className="aspect-[2/3] animate-pulse rounded-lg bg-muted sm:rounded-xl" />
          <div className="mt-2.5 h-3.5 w-4/5 animate-pulse rounded bg-muted" />
          <div className="mt-1.5 h-3 w-2/3 animate-pulse rounded bg-muted" />
        </li>
      ))}
    </ul>
  )
}
