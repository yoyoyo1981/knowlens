"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { BookMarked, ArrowLeft, Trash2 } from "lucide-react"
import { Header } from "@/components/header"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/components/auth-provider"
import { getBookmarks, removeBookmark, type Bookmark } from "@/lib/firestore"

export default function BookmarksPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/")
    }
  }, [user, authLoading, router])

  useEffect(() => {
    const fetchBookmarks = async () => {
      if (!user) return

      try {
        const data = await getBookmarks(user.uid)
        setBookmarks(data)
      } catch (error) {
        console.error("Error fetching bookmarks:", error)
      } finally {
        setLoading(false)
      }
    }

    if (user) {
      fetchBookmarks()
    }
  }, [user])

  const handleRemove = async (knowledgeId: number) => {
    if (!user) return

    try {
      await removeBookmark(user.uid, knowledgeId)
      setBookmarks(bookmarks.filter(b => b.knowledgeId !== knowledgeId))
    } catch (error) {
      console.error("Error removing bookmark:", error)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="max-w-4xl mx-auto px-4 py-8">
          <div className="space-y-4">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        </main>
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="space-y-6">
          {/* ヘッダー */}
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <BookMarked className="h-6 w-6 text-blue-500" />
              <h1 className="text-2xl font-bold">ブックマーク</h1>
            </div>
            <span className="text-muted-foreground">({bookmarks.length}件)</span>
          </div>

          {/* ブックマークリスト */}
          {bookmarks.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <BookMarked className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">ブックマークはまだありません</p>
                <Link href="/">
                  <Button className="mt-4">ナレッジを探す</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {bookmarks.map((bookmark) => (
                <Card key={bookmark.id} className="hover:bg-muted/50 transition-colors">
                  <CardContent className="py-4">
                    <div className="flex items-start justify-between gap-4">
                      <Link href={`/knowledge/${bookmark.knowledgeId}`} className="flex-1">
                        <h3 className="font-medium text-primary hover:underline">
                          {bookmark.title}
                        </h3>
                        <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                          {bookmark.excerpt}
                        </p>
                        {bookmark.note && (
                          <p className="text-sm text-muted-foreground bg-muted/50 p-2 rounded mt-2">
                            メモ: {bookmark.note}
                          </p>
                        )}
                        {bookmark.createdAt && (
                          <p className="text-xs text-muted-foreground mt-2">
                            追加日: {bookmark.createdAt.toDate().toLocaleDateString("ja-JP")}
                          </p>
                        )}
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => handleRemove(bookmark.knowledgeId)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
