"use client"

import { useEffect, useState } from "react"
import { Navigation } from "./navigation"
import { getReviewStats, getStats, type Stats, type ReviewStats } from "@/lib/api"
import { Book, Brain, Sparkles } from "lucide-react"

interface DashboardLayoutProps {
  children: React.ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [stats, setStats] = useState<Stats | null>(null)
  const [reviewStats, setReviewStats] = useState<ReviewStats | null>(null)

  useEffect(() => {
    getStats().then(setStats).catch(console.error)
    getReviewStats().then(setReviewStats).catch(console.error)
  }, [])

  return (
    <div className="min-h-screen bg-background">
      <Navigation reviewCount={reviewStats?.cards_due_today || 0} />

      {/* Main content */}
      <main className="pl-64">
        {/* Header bar */}
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b bg-background/80 backdrop-blur-xl px-6">
          <div className="flex items-center gap-6">
            {stats && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Book className="h-4 w-4" />
                <span>ナレッジ:</span>
                <span className="font-semibold text-foreground">{stats.total_chunks}</span>
                <span>チャンク</span>
              </div>
            )}
            {reviewStats && reviewStats.cards_due_today > 0 && (
              <div className="flex items-center gap-2 text-sm text-orange-500">
                <Brain className="h-4 w-4" />
                <span>今日の復習:</span>
                <span className="font-semibold">{reviewStats.cards_due_today}</span>
                <span>件</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4 text-primary" />
            <span>Powered by AI</span>
          </div>
        </header>

        {/* Page content */}
        <div className="p-6">
          {children}
        </div>
      </main>
    </div>
  )
}
