"use client"

import { Header } from "@/components/header"
import Link from "next/link"
import { GraduationCap, Clock, BookOpen, CheckCircle2, ChevronRight } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"

const learningPaths = [
  {
    id: 1,
    title: "Entra ID 入門",
    description: "クラウドID管理の基礎から実践まで学ぶ",
    duration: "2時間",
    modules: 5,
    completedModules: 2,
    difficulty: "初級",
    topics: ["Entra IDの概要", "ユーザー管理", "グループ管理", "SSO設定", "MFA設定"],
  },
  {
    id: 2,
    title: "Intune デバイス管理マスター",
    description: "モバイルデバイス管理を完全マスター",
    duration: "3時間",
    modules: 7,
    completedModules: 0,
    difficulty: "中級",
    topics: ["Intune概要", "デバイス登録", "コンプライアンスポリシー", "構成プロファイル", "アプリ管理", "条件付きアクセス連携", "トラブルシューティング"],
  },
  {
    id: 3,
    title: "ゼロトラストセキュリティ実践",
    description: "条件付きアクセスを使ったセキュリティ強化",
    duration: "4時間",
    modules: 8,
    completedModules: 0,
    difficulty: "上級",
    topics: ["ゼロトラストの概念", "条件付きアクセス基礎", "ポリシー設計", "デバイスベースの制御", "リスクベースの制御", "アプリ保護", "監視とレポート", "ベストプラクティス"],
  },
  {
    id: 4,
    title: "Microsoft 365 管理入門",
    description: "M365テナント管理の基礎を学ぶ",
    duration: "2.5時間",
    modules: 6,
    completedModules: 6,
    difficulty: "初級",
    topics: ["M365概要", "ライセンス管理", "ユーザーとグループ", "Exchange Online", "SharePoint Online", "Teams管理"],
  },
]

const difficultyStyles: Record<string, string> = {
  初級: "bg-success/10 text-success",
  中級: "bg-warning/10 text-warning",
  上級: "bg-orange/10 text-orange",
}

export default function LearningPathsPage() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-4xl mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-2 flex items-center gap-2">
            <GraduationCap className="h-6 w-6" />
            学習パス
          </h1>
          <p className="text-muted-foreground">体系的に学べるコースを選択してください</p>
        </div>

        <div className="space-y-4">
          {learningPaths.map((path) => {
            const progress = (path.completedModules / path.modules) * 100
            const isCompleted = path.completedModules === path.modules

            return (
              <Card key={path.id} className="hover:border-primary/50 transition-colors cursor-pointer">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge className={difficultyStyles[path.difficulty]}>{path.difficulty}</Badge>
                        {isCompleted && (
                          <Badge variant="outline" className="text-success border-success">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            完了
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-lg">{path.title}</CardTitle>
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">{path.description}</p>

                  <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                    <span className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      {path.duration}
                    </span>
                    <span className="flex items-center gap-1">
                      <BookOpen className="h-4 w-4" />
                      {path.modules}モジュール
                    </span>
                  </div>

                  {/* 進捗 */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>進捗</span>
                      <span>{path.completedModules}/{path.modules} 完了</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>

                  {/* トピック */}
                  <div className="mt-4">
                    <p className="text-xs text-muted-foreground mb-2">学習内容:</p>
                    <div className="flex flex-wrap gap-1">
                      {path.topics.slice(0, 4).map((topic, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {topic}
                        </Badge>
                      ))}
                      {path.topics.length > 4 && (
                        <Badge variant="secondary" className="text-xs">
                          +{path.topics.length - 4}
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </main>
    </div>
  )
}
