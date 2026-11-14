import { getRelatedAnime } from "@/lib/anime"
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
    const related = await getRelatedAnime(numeric)
    return NextResponse.json(related)
  } catch {
    return NextResponse.json(
      { message: "Could not load related titles" },
      { status: 502 }
    )
  }
}
