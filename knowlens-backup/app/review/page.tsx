"use client"

import { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  CheckCircle,
  XCircle,
  RotateCcw,
  Loader2,
  Brain,
  Sparkles,
  Trophy,
} from "lucide-react"
import {
  getDueCards,
  getReviewStats,
  reviewCard,
  importGlossaryToReview,
  type ReviewCard,
  type ReviewStats,
} from "@/lib/api"
import { cn } from "@/lib/utils"

export default function ReviewPage() {
  const [cards, setCards] = useState<ReviewCard[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [showAnswer, setShowAnswer] = useState(false)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState<string | null>(null)
  const [stats, setStats] = useState<ReviewStats | null>(null)
  const [sessionComplete, setSessionComplete] = useState(false)

  const loadCards = async () => {
    setLoading(true)
    try {
      const [dueData, statsData] = await Promise.all([
        getDueCards(),
        getReviewStats(),
      ])
      setCards(dueData.cards)
      setStats(statsData)
      setCurrentIndex(0)
      setShowAnswer(false)
      setSessionComplete(dueData.cards.length === 0)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCards()
  }, [])

  const handleImportGlossary = async () => {
    setLoading(true)
    try {
      const result = await importGlossaryToReview()
      setMessage(result.message)
      await loadCards()
    } catch (error) {
      setMessage("用語のインポートに失敗しました")
    } finally {
      setLoading(false)
    }
  }

  const handleReview = async (quality: number) => {
    const currentCard = cards[currentIndex]
    if (!currentCard) return

    try {
      const result = await reviewCard(currentCard.id, quality)
      setMessage(result.message)

      if (currentIndex + 1 < cards.length) {
        setCurrentIndex((prev) => prev + 1)
        setShowAnswer(false)
      } else {
        setSessionComplete(true)
        await loadCards()
      }
    } catch (error) {
      setMessage("復習の記録に失敗しました")
    }
  }

  const currentCard = cards[currentIndex]
  const progress = cards.length > 0 ? ((currentIndex + 1) / cards.length) * 100 : 0

  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-4xl mx-auto">
          <Card className="p-12">
            <div className="flex flex-col items-center justify-center gap-4 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin" />
              <p>読み込み中...</p>
            </div>
          </Card>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">復習</h1>
          <p className="text-muted-foreground">
            間隔反復学習でIT知識を定着させましょう
          </p>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-4 gap-4 mb-6">
            {[
              { label: "総カード数", value: stats.total_cards, icon: Brain },
              { label: "今日の復習", value: stats.cards_due_today, icon: Sparkles },
              { label: "学習済み", value: stats.cards_learned, icon: CheckCircle },
              { label: "新規", value: stats.cards_new, icon: Trophy },
            ].map((stat, i) => (
              <Card key={i}>
                <CardContent className="pt-6 text-center">
                  <stat.icon className="h-5 w-5 text-primary mx-auto mb-2" />
                  <p className="text-3xl font-bold text-primary">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Message */}
        {message && (
          <Card className="mb-6 bg-primary/5 border-primary/20">
            <CardContent className="py-3 flex items-center justify-between">
              <p className="text-sm text-primary">{message}</p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMessage(null)}
                className="h-6 w-6 p-0"
              >
                ×
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Session Complete or Flashcard */}
        {sessionComplete || cards.length === 0 ? (
          <Card className="p-12">
            <div className="text-center space-y-6">
              <div className="flex justify-center">
                <div className="h-20 w-20 rounded-full bg-green-500/10 flex items-center justify-center">
                  <CheckCircle className="h-10 w-10 text-green-500" />
                </div>
              </div>
              <div>
                <h2 className="text-2xl font-bold mb-2">お疲れさまでした！</h2>
                <p className="text-muted-foreground">
                  今日の復習は全て完了しました。
                </p>
              </div>
              <Button onClick={handleImportGlossary} className="gap-2">
                <RotateCcw className="h-4 w-4" />
                用語集から復習カードを作成
              </Button>
            </div>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Progress */}
            <div>
              <div className="flex justify-between text-sm text-muted-foreground mb-2">
                <span>進捗</span>
                <span>
                  {currentIndex + 1} / {cards.length}
                </span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-green-500 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Flashcard */}
            <div className="perspective-1000">
              <div
                className={cn(
                  "relative w-full min-h-[320px] transition-transform duration-500 transform-style-3d cursor-pointer",
                  showAnswer && "rotate-y-180"
                )}
                onClick={() => !showAnswer && setShowAnswer(true)}
                style={{
                  transformStyle: "preserve-3d",
                  transform: showAnswer ? "rotateY(180deg)" : "rotateY(0)",
                }}
              >
                {/* Front */}
                <Card
                  className="absolute inset-0 p-8 flex flex-col items-center justify-center text-center"
                  style={{ backfaceVisibility: "hidden" }}
                >
                  <div className="space-y-4">
                    <h3 className="text-2xl font-bold text-primary">
                      {currentCard?.term}
                    </h3>
                    <p className="text-lg text-muted-foreground">
                      {currentCard?.question}
                    </p>
                    <p className="text-sm text-muted-foreground mt-8">
                      クリックして答えを表示
                    </p>
                  </div>
                </Card>

                {/* Back */}
                <Card
                  className="absolute inset-0 p-8 flex flex-col items-center justify-center text-center bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20"
                  style={{
                    backfaceVisibility: "hidden",
                    transform: "rotateY(180deg)",
                  }}
                >
                  <div className="space-y-4">
                    <h3 className="text-2xl font-bold text-green-600 dark:text-green-400">
                      {currentCard?.term}
                    </h3>
                    <p className="text-lg whitespace-pre-wrap">
                      {currentCard?.answer}
                    </p>
                  </div>
                </Card>
              </div>
            </div>

            {/* Review Buttons */}
            {!showAnswer ? (
              <Button
                className="w-full h-14 text-lg"
                onClick={() => setShowAnswer(true)}
              >
                答えを見る
              </Button>
            ) : (
              <div className="grid grid-cols-4 gap-3">
                {[
                  {
                    label: "もう一度",
                    quality: 1,
                    icon: XCircle,
                    className: "bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400",
                  },
                  {
                    label: "難しい",
                    quality: 2,
                    className: "bg-orange-500/10 hover:bg-orange-500/20 text-orange-600 dark:text-orange-400",
                  },
                  {
                    label: "覚えた",
                    quality: 3,
                    className: "bg-green-500/10 hover:bg-green-500/20 text-green-600 dark:text-green-400",
                  },
                  {
                    label: "簡単",
                    quality: 5,
                    icon: CheckCircle,
                    className: "bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400",
                  },
                ].map((btn) => (
                  <Button
                    key={btn.quality}
                    variant="ghost"
                    className={cn("h-16 flex-col gap-1", btn.className)}
                    onClick={() => handleReview(btn.quality)}
                  >
                    {btn.icon && <btn.icon className="h-5 w-5" />}
                    <span className="text-sm font-medium">{btn.label}</span>
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
