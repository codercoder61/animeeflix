"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { cn } from "cn"
import { BookmarksLink } from "@/components/bookmarks-view"
import { BrandMark } from "@/components/brand-mark"
import { ModeToggle } from "@/components/mode-toggle"
import { SearchDialog } from "@/components/search-dialog"

export function SiteHeaderFallback() {
  return <HeaderShell onWatch={false} />
}

export function SiteHeader() {
  const pathname = usePathname()
  const onWatch = pathname.startsWith("/watch")

  return (
    <HeaderShell
      onWatch={onWatch}
      pathname={pathname}
      bookmarksActive={pathname === "/bookmarks"}
    />
  )
}

function HeaderShell({
  onWatch,
  pathname = "",
  bookmarksActive = false,
}: {
  onWatch: boolean
  pathname?: string
  bookmarksActive?: boolean
}) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8)
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [pathname])

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow,backdrop-filter] duration-200",
        scrolled
          ? "border-border bg-card/90 shadow-sm backdrop-blur-md"
          : "border-transparent bg-transparent"
      )}
    >
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
        <a
          href="/"
          className="flex shrink-0 items-center gap-2 text-base font-semibold tracking-tight sm:text-lg"
        >
          <BrandMark className="size-7 sm:size-8" />
          <span>
            Anime<span className="text-primary">Flix</span>
          </span>
        </a>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <BookmarksLink active={bookmarksActive} />
          {onWatch ? <SearchDialog /> : null}
          <ModeToggle />
        </div>
      </div>
    </header>
  )
}
