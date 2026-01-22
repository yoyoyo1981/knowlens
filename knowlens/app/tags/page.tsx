"use client"

import { useSearchParams } from "next/navigation"
import { Suspense } from "react"
import Link from "next/link"
import { Header } from "@/components/header"
import { Tag, ArrowLeft } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"

const allTags = [
  { name: "Entra ID", count: 42, color: "bg-blue-500/10 text-blue-500" },
  { name: "Intune", count: 38, color: "bg-green-500/10 text-green-500" },
  { name: "条件付きアクセス", count: 28, color: "bg-purple-500/10 text-purple-500" },
  { name: "Azure", count: 45, color: "bg-cyan-500/10 text-cyan-500" },
  { name: "セキュリティ", count: 32, color: "bg-red-500/10 text-red-500" },
  { name: "初心者向け", count: 56, color: "bg-amber-500/10 text-amber-500" },
  { name: "MFA", count: 21, color: "bg-pink-500/10 text-pink-500" },
  { name: "SSO", count: 18, color: "bg-indigo-500/10 text-indigo-500" },
  { name: "Microsoft 365", count: 31, color: "bg-orange-500/10 text-orange-500" },
  { name: "デバイス管理", count: 24, color: "bg-teal-500/10 text-teal-500" },
  { name: "ID管理", count: 19, color: "bg-violet-500/10 text-violet-500" },
  { name: "ゼロトラスト", count: 15, color: "bg-rose-500/10 text-rose-500" },
]

const knowledgeByTag: Record<string, Array<{ id: number; title: string; excerpt: string }>> = {
  "Entra ID": [
    { id: 1, title: "Entra IDとは？Active Directoryとの違いを初心者向けに解説", excerpt: "クラウドベースのID管理サービスについて解説" },
    { id: 3, title: "条件付きアクセスポリシーの作成方法", excerpt: "ゼロトラストセキュリティの要となる設定方法" },
  ],
  "Intune": [
    { id: 2, title: "Intuneでデバイスを登録する手順", excerpt: "Windows/iOS/Androidデバイスの登録方法" },
  ],
  "セキュリティ": [
    { id: 3, title: "条件付きアクセスポリシーの作成方法", excerpt: "ゼロトラストセキュリティの要となる設定方法" },
  ],
}

function TagsContent() {
  const searchParams = useSearchParams()
  const selectedTag = searchParams.get("tag")

  const filteredKnowledge = selectedTag ? knowledgeByTag[selectedTag] || [] : []

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-4xl mx-auto px-4 py-6">
        {selectedTag ? (
          <>
            {/* 選択されたタグの詳細 */}
            <Link href="/tags" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6">
              <ArrowLeft className="h-4 w-4" />
              タグ一覧に戻る
            </Link>

            <div className="mb-6">
              <h1 className="text-2xl font-bold mb-2 flex items-center gap-2">
                <Tag className="h-6 w-6" />
                {selectedTag}
              </h1>
              <p className="text-muted-foreground">{filteredKnowledge.length}件のナレッジ</p>
            </div>

            <div className="space-y-4">
              {filteredKnowledge.length > 0 ? (
                filteredKnowledge.map((item) => (
                  <Link key={item.id} href={`/knowledge/${item.id}`}>
                    <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                      <CardContent className="p-4">
                        <h3 className="font-semibold mb-2">{item.title}</h3>
                        <p className="text-sm text-muted-foreground">{item.excerpt}</p>
                      </CardContent>
                    </Card>
                  </Link>
                ))
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  このタグに関連するナレッジはまだありません
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            {/* タグ一覧 */}
            <div className="mb-6">
              <h1 className="text-2xl font-bold mb-2 flex items-center gap-2">
                <Tag className="h-6 w-6" />
                タグ一覧
              </h1>
              <p className="text-muted-foreground">トピック別にナレッジを探す</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {allTags.map((tag) => (
                <Link key={tag.name} href={`/tags?tag=${encodeURIComponent(tag.name)}`}>
                  <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
                    <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                      <Badge className={`${tag.color} mb-2 text-sm`}>{tag.name}</Badge>
                      <p className="text-sm text-muted-foreground">{tag.count}件</p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  )
}

export default function TagsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center">読み込み中...</div>}>
      <TagsContent />
    </Suspense>
  )
}
