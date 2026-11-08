import { searchAnime } from "@/lib/anime"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  const query =
    new URL(request.url).searchParams.get("query")?.trim().slice(0, 80) ||
    "naruto"

  try {
    const anime = await searchAnime(query)
    return NextResponse.json(anime)
  } catch {
    return NextResponse.json(
      { message: "Could not load titles" },
      { status: 502 }
    )
  }
}
