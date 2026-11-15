import { BookmarksView } from "@/components/bookmarks-view"
import { bookmarksPageMetadata } from "@/lib/seo"

export async function generateMetadata() {
  return bookmarksPageMetadata()
}

export default function BookmarksPage() {
  return <BookmarksView />
}
