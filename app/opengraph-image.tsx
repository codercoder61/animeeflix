import { ogContentType, ogSize, renderSiteShareImage } from "@/lib/og-image"
import { siteName } from "@/lib/site"

export const alt = siteName
export const size = ogSize
export const contentType = ogContentType

export default function Image() {
  return renderSiteShareImage()
}
