"use client"

import { useParams } from "next/navigation"
import { useEffect, useState } from "react"
import Link from "next/link"
import { Header } from "@/components/header"
import { ArrowLeft, ThumbsUp, MessageSquare, Eye, Clock, User, Tag, Share2, Heart, BookMarked } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useAuth } from "@/components/auth-provider"
import { addViewHistory, addFavorite, removeFavorite, isFavorite, addBookmark, removeBookmark, isBookmarked } from "@/lib/firestore"

const knowledgeData: Record<string, {
  title: string
  excerpt: string
  content: string
  tags: string[]
  author: string
  date: string
  votes: number
  views: number
  answers: number
  difficulty: string
}> = {
  "1": {
    title: "Entra IDとは？Active Directoryとの違いを初心者向けに解説",
    excerpt: "クラウドベースのID管理サービスであるEntra ID（旧Azure AD）について、オンプレミスのADとの違いを含めて解説します。",
    content: `## Entra IDとは

Entra ID（旧Azure Active Directory）は、Microsoftが提供するクラウドベースのID管理サービスです。

### 主な機能

- **シングルサインオン（SSO）**: 一度のログインで複数のアプリケーションにアクセス
- **多要素認証（MFA）**: パスワード以外の認証方法を追加
- **条件付きアクセス**: 特定の条件に基づいてアクセスを制御

### Active Directoryとの違い

| 項目 | Active Directory | Entra ID |
|------|------------------|----------|
| 配置場所 | オンプレミス | クラウド |
| プロトコル | LDAP, Kerberos | SAML, OAuth, OpenID Connect |
| 管理対象 | 社内リソース | クラウドアプリ |

### まとめ

Entra IDは現代のクラウドファーストな環境に最適化されたID管理ソリューションです。`,
    tags: ["Entra ID", "Azure AD", "ID管理", "初心者向け"],
    author: "田中 太郎",
    date: "2時間前",
    votes: 24,
    views: 1250,
    answers: 3,
    difficulty: "初級",
  },
  "2": {
    title: "Intuneでデバイスを登録する手順（Windows/iOS/Android対応）",
    excerpt: "Microsoft Intuneを使用してWindows、iOS、Androidデバイスを登録する方法をステップバイステップで説明します。",
    content: `## Intuneデバイス登録ガイド

Microsoft Intuneを使用して、組織のデバイスを管理する方法を解説します。

### Windowsデバイスの登録

1. 設定アプリを開く
2. アカウント → 職場または学校にアクセス
3. 接続をクリック
4. 組織のメールアドレスを入力

### iOSデバイスの登録

1. App StoreからIntune会社ポータルをダウンロード
2. アプリを起動してサインイン
3. 画面の指示に従って登録

### Androidデバイスの登録

1. Google PlayからIntune会社ポータルをダウンロード
2. アプリを起動してサインイン
3. デバイス管理者の権限を許可`,
    tags: ["Intune", "デバイス管理", "MDM", "登録"],
    author: "佐藤 花子",
    date: "5時間前",
    votes: 18,
    views: 890,
    answers: 2,
    difficulty: "中級",
  },
  "3": {
    title: "条件付きアクセスポリシーの作成方法とベストプラクティス",
    excerpt: "ゼロトラストセキュリティの要となる条件付きアクセスの設定方法と、よくある設定ミスを防ぐためのベストプラクティスを紹介。",
    content: `## 条件付きアクセスとは

条件付きアクセスは、ユーザーがリソースにアクセスする際に特定の条件を満たすことを要求するセキュリティ機能です。

### 基本的な構成要素

- **割り当て**: 誰に適用するか
- **条件**: いつ適用するか
- **アクセス制御**: 何を要求するか

### ベストプラクティス

1. 緊急アクセスアカウントを除外する
2. レポート専用モードでテストする
3. 段階的にロールアウトする`,
    tags: ["条件付きアクセス", "ゼロトラスト", "セキュリティ"],
    author: "鈴木 一郎",
    date: "1日前",
    votes: 42,
    views: 2100,
    answers: 5,
    difficulty: "上級",
  },
}

const difficultyStyles: Record<string, string> = {
  初級: "bg-success/10 text-success",
  中級: "bg-warning/10 text-warning",
  上級: "bg-orange/10 text-orange",
}

export default function KnowledgeDetailPage() {
  const params = useParams()
  const id = params.id as string
  const knowledge = knowledgeData[id]
  const { user } = useAuth()
  const [isFav, setIsFav] = useState(false)
  const [isBook, setIsBook] = useState(false)

  // 閲覧履歴を記録 & お気に入り・ブックマーク状態を取得
  useEffect(() => {
    const loadData = async () => {
      if (!user || !knowledge) return

      // 閲覧履歴を記録
      try {
        await addViewHistory(user.uid, { id: parseInt(id), title: knowledge.title })
      } catch (error) {
        console.error('Error adding view history:', error)
      }

      // お気に入り・ブックマーク状態を取得
      try {
        const [favStatus, bookStatus] = await Promise.all([
          isFavorite(user.uid, parseInt(id)),
          isBookmarked(user.uid, parseInt(id)),
        ])
        setIsFav(favStatus)
        setIsBook(bookStatus)
      } catch (error) {
        console.error('Error checking favorite/bookmark status:', error)
      }
    }

    loadData()
  }, [user, id, knowledge])

  const toggleFavorite = async () => {
    if (!user || !knowledge) return

    try {
      if (isFav) {
        await removeFavorite(user.uid, parseInt(id))
        setIsFav(false)
      } else {
        await addFavorite(user.uid, { id: parseInt(id), title: knowledge.title, excerpt: knowledge.excerpt })
        setIsFav(true)
      }
    } catch (error) {
      console.error('Error toggling favorite:', error)
    }
  }

  const toggleBookmark = async () => {
    if (!user || !knowledge) return

    try {
      if (isBook) {
        await removeBookmark(user.uid, parseInt(id))
        setIsBook(false)
      } else {
        await addBookmark(user.uid, { id: parseInt(id), title: knowledge.title, excerpt: knowledge.excerpt })
        setIsBook(true)
      }
    } catch (error) {
      console.error('Error toggling bookmark:', error)
    }
  }

  if (!knowledge) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="max-w-4xl mx-auto px-4 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">ナレッジが見つかりません</h1>
            <Link href="/">
              <Button>ホームに戻る</Button>
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* 戻るボタン */}
        <Link href="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="h-4 w-4" />
          ナレッジ一覧に戻る
        </Link>

        {/* ヘッダー */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Badge className={difficultyStyles[knowledge.difficulty]}>{knowledge.difficulty}</Badge>
            {knowledge.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs">
                <Tag className="h-3 w-3 mr-1" />
                {tag}
              </Badge>
            ))}
          </div>
          <h1 className="text-2xl font-bold mb-3">{knowledge.title}</h1>
          <p className="text-muted-foreground mb-4">{knowledge.excerpt}</p>

          {/* メタ情報 */}
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <User className="h-4 w-4" />
              {knowledge.author}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {knowledge.date}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="h-4 w-4" />
              {knowledge.views} 閲覧
            </span>
            <span className="flex items-center gap-1">
              <ThumbsUp className="h-4 w-4" />
              {knowledge.votes}
            </span>
            <span className="flex items-center gap-1">
              <MessageSquare className="h-4 w-4" />
              {knowledge.answers} 回答
            </span>
          </div>
        </div>

        {/* アクションボタン */}
        <div className="flex gap-2 mb-6">
          <Button variant="outline" size="sm">
            <ThumbsUp className="h-4 w-4 mr-2" />
            いいね
          </Button>
          {user && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={toggleFavorite}
                className={cn(isFav && "border-red-500 text-red-500")}
              >
                <Heart className={cn("h-4 w-4 mr-2", isFav && "fill-red-500")} />
                {isFav ? "お気に入り済み" : "お気に入り"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={toggleBookmark}
                className={cn(isBook && "border-blue-500 text-blue-500")}
              >
                <BookMarked className={cn("h-4 w-4 mr-2", isBook && "fill-blue-500")} />
                {isBook ? "ブックマーク済み" : "ブックマーク"}
              </Button>
            </>
          )}
          <Button variant="outline" size="sm">
            <Share2 className="h-4 w-4 mr-2" />
            共有
          </Button>
        </div>

        {/* コンテンツ */}
        <Card>
          <CardContent className="p-6 prose prose-sm dark:prose-invert max-w-none">
            <div className="whitespace-pre-wrap">{knowledge.content}</div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
