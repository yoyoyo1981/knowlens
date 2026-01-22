"use client"

import { useState } from "react"
import { Brain, ChevronRight, RotateCcw, X, Lightbulb } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const reminders = [
  {
    id: 1,
    term: "多要素認証（MFA）",
    definition: "パスワード + SMS/認証アプリなど、複数の認証を組み合わせてセキュリティを強化する仕組み",
    simpleExplanation: "銀行のATMでカード + 暗証番号が必要なのと同じ考え方です",
    lastViewed: "3日前",
    category: "セキュリティ",
    progress: 75,
  },
  {
    id: 2,
    term: "シングルサインオン（SSO）",
    definition: "一度のログインで複数のサービスにアクセスできる仕組み",
    simpleExplanation: "遊園地のフリーパスのようなもの。一度買えば全部の乗り物に乗れます",
    lastViewed: "5日前",
    category: "認証",
    progress: 60,
  },
  {
    id: 3,
    term: "コンプライアンスポリシー",
    definition: "デバイスが組織のセキュリティ基準を満たしているかを判定するルール",
    simpleExplanation: "会社の入館時の持ち物チェックのようなもの。基準を満たさないと入れません",
    lastViewed: "1週間前",
    category: "Intune",
    progress: 40,
  },
]

export function ReminderSection() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [dismissed, setDismissed] = useState(false)
  const [isFlipped, setIsFlipped] = useState(false)

  if (dismissed) return null

  const currentReminder = reminders[currentIndex]

  const nextReminder = () => {
    setIsFlipped(false)
    setCurrentIndex((prev) => (prev + 1) % reminders.length)
  }

  return (
    <section className="py-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-xl bg-primary/10">
          <Brain className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">復習リマインド</h2>
          <p className="text-sm text-muted-foreground">過去に学んだ用語を忘れないように</p>
        </div>
      </div>

      <Card className="overflow-hidden border-border/50 bg-gradient-to-br from-card via-card to-accent/30">
        <CardContent className="p-0">
          <div className="flex flex-col sm:flex-row">
            {/* メインコンテンツ */}
            <div className="flex-1 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="bg-primary/10 text-primary border-0">
                    {currentReminder.category}
                  </Badge>
                  <span className="text-xs text-muted-foreground">最終閲覧: {currentReminder.lastViewed}</span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  onClick={() => setDismissed(true)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div
                className={cn(
                  "transition-all duration-500 cursor-pointer",
                  isFlipped && "opacity-0 h-0 overflow-hidden",
                )}
                onClick={() => setIsFlipped(true)}
              >
                <h3 className="text-xl font-bold text-foreground mb-3">{currentReminder.term}</h3>
                <p className="text-muted-foreground mb-4">{currentReminder.definition}</p>
                <div className="flex items-center gap-2 text-sm text-primary">
                  <Lightbulb className="h-4 w-4" />
                  クリックしてかんたん解説を見る
                </div>
              </div>

              <div
                className={cn("transition-all duration-500", !isFlipped && "opacity-0 h-0 overflow-hidden")}
                onClick={() => setIsFlipped(false)}
              >
                <div className="flex items-center gap-2 mb-3">
                  <Lightbulb className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium text-primary">かんたん解説</span>
                </div>
                <p className="text-lg text-foreground leading-relaxed">{currentReminder.simpleExplanation}</p>
              </div>

              {/* 習熟度プログレス */}
              <div className="mt-6">
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                  <span>習熟度</span>
                  <span>{currentReminder.progress}%</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary to-chart-3 rounded-full transition-all duration-500"
                    style={{ width: `${currentReminder.progress}%` }}
                  />
                </div>
              </div>

              {/* アクション */}
              <div className="flex items-center gap-3 mt-6">
                <Button variant="outline" size="sm" className="gap-2 bg-transparent" onClick={nextReminder}>
                  <RotateCcw className="h-4 w-4" />
                  次の用語
                </Button>
                <Button size="sm" className="gap-2">
                  詳しく学ぶ
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* インジケーター */}
            <div className="flex sm:flex-col items-center justify-center gap-2 p-4 bg-muted/30 border-t sm:border-t-0 sm:border-l border-border/50">
              {reminders.map((_, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setIsFlipped(false)
                    setCurrentIndex(i)
                  }}
                  className={cn(
                    "w-2.5 h-2.5 rounded-full transition-all",
                    i === currentIndex ? "bg-primary scale-125" : "bg-muted-foreground/30 hover:bg-muted-foreground/50",
                  )}
                />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  )
}
