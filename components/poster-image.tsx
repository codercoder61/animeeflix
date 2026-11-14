"use client"

import { useState } from "react"
import { cn } from "cn"

export function PosterImage({
  src,
  alt = "",
  className,
  compact = false,
}: {
  src?: string | null
  alt?: string
  className?: string
  compact?: boolean
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const missing = !src?.trim() || failedSrc === src

  if (missing || !src) {
    return (
      <div
        role="img"
        aria-label="No image"
        className={cn(
          "flex items-center justify-center bg-muted text-muted-foreground",
          className
        )}
      >
        <span
          className={
            compact
              ? "px-1 text-center text-[9px] leading-tight font-medium tracking-wide uppercase"
              : "text-[11px] font-medium tracking-wide uppercase"
          }
        >
          No Image
        </span>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailedSrc(src)}
    />
  )
}
