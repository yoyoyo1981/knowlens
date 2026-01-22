"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { History, ArrowLeft, Trash2 } from "lucide-react"
import { Header } from "@/components/header"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/components/auth-provider"
import { getViewHistory, clearViewHistory, type ViewHistory } from "@/lib/firestore"

export default function HistoryPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const [history, setHistory] = useState<ViewHistory[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/")
    }
  }, [user, authLoading, router])

  useEffect(() => {
    const fetchHistory = async () => {
      if (!user) return

      try {
        const data = await getViewHistory(user.uid, 50)
        setHistory(data)
      } catch (error) {
        console.error("Error fetching history:", error)
      } finally {
        setLoading(false)
      }
    }

    if (user) {
      fetchHistory()
    }
  }, [user])

  const handleClearAll = async () => {
    if (!user) return

    if (confirm("閲覧履歴をすべて削除しますか？")) {
      try {
        await clearViewHistory(user.uid)
        setHistory([])
      } catch (error) {
        console.error("Error clearing history:", error)
      }
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="max-w-4xl mx-auto px-4 py-8">
          <div className="space-y-4">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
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
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => router.back()}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="flex items-center gap-2">
                <History className="h-6 w-6 text-green-500" />
                <h1 className="text-2xl font-bold">閲覧履歴</h1>
              </div>
              <span className="text-muted-foreground">({history.length}件)</span>
            </div>
            {history.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleClearAll} className="gap-2">
                <Trash2 className="h-4 w-4" />
                すべて削除
              </Button>
            )}
          </div>

          {/* 閲覧履歴リスト */}
          {history.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <History className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">閲覧履歴はまだありません</p>
                <Link href="/">
                  <Button className="mt-4">ナレッジを探す</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {history.map((item) => (
                <Link key={item.id} href={`/knowledge/${item.knowledgeId}`}>
                  <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
                    <CardContent className="py-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-medium text-primary hover:underline">
                          {item.title}
                        </h3>
                        {item.viewedAt && (
                          <span className="text-xs text-muted-foreground">
                            {item.viewedAt.toDate().toLocaleString("ja-JP")}
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
