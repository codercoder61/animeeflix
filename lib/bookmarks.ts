"use client"

import { useEffect, useMemo, useState, useSyncExternalStore } from "react"

const BOOKMARKS_KEY = "animeflix:title-bookmarks"
const PROGRESS_KEY = "animeflix:watch-progress"
const LEGACY_KEY = "animeflix:episode-bookmarks"
const CHANGE_EVENT = "animeflix:library-change"
const MAX_BOOKMARKS = 80
const MAX_PROGRESS = 200

export type EpisodeLanguage = "sub" | "dub"
export type TitleKind = "series" | "movie"

export type WatchProgress = {
  animeId: number
  animeName: string
  artwork: string
  episodeId: number
  episodeNumber: number
  episodeName: string
  language: EpisodeLanguage
  kind: TitleKind | null
  image: string
  updatedAt: number
}

export type TitleBookmark = {
  animeId: number
  animeName: string
  artwork: string
  kind: TitleKind | null
  savedAt: number
}

export type TitleBookmarkInput = Omit<TitleBookmark, "savedAt">
export type WatchProgressInput = Omit<WatchProgress, "updatedAt">

export type LibraryItem = TitleBookmark & {
  kind: TitleKind | null
  progress: WatchProgress | null
}

function asPositiveInt(value: unknown): number | null {
  const id = typeof value === "number" ? value : Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

function parseLanguage(value: unknown): EpisodeLanguage {
  return value === "dub" ? "dub" : "sub"
}

function parseKind(value: unknown): TitleKind | null {
  if (value === "movie" || value === "film") return "movie"
  if (value === "series") return "series"
  return null
}

function resolveKind(
  kind: TitleKind | null | undefined,
  extra?: TitleKind | null,
  episodeNumber?: number
): TitleKind | null {
  return kind ?? extra ?? (episodeNumber && episodeNumber > 1 ? "series" : null)
}

function parseTitleBookmark(value: unknown): TitleBookmark | null {
  if (typeof value !== "object" || value === null) return null
  const item = value as Record<string, unknown>
  const animeId = asPositiveInt(item.animeId)
  const animeName = asText(item.animeName)
  if (!animeId || !animeName) return null
  return {
    animeId,
    animeName,
    artwork: asText(item.artwork) || asText(item.image),
    kind: parseKind(item.kind),
    savedAt: asPositiveInt(item.savedAt) ?? Date.now(),
  }
}

function parseProgress(value: unknown): WatchProgress | null {
  if (typeof value !== "object" || value === null) return null
  const item = value as Record<string, unknown>
  const animeId = asPositiveInt(item.animeId)
  const episodeId = asPositiveInt(item.episodeId)
  const episodeNumber = asPositiveInt(item.episodeNumber)
  const episodeName = asText(item.episodeName)
  const animeName = asText(item.animeName)
  if (!animeId || !episodeId || !episodeNumber || !episodeName || !animeName) {
    return null
  }
  return {
    animeId,
    episodeId,
    episodeNumber,
    episodeName,
    animeName,
    artwork: asText(item.artwork),
    image: asText(item.image),
    language: parseLanguage(item.language),
    kind: parseKind(item.kind),
    updatedAt:
      asPositiveInt(item.updatedAt) ??
      asPositiveInt(item.savedAt) ??
      Date.now(),
  }
}

function parseList<T>(
  raw: string | null,
  parse: (value: unknown) => T | null,
  keyOf: (item: T) => number,
  limit: number
): T[] {
  if (!raw) return []
  try {
    const data: unknown = JSON.parse(raw)
    if (!Array.isArray(data)) return []
    const seen = new Set<number>()
    const items: T[] = []
    for (const entry of data) {
      const item = parse(entry)
      if (!item) continue
      const key = keyOf(item)
      if (seen.has(key)) continue
      seen.add(key)
      items.push(item)
      if (items.length >= limit) break
    }
    return items
  } catch {
    return []
  }
}

function emitChange() {
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    return
  }
  emitChange()
}

let migrated = false

function ensureMigrated() {
  if (migrated || typeof window === "undefined") return
  migrated = true
  let legacyRaw: string | null = null
  try {
    legacyRaw = window.localStorage.getItem(LEGACY_KEY)
  } catch {
    return
  }
  if (!legacyRaw) return

  const legacy = parseList(
    legacyRaw,
    parseProgress,
    (item) => item.animeId,
    MAX_PROGRESS
  )
  if (legacy.length > 0) {
    const bookmarks = readBookmarks().slice()
    const progress = readProgress().slice()
    const bookmarked = new Set(bookmarks.map((item) => item.animeId))
    const tracked = new Set(progress.map((item) => item.animeId))

    for (const item of legacy) {
      if (!tracked.has(item.animeId)) {
        tracked.add(item.animeId)
        progress.push(item)
      }
      if (!bookmarked.has(item.animeId)) {
        bookmarked.add(item.animeId)
        bookmarks.push({
          animeId: item.animeId,
          animeName: item.animeName,
          artwork: item.artwork || item.image,
          kind: resolveKind(item.kind, null, item.episodeNumber),
          savedAt: item.updatedAt,
        })
      }
    }

    try {
      window.localStorage.setItem(
        BOOKMARKS_KEY,
        JSON.stringify(bookmarks.slice(0, MAX_BOOKMARKS))
      )
      window.localStorage.setItem(
        PROGRESS_KEY,
        JSON.stringify(progress.slice(0, MAX_PROGRESS))
      )
      window.localStorage.removeItem(LEGACY_KEY)
    } catch {
      return
    }
  } else {
    try {
      window.localStorage.removeItem(LEGACY_KEY)
    } catch {
      return
    }
  }
}

function readBookmarks(): TitleBookmark[] {
  ensureMigrated()
  if (typeof window === "undefined") return []
  return parseList(
    window.localStorage.getItem(BOOKMARKS_KEY),
    parseTitleBookmark,
    (item) => item.animeId,
    MAX_BOOKMARKS
  )
}

function readProgress(): WatchProgress[] {
  ensureMigrated()
  if (typeof window === "undefined") return []
  return parseList(
    window.localStorage.getItem(PROGRESS_KEY),
    parseProgress,
    (item) => item.animeId,
    MAX_PROGRESS
  )
}

function writeBookmarks(items: TitleBookmark[]) {
  writeJson(BOOKMARKS_KEY, items.slice(0, MAX_BOOKMARKS))
}

function writeProgress(items: WatchProgress[]) {
  writeJson(PROGRESS_KEY, items.slice(0, MAX_PROGRESS))
}

export function watchHref(
  animeId: number,
  progress?: Pick<WatchProgress, "episodeNumber" | "language"> | null
) {
  if (!progress) return `/watch/${animeId}`
  const params = new URLSearchParams()
  params.set("ep", String(progress.episodeNumber))
  if (progress.language === "dub") params.set("lang", "dub")
  return `/watch/${animeId}?${params}`
}

export function bookmarkHref(
  bookmark: Pick<WatchProgress, "animeId" | "episodeNumber" | "language">
) {
  return watchHref(bookmark.animeId, bookmark)
}

export function progressForAnime(animeId: number): WatchProgress | null {
  if (typeof window === "undefined") return null
  return readProgress().find((item) => item.animeId === animeId) ?? null
}

export function saveProgress(input: WatchProgressInput) {
  const next = readProgress().filter((item) => item.animeId !== input.animeId)
  next.unshift({ ...input, updatedAt: Date.now() })
  writeProgress(next)

  const bookmarks = readBookmarks()
  const index = bookmarks.findIndex((item) => item.animeId === input.animeId)
  if (index < 0) return
  const current = bookmarks[index]
  if (!current) return
  bookmarks.splice(index, 1)
  bookmarks.unshift({
    ...current,
    animeName: input.animeName || current.animeName,
    artwork: input.artwork || current.artwork,
    kind: resolveKind(input.kind, current.kind, input.episodeNumber),
  })
  writeBookmarks(bookmarks)
}

export function upsertBookmark(input: TitleBookmarkInput) {
  const next = readBookmarks().filter((item) => item.animeId !== input.animeId)
  next.unshift({ ...input, savedAt: Date.now() })
  writeBookmarks(next)
}

export function removeBookmark(animeId: number) {
  writeBookmarks(readBookmarks().filter((item) => item.animeId !== animeId))
}

export function clearBookmarks() {
  writeBookmarks([])
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener("storage", onChange)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener("storage", onChange)
  }
}

function getSnapshot() {
  try {
    ensureMigrated()
    return `${window.localStorage.getItem(BOOKMARKS_KEY)}\0${window.localStorage.getItem(PROGRESS_KEY)}`
  } catch {
    return null
  }
}

function getServerSnapshot() {
  return null
}

function joinLibrary(
  bookmarks: TitleBookmark[],
  progress: WatchProgress[]
): LibraryItem[] {
  const byAnime = new Map(progress.map((item) => [item.animeId, item]))
  return bookmarks.map((bookmark) => {
    const progress = byAnime.get(bookmark.animeId) ?? null
    return {
      ...bookmark,
      artwork:
        bookmark.artwork || progress?.artwork || progress?.image || "",
      kind: resolveKind(bookmark.kind, progress?.kind, progress?.episodeNumber),
      progress,
    }
  })
}

export function useBookmarks() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    setReady(true)
  }, [])
  const { bookmarks, progress } = useMemo(() => {
    if (!ready || !raw) return { bookmarks: [], progress: [] }
    const [bookmarkRaw, progressRaw] = raw.split("\0")
    return {
      bookmarks: parseList(
        bookmarkRaw === "null" ? null : bookmarkRaw,
        parseTitleBookmark,
        (item) => item.animeId,
        MAX_BOOKMARKS
      ),
      progress: parseList(
        progressRaw === "null" ? null : progressRaw,
        parseProgress,
        (item) => item.animeId,
        MAX_PROGRESS
      ),
    }
  }, [raw, ready])
  const items = useMemo(
    () => joinLibrary(bookmarks, progress),
    [bookmarks, progress]
  )

  return {
    items,
    ready,
    has(animeId: number) {
      return bookmarks.some((item) => item.animeId === animeId)
    },
    progressFor(animeId: number) {
      return progress.find((item) => item.animeId === animeId) ?? null
    },
    add(input: TitleBookmarkInput) {
      upsertBookmark(input)
    },
    remove(animeId: number) {
      removeBookmark(animeId)
    },
    toggle(input: TitleBookmarkInput) {
      if (bookmarks.some((item) => item.animeId === input.animeId)) {
        removeBookmark(input.animeId)
        return false
      }
      upsertBookmark(input)
      return true
    },
    saveProgress(input: WatchProgressInput) {
      saveProgress(input)
    },
    clear() {
      clearBookmarks()
    },
  }
}
