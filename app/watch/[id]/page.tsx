import { Suspense } from "react"
import { JsonLd } from "@/components/json-ld"
import { WatchView, WatchViewFallback } from "@/components/watch-view"
import { animePageMetadata, animeStructuredData, loadAnimeDetail } from "@/lib/seo"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return animePageMetadata(id)
}

async function Watch({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const numeric = Number(id)
  const detail =
    Number.isInteger(numeric) && numeric > 0
      ? await loadAnimeDetail(numeric)
      : null

  return (
    <>
      {detail ? <JsonLd data={await animeStructuredData(detail.anime_title)} /> : null}
      <WatchView id={id} />
    </>
  )
}

export default function WatchPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  return (
    <Suspense fallback={<WatchViewFallback />}>
      <Watch params={params} />
    </Suspense>
  )
}
