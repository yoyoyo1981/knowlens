"use client"

import { useState } from "react"
import Link from "next/link"
import {
  TrendingUp,
  Star,
  Users,
  Tag,
  ExternalLink,
  Zap,
  Brain,
  ChevronRight,
  Lightbulb,
  RotateCcw,
  Loader2,
  X,
  LinkIcon,
  Globe,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { askQuestion, askWeb } from "@/lib/api"

const reminders = [
  {
    term: "多要素認証（MFA）",
    simple: "銀行ATMでカード＋暗証番号が必要なのと同じ仕組み",
    category: "セキュリティ",
    lastViewed: "3日前",
  },
  {
    term: "シングルサインオン（SSO）",
    simple: "遊園地のフリーパス。一度買えば全部乗れる",
    category: "認証",
    lastViewed: "5日前",
  },
  {
    term: "条件付きアクセス",
    simple: "特定の条件を満たさないとアクセスできないルール",
    category: "Entra ID",
    lastViewed: "1週間前",
  },
]

const popularTags = [
  { name: "Entra ID", count: 42 },
  { name: "Intune", count: 38 },
  { name: "Azure", count: 45 },
  { name: "Microsoft 365", count: 35 },
  { name: "SharePoint", count: 28 },
  { name: "Teams", count: 32 },
  { name: "Power Platform", count: 24 },
  { name: "Defender", count: 22 },
  { name: "Copilot", count: 30 },
  { name: "Exchange", count: 18 },
  { name: "OneDrive", count: 15 },
  { name: "Windows", count: 40 },
  { name: "セキュリティ", count: 32 },
  { name: "初心者向け", count: 56 },
  { name: "AWS", count: 25 },
  { name: "Google Cloud", count: 20 },
]

const trendingTopics = [
  { title: "パスキー認証の設定方法", views: 1240, id: 6 },
  { title: "Copilot for Microsoft 365の活用", views: 980, id: 7 },
  { title: "デバイスコンプライアンスポリシー", views: 856, id: 8 },
]

const resources = [
  { title: "Microsoft Learn", url: "#" },
  { title: "Entra ID 公式ドキュメント", url: "#" },
  { title: "Intune 管理ガイド", url: "#" },
]

export function Sidebar() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [showAnswer, setShowAnswer] = useState(false)

  // AI質問機能の状態
  const [showAiDialog, setShowAiDialog] = useState(false)
  const [aiQuestion, setAiQuestion] = useState("")
  const [aiAnswer, setAiAnswer] = useState("")
  const [aiSources, setAiSources] = useState<{ filename: string; url?: string }[]>([])
  const [isAiLoading, setIsAiLoading] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  // 常にWeb検索を使用
  const [loadingProgress, setLoadingProgress] = useState(0)

  const current = reminders[currentIndex]

  const nextReminder = () => {
    setShowAnswer(false)
    setCurrentIndex((prev) => (prev + 1) % reminders.length)
  }

  const handleAskAi = async () => {
    if (!aiQuestion.trim()) return

    setIsAiLoading(true)
    setAiError(null)
    setAiAnswer("")
    setAiSources([])
    setLoadingProgress(0)

    // プログレス表示用のインターバル
    const progressInterval = setInterval(() => {
      setLoadingProgress(prev => {
        if (prev >= 90) return prev
        return prev + Math.random() * 10
      })
    }, 500)

    try {
      // 常にWeb検索を使用
      const response = await askWeb(aiQuestion, true)

      setLoadingProgress(100)
      setAiAnswer(response.answer)

      // 参考ページを設定（バックエンドからの結果がない場合は関連リンクを提示）
      if (response.sources && response.sources.length > 0) {
        setAiSources(response.sources)
      } else {
        // 質問に関連する参考リンクを生成
        const query = encodeURIComponent(aiQuestion)
        setAiSources([
          { filename: `Microsoft Learn - ${aiQuestion}`, url: `https://learn.microsoft.com/ja-jp/search/?terms=${query}` },
          { filename: "Microsoft 365 管理センター ヘルプ", url: "https://learn.microsoft.com/ja-jp/microsoft-365/admin/" },
          { filename: `Google検索 - ${aiQuestion}`, url: `https://www.google.com/search?q=${query}` },
        ])
      }
    } catch (err) {
      console.error("AI question error:", err)
      const errorMessage = err instanceof Error ? err.message : "不明なエラー"
      if (errorMessage.includes("タイムアウト")) {
        setAiError("リクエストがタイムアウトしました。もう一度お試しください。")
      } else {
        setAiError("回答の取得に失敗しました。バックエンドが起動しているか確認してください。")
      }
    } finally {
      clearInterval(progressInterval)
      setIsAiLoading(false)
      setLoadingProgress(0)
    }
  }

  const handleAiKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleAskAi()
    }
  }

  const closeAiDialog = () => {
    setShowAiDialog(false)
    setAiQuestion("")
    setAiAnswer("")
    setAiSources([])
    setAiError(null)
  }

  return (
    <div className="space-y-4">
      {/* AI質問ダイアログ */}
      {showAiDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-2xl mx-4 bg-card rounded-xl border border-border shadow-xl max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-primary" />
                <h2 className="font-semibold text-foreground">AIに質問する</h2>
              </div>
              <Button variant="ghost" size="icon" onClick={closeAiDialog}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="p-4 flex-1 overflow-y-auto">
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="質問を入力してください..."
                    value={aiQuestion}
                    onChange={(e) => setAiQuestion(e.target.value)}
                    onKeyDown={handleAiKeyDown}
                    className="flex-1"
                    disabled={isAiLoading}
                  />
                  <Button onClick={handleAskAi} disabled={isAiLoading || !aiQuestion.trim()}>
                    {isAiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "送信"}
                  </Button>
                </div>

                {isAiLoading && (
                  <div className="space-y-3 py-4">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      <span className="text-muted-foreground">
                        Web検索で回答を生成中...
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full transition-all duration-300"
                        style={{ width: `${loadingProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {aiError && (
                  <div className="p-4 rounded-lg bg-destructive/10 text-destructive text-sm">
                    {aiError}
                  </div>
                )}

                {aiAnswer && (
                  <div className="space-y-3">
                    <div className="p-4 rounded-lg bg-muted/50">
                      <p className="text-sm text-foreground whitespace-pre-wrap">{aiAnswer}</p>
                    </div>
                    {aiSources.length > 0 && (
                      <div className="text-xs text-muted-foreground">
                        <span className="font-medium flex items-center gap-1 mb-2">
                          <Globe className="h-3.5 w-3.5 text-blue-500" />
                          参考ページ:
                        </span>
                        <ul className="mt-1 space-y-1.5">
                          {aiSources.map((source, i) => (
                            <li key={i}>
                              {source.url ? (
                                <a
                                  href={source.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-1.5 text-primary hover:underline"
                                >
                                  <ExternalLink className="h-3 w-3 shrink-0" />
                                  <span className="line-clamp-1">{source.filename}</span>
                                </a>
                              ) : (
                                <span className="flex items-center gap-1.5">
                                  <LinkIcon className="h-3 w-3 shrink-0" />
                                  <span className="line-clamp-1">{source.filename}</span>
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI アシスタント */}
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Zap className="h-4 w-4 text-primary" />
            </div>
            <span className="font-semibold text-foreground">AI アシスタント</span>
          </div>
          <p className="text-sm text-muted-foreground mb-3">わからないことがあれば、AIに質問してみましょう</p>
          <Button className="w-full" size="sm" onClick={() => setShowAiDialog(true)}>
            AIに質問する
          </Button>
        </CardContent>
      </Card>

      {/* 復習リマインド */}
      <Card className="border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-transparent">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Brain className="h-4 w-4 text-amber-500" />
            復習リマインド
            <Badge variant="secondary" className="text-xs ml-auto">
              {currentIndex + 1}/{reminders.length}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-3">
            <div>
              <Badge variant="outline" className="text-xs mb-2">
                {current.category}
              </Badge>
              <p className="font-medium text-foreground">{current.term}</p>
              <span className="text-xs text-muted-foreground">最終学習: {current.lastViewed}</span>
            </div>

            <div
              className={cn(
                "transition-all duration-300 overflow-hidden",
                showAnswer ? "max-h-24 opacity-100" : "max-h-0 opacity-0",
              )}
            >
              <div className="flex items-start gap-2 text-sm text-muted-foreground bg-muted/50 p-2.5 rounded-lg">
                <Lightbulb className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <span>{current.simple}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!showAnswer ? (
                <Button size="sm" onClick={() => setShowAnswer(true)} className="flex-1 h-8 text-xs">
                  答えを見る
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={nextReminder}
                  className="flex-1 h-8 text-xs gap-1 bg-transparent"
                >
                  次の用語
                  <ChevronRight className="h-3 w-3" />
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setShowAnswer(false)
                  setCurrentIndex(0)
                }}
                className="h-8 w-8 p-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* インジケーター */}
            <div className="flex justify-center gap-1.5 pt-1">
              {reminders.map((_, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setShowAnswer(false)
                    setCurrentIndex(i)
                  }}
                  className={cn(
                    "w-2 h-2 rounded-full transition-colors",
                    i === currentIndex ? "bg-amber-500" : "bg-muted-foreground/30 hover:bg-muted-foreground/50",
                  )}
                />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* トレンド */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-orange" />
            トレンド
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <ul className="space-y-3">
            {trendingTopics.map((topic) => (
              <li key={topic.id}>
                <Link href={`/knowledge/${topic.id}`} className="group cursor-pointer block">
                  <p className="text-sm text-foreground group-hover:text-primary transition-colors line-clamp-1">
                    {topic.title}
                  </p>
                  <span className="text-xs text-muted-foreground">{topic.views.toLocaleString()} 閲覧</span>
                </Link>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* 人気のタグ */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Tag className="h-4 w-4 text-primary" />
            人気のタグ
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex flex-wrap gap-1.5">
            {popularTags.map((tag) => (
              <Link key={tag.name} href={`/tags?tag=${encodeURIComponent(tag.name)}`}>
                <Badge
                  variant="secondary"
                  className="text-xs cursor-pointer hover:bg-primary/10 transition-colors"
                >
                  {tag.name}
                  <span className="ml-1 text-muted-foreground">×{tag.count}</span>
                </Badge>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* リソース */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Star className="h-4 w-4 text-warning" />
            外部リソース
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <ul className="space-y-2">
            {resources.map((resource, i) => (
              <li key={i}>
                <a
                  href={resource.url}
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  <ExternalLink className="h-3 w-3" />
                  {resource.title}
                </a>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* コミュニティ統計 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Users className="h-4 w-4 text-success" />
            コミュニティ
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-2 rounded-lg bg-muted/50">
              <p className="text-lg font-bold text-foreground">156</p>
              <p className="text-xs text-muted-foreground">ナレッジ</p>
            </div>
            <div className="p-2 rounded-lg bg-muted/50">
              <p className="text-lg font-bold text-foreground">89</p>
              <p className="text-xs text-muted-foreground">用語</p>
            </div>
            <div className="p-2 rounded-lg bg-muted/50">
              <p className="text-lg font-bold text-foreground">24</p>
              <p className="text-xs text-muted-foreground">投稿者</p>
            </div>
            <div className="p-2 rounded-lg bg-muted/50">
              <p className="text-lg font-bold text-foreground">1.2k</p>
              <p className="text-xs text-muted-foreground">閲覧/日</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
