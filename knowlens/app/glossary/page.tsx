"use client"

import { useState } from "react"
import { Header } from "@/components/header"
import { Search, BookOpen } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

const glossaryItems = [
  {
    term: "Entra ID",
    definition: "Microsoftが提供するクラウドベースのID管理サービス。旧称Azure Active Directory。",
    category: "ID管理",
    simple: "会社のクラウドサービスにログインするための仕組み",
  },
  {
    term: "多要素認証（MFA）",
    definition: "パスワードに加えて、SMS認証やアプリ認証など複数の要素で本人確認を行う認証方式。",
    category: "セキュリティ",
    simple: "銀行ATMでカード＋暗証番号が必要なのと同じ仕組み",
  },
  {
    term: "シングルサインオン（SSO）",
    definition: "一度の認証で複数のサービスやアプリケーションにアクセスできる仕組み。",
    category: "認証",
    simple: "遊園地のフリーパス。一度買えば全部乗れる",
  },
  {
    term: "条件付きアクセス",
    definition: "ユーザー、デバイス、場所などの条件に基づいてアクセスを許可または拒否するポリシー。",
    category: "セキュリティ",
    simple: "特定の条件を満たさないとアクセスできないルール",
  },
  {
    term: "Intune",
    definition: "Microsoftが提供するクラウドベースのモバイルデバイス管理（MDM）サービス。",
    category: "デバイス管理",
    simple: "会社のスマホやPCを一括管理するサービス",
  },
  {
    term: "コンプライアンスポリシー",
    definition: "デバイスが組織のセキュリティ要件を満たしているかを確認するためのルール。",
    category: "セキュリティ",
    simple: "デバイスの健康診断ルール",
  },
  {
    term: "ゼロトラスト",
    definition: "「信頼しない、常に検証する」というセキュリティモデル。",
    category: "セキュリティ",
    simple: "誰も信用せず、毎回身分証明を求める考え方",
  },
  {
    term: "SAML",
    definition: "Security Assertion Markup Language。異なるドメイン間で認証情報を交換するための標準規格。",
    category: "認証",
    simple: "サービス間でログイン情報を安全に共有する方法",
  },
]

export default function GlossaryPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  const categories = [...new Set(glossaryItems.map((item) => item.category))]

  const filteredItems = glossaryItems.filter((item) => {
    const matchesSearch =
      item.term.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.definition.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = !selectedCategory || item.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-4xl mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-2 flex items-center gap-2">
            <BookOpen className="h-6 w-6" />
            用語集
          </h1>
          <p className="text-muted-foreground">IT用語をわかりやすく解説</p>
        </div>

        {/* 検索とフィルター */}
        <div className="mb-6 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="用語を検索..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge
              variant={selectedCategory === null ? "default" : "secondary"}
              className="cursor-pointer"
              onClick={() => setSelectedCategory(null)}
            >
              すべて
            </Badge>
            {categories.map((category) => (
              <Badge
                key={category}
                variant={selectedCategory === category ? "default" : "secondary"}
                className="cursor-pointer"
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </Badge>
            ))}
          </div>
        </div>

        {/* 用語一覧 */}
        <div className="space-y-4">
          {filteredItems.map((item) => (
            <Card key={item.term}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-lg">{item.term}</h3>
                  <Badge variant="outline">{item.category}</Badge>
                </div>
                <p className="text-muted-foreground mb-3">{item.definition}</p>
                <div className="bg-muted/50 p-3 rounded-lg">
                  <p className="text-sm">
                    <span className="font-medium">💡 かんたん解説: </span>
                    {item.simple}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredItems.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">該当する用語が見つかりません</div>
        )}
      </main>
    </div>
  )
}
