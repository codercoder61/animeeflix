import { Suspense } from "react"
import {
  AnimeCatalog,
  AnimeCatalogFallback,
} from "@/components/anime-catalog"
import { JsonLd } from "@/components/json-ld"
import { homePageMetadata, websiteStructuredData } from "@/lib/seo"

async function Catalog({
  searchParams,
}: {
  searchParams: Promise<{ query?: string; view?: string }>
}) {
  const params = await searchParams
  const query = params.query?.trim().slice(0, 80) ?? ""
  const view = params.view === "movies" ? "movies" : "all"

  return <AnimeCatalog query={query} view={view} />
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ query?: string; view?: string }>
}) {
  return homePageMetadata(await searchParams)
}

async function WebsiteJsonLd() {
  return <JsonLd data={await websiteStructuredData()} />
}

export default function Home({
  searchParams,
}: {
  searchParams: Promise<{ query?: string; view?: string }>
}) {
  return (
    <>
      <Suspense fallback={null}>
        <WebsiteJsonLd />
      </Suspense>
      <Suspense fallback={<AnimeCatalogFallback />}>
        <Catalog searchParams={searchParams} />
      </Suspense>
    </>
  )
}
