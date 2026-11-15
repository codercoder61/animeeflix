import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ImageResponse } from "next/og"
import { siteName } from "@/lib/site"

export const ogSize = { width: 1200, height: 630 }
export const ogContentType = "image/png"

const logoSrc = `data:image/png;base64,${(
  await readFile(join(process.cwd(), "app/icon.png"))
).toString("base64")}`

function clip(value: string, max: number) {
  if (value.length <= max) return value
  const sliced = value.slice(0, max - 1)
  const boundary = sliced.lastIndexOf(" ")
  const trimmed = (boundary > 24 ? sliced.slice(0, boundary) : sliced).trimEnd()
  return `${trimmed}…`
}

function titleSize(title: string) {
  if (title.length <= 22) return 72
  if (title.length <= 40) return 56
  return 46
}

function posterCandidates(url: string) {
  const candidates = [url]
  try {
    const parsed = new URL(url)
    const inner = parsed.searchParams.get("url")
    if (inner?.startsWith("http://") || inner?.startsWith("https://")) {
      candidates.unshift(inner)
    }
  } catch {
    // Keep the original URL only.
  }
  return [...new Set(candidates)]
}

async function fetchShareImage(url: string) {
  const response = await fetch(url, {
    headers: {
      accept: "image/jpeg,image/png,image/webp,image/gif,image/*;q=0.8",
      "user-agent": "Mozilla/5.0 (compatible; AnimeFlixBot/1.0)",
    },
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) return undefined

  const contentType =
    response.headers.get("content-type")?.split(";")[0]?.trim() ?? ""
  if (!contentType.startsWith("image/")) return undefined

  const buffer = Buffer.from(await response.arrayBuffer())
  if (buffer.byteLength < 32 || buffer.byteLength > 5_000_000) {
    return undefined
  }

  return `data:${contentType};base64,${buffer.toString("base64")}`
}

export async function loadShareImage(url: string | undefined) {
  if (!url?.startsWith("http://") && !url?.startsWith("https://")) {
    return undefined
  }

  const candidates = posterCandidates(url)
  for (const candidate of candidates) {
    try {
      const image = await fetchShareImage(candidate)
      if (image) return image
    } catch {
      // Try the next source.
    }
  }

  return candidates[0]
}

export function renderShareImage(input: {
  title: string
  kicker?: string
  meta?: string
  posterSrc?: string
}) {
  const title = clip(input.title, 80)
  const kicker = input.kicker ? clip(input.kicker, 48) : undefined
  const meta = input.meta ? clip(input.meta, 90) : undefined
  const posterSrc = input.posterSrc

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundColor: "#070818",
          color: "#ffffff",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: -140,
            top: -110,
            width: 560,
            height: 560,
            borderRadius: 999,
            backgroundColor: "#8B86F4",
            opacity: 0.22,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: -160,
            bottom: -180,
            width: 420,
            height: 420,
            borderRadius: 999,
            backgroundColor: "#8B86F4",
            opacity: 0.1,
          }}
        />
        <div
          style={{
            display: "flex",
            flex: 1,
            padding: 56,
            gap: 48,
            alignItems: "center",
          }}
        >
          {posterSrc ? (
            <img
              src={posterSrc}
              alt=""
              width={360}
              height={518}
              style={{
                width: 360,
                height: 518,
                objectFit: "cover",
                borderRadius: 24,
                border: "1px solid rgba(255,255,255,0.14)",
              }}
            />
          ) : null}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              height: 518,
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 18,
              }}
            >
              {kicker ? (
                <div
                  style={{
                    display: "flex",
                    color: "#C4C0FF",
                    fontSize: 26,
                    fontWeight: 600,
                    letterSpacing: 1.2,
                    textTransform: "uppercase",
                  }}
                >
                  {kicker}
                </div>
              ) : null}
              <div
                style={{
                  display: "flex",
                  fontSize: titleSize(title),
                  fontWeight: 700,
                  lineHeight: 1.12,
                  letterSpacing: -1.4,
                }}
              >
                {title}
              </div>
              {meta ? (
                <div
                  style={{
                    display: "flex",
                    color: "rgba(255,255,255,0.72)",
                    fontSize: 28,
                    lineHeight: 1.35,
                  }}
                >
                  {meta}
                </div>
              ) : null}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
              }}
            >
              <img
                src={logoSrc}
                alt=""
                width={56}
                height={56}
                style={{ width: 56, height: 56, borderRadius: 12 }}
              />
              <div
                style={{
                  display: "flex",
                  fontSize: 32,
                  fontWeight: 700,
                  letterSpacing: -0.4,
                }}
              >
                <span>Anime</span>
                <span style={{ color: "#8B86F4" }}>Flix</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...ogSize }
  )
}

export function renderSiteShareImage() {
  return renderShareImage({
    title: siteName,
    kicker: "Watch anime",
    meta: "Search the catalog and open a series or film to watch.",
  })
}
