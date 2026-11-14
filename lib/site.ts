import type { Metadata } from "next"
import { headers } from "next/headers"

export const siteName = "AnimeFlix"

export const defaultTitle = "AnimeFlix — Watch anime series and films"

export const siteDescription =
  "Watch anime series and films on AnimeFlix. Search the catalog by title and open a series for episodes, genres, and related titles."

export const moviesTitle = "Anime movies"

export const moviesDescription =
  "Browse anime films on AnimeFlix. Search the movie catalog and open a title for details, genres, and where to watch."

export const indexRobots: Metadata["robots"] = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
  },
}

export const noindexRobots: Metadata["robots"] = {
  index: false,
  follow: true,
  googleBot: {
    index: false,
    follow: true,
  },
}

export function isPreviewDeployment() {
  return process.env.VERCEL_ENV === "preview"
}

export function robotsFor(index: boolean): Metadata["robots"] {
  if (!index || isPreviewDeployment()) return noindexRobots
  return indexRobots
}

function parseOrigin(value: string | undefined): URL | null {
  if (!value) return null
  try {
    const withProtocol = value.includes("://") ? value : `https://${value}`
    const url = new URL(withProtocol)
    if (url.protocol !== "http:" && url.protocol !== "https:") return null
    return new URL(url.origin)
  } catch {
    return null
  }
}

function configuredOrigin(): URL | null {
  const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    productionHost ? `https://${productionHost}` : undefined,
  ]
  for (const candidate of candidates) {
    const url = parseOrigin(candidate)
    if (url) return url
  }
  return null
}

function originFromHost(hostHeader: string, protoHeader: string | null): URL | null {
  const host = hostHeader.split(",")[0]?.trim().toLowerCase()
  if (!host || !/^[a-z0-9.-]+(?::\d+)?$/.test(host)) return null
  const requested = protoHeader?.split(",")[0]?.trim().toLowerCase()
  const protocol =
    requested === "http" || requested === "https"
      ? requested
      : host.startsWith("localhost") || host.startsWith("127.0.0.1")
        ? "http"
        : "https"
  try {
    return new URL(`${protocol}://${host}`)
  } catch {
    return null
  }
}

export async function resolveSiteUrl(): Promise<URL> {
  const configured = configuredOrigin()
  if (configured) return configured

  const headerList = await headers()
  const fromHost = originFromHost(
    headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "",
    headerList.get("x-forwarded-proto")
  )
  if (fromHost) return fromHost

  const vercel = parseOrigin(
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined
  )
  if (vercel) return vercel

  return new URL("http://localhost:3000")
}

export async function absoluteUrl(path: string) {
  const base = await resolveSiteUrl()
  if (path === "/") return base.origin
  return new URL(path, base).toString()
}
