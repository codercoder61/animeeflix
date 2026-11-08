import { getAnimeCharacters } from "@/lib/anime"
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
    const characters = await getAnimeCharacters(numeric)
    return NextResponse.json(characters)
  } catch {
    return NextResponse.json(
      { message: "Could not load characters" },
      { status: 502 }
    )
  }
}
