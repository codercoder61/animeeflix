import { getAnimeEpisodes } from "@/lib/anime"
import { NextResponse } from "next/server"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const numeric = Number(id)

  if (!Number.isInteger(numeric) || numeric <= 0) {
    return NextResponse.json({ message: "Unknown title" }, { status: 400 })
  }

  try {
    const detail = await getAnimeEpisodes(numeric)
    return NextResponse.json(detail)
  } catch {
    return NextResponse.json(
      { message: "Could not load this title" },
      { status: 502 }
    )
  }
}
