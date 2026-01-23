"use client"

import { useMemo, useState, useEffect, useCallback } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { MessageSquare, Eye, ThumbsUp, Clock, Tag, User, CheckCircle2, Loader2, Globe, Heart, BookMarked, ChevronLeft, ChevronRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { searchKnowledge, searchWeb, type SearchResult, type WebSearchResult } from "@/lib/api"
import { useAuth } from "@/components/auth-provider"
import { addFavorite, removeFavorite, isFavorite, addBookmark, removeBookmark, isBookmarked } from "@/lib/firestore"

const ITEMS_PER_PAGE = 5

// デフォルト表示用の静的データ
const knowledgeItems = [
  {
    id: 1,
    title: "Entra IDとは？Active Directoryとの違いを初心者向けに解説",
    excerpt:
      "クラウドベースのID管理サービスであるEntra ID（旧Azure AD）について、オンプレミスのADとの違いを含めて解説します。",
    tags: ["Entra ID", "Azure AD", "ID管理", "初心者向け"],
    author: "田中 太郎",
    date: "2時間前",
    votes: 24,
    views: 1250,
    answers: 3,
    isAnswered: true,
    difficulty: "初級",
  },
  {
    id: 2,
    title: "Intuneでデバイスを登録する手順（Windows/iOS/Android対応）",
    excerpt:
      "Microsoft Intuneを使用してWindows、iOS、Androidデバイスを登録する方法をステップバイステップで説明します。",
    tags: ["Intune", "デバイス管理", "MDM", "登録"],
    author: "佐藤 花子",
    date: "5時間前",
    votes: 18,
    views: 890,
    answers: 2,
    isAnswered: true,
    difficulty: "中級",
  },
  {
    id: 3,
    title: "条件付きアクセスポリシーの作成方法とベストプラクティス",
    excerpt:
      "ゼロトラストセキュリティの要となる条件付きアクセスの設定方法と、よくある設定ミスを防ぐためのベストプラクティスを紹介。",
    tags: ["条件付きアクセス", "ゼロトラスト", "セキュリティ", "Entra ID"],
    author: "鈴木 一郎",
    date: "1日前",
    votes: 42,
    views: 2100,
    answers: 5,
    isAnswered: true,
    difficulty: "上級",
  },
  {
    id: 4,
    title: "Microsoft 365グループとセキュリティグループの違い",
    excerpt: "M365グループ、セキュリティグループ、配布グループの違いと、それぞれのユースケースを詳しく解説します。",
    tags: ["Microsoft 365", "グループ", "管理"],
    author: "山田 次郎",
    date: "2日前",
    votes: 15,
    views: 680,
    answers: 1,
    isAnswered: false,
    difficulty: "初級",
  },
  {
    id: 5,
    title: "Azureリソースグループとは？初めてのAzure管理入門",
    excerpt:
      "Azureの基本的な管理単位であるリソースグループの概念と、効率的なリソース管理のためのベストプラクティスを解説。",
    tags: ["Azure", "リソースグループ", "管理", "入門"],
    author: "高橋 美咲",
    date: "3日前",
    votes: 31,
    views: 1560,
    answers: 4,
    isAnswered: true,
    difficulty: "初級",
  },
  {
    id: 6,
    title: "SharePointサイトの作成と権限管理の基本",
    excerpt:
      "SharePoint Onlineでチームサイトやコミュニケーションサイトを作成し、適切な権限を設定する方法を解説します。",
    tags: ["SharePoint", "権限管理", "サイト", "Microsoft 365"],
    author: "伊藤 健太",
    date: "4日前",
    votes: 28,
    views: 1420,
    answers: 3,
    isAnswered: true,
    difficulty: "中級",
  },
  {
    id: 7,
    title: "Microsoft Teamsの効率的な会議設定とベストプラクティス",
    excerpt:
      "Teamsでのオンライン会議を効率化するための設定方法と、生産性を高めるためのベストプラクティスを紹介。",
    tags: ["Teams", "会議", "コラボレーション", "生産性"],
    author: "渡辺 由美",
    date: "5日前",
    votes: 35,
    views: 1890,
    answers: 4,
    isAnswered: true,
    difficulty: "初級",
  },
  {
    id: 8,
    title: "Power Automateで業務を自動化する入門ガイド",
    excerpt:
      "Power Automateを使って日常の業務プロセスを自動化する方法を、実践的な例を交えて解説します。",
    tags: ["Power Platform", "Power Automate", "自動化", "ワークフロー"],
    author: "小林 誠",
    date: "6日前",
    votes: 22,
    views: 1100,
    answers: 2,
    isAnswered: true,
    difficulty: "中級",
  },
  {
    id: 9,
    title: "Microsoft Defender for Endpointの導入と設定",
    excerpt:
      "エンタープライズ向けエンドポイントセキュリティソリューションであるDefender for Endpointの導入手順を解説。",
    tags: ["Defender", "セキュリティ", "エンドポイント", "EDR"],
    author: "松本 隆",
    date: "1週間前",
    votes: 19,
    views: 980,
    answers: 2,
    isAnswered: true,
    difficulty: "上級",
  },
  {
    id: 10,
    title: "Copilot for Microsoft 365の活用法と注意点",
    excerpt:
      "生成AIを活用したCopilot for Microsoft 365の効果的な使い方と、セキュリティ面での注意点を解説。",
    tags: ["Copilot", "AI", "生成AI", "Microsoft 365"],
    author: "加藤 美樹",
    date: "1週間前",
    votes: 45,
    views: 2500,
    answers: 6,
    isAnswered: true,
    difficulty: "中級",
  },
]

const difficultyStyles: Record<string, string> = {
  初級: "bg-success/10 text-success",
  中級: "bg-warning/10 text-warning",
  上級: "bg-orange/10 text-orange",
}

// フィルターIDとタグのマッピング
const filterTagMapping: Record<string, string[]> = {
  all: [],
  entra: ["Entra ID", "Azure AD", "条件付きアクセス", "ID管理"],
  intune: ["Intune", "デバイス管理", "MDM", "エンドポイント"],
  azure: ["Azure", "リソースグループ", "クラウド"],
  m365: ["Microsoft 365", "M365", "Office"],
  sharepoint: ["SharePoint", "ドキュメント管理", "サイト"],
  teams: ["Teams", "チャット", "会議", "コラボレーション"],
  power: ["Power Platform", "Power Apps", "Power Automate", "Power BI"],
  defender: ["Defender", "セキュリティ", "脅威対策", "EDR"],
  windows: ["Windows", "OS", "デスクトップ"],
  copilot: ["Copilot", "AI", "生成AI"],
  other: ["AWS", "Google Cloud", "GCP", "その他"],
}

export function KnowledgeList() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const searchQuery = searchParams.get("q") || ""
  const activeFilter = searchParams.get("filter") || "all"
  const activeSort = searchParams.get("sort") || "newest"
  const currentPage = parseInt(searchParams.get("page") || "1", 10)
  const { user } = useAuth()

  // API検索の状態管理
  const [apiResults, setApiResults] = useState<SearchResult[]>([])
  const [webResults, setWebResults] = useState<WebSearchResult[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasSearched, setHasSearched] = useState(false)

  // お気に入り・ブックマーク状態
  const [favorites, setFavorites] = useState<Set<number>>(new Set())
  const [bookmarks, setBookmarks] = useState<Set<number>>(new Set())

  // ユーザーのお気に入り・ブックマーク状態を取得
  useEffect(() => {
    const loadUserData = async () => {
      if (!user) {
        setFavorites(new Set())
        setBookmarks(new Set())
        return
      }

      // 各アイテムのお気に入り・ブックマーク状態をチェック
      const favoriteChecks = knowledgeItems.map(item => isFavorite(user.uid, item.id))
      const bookmarkChecks = knowledgeItems.map(item => isBookmarked(user.uid, item.id))

      const [favResults, bookResults] = await Promise.all([
        Promise.all(favoriteChecks),
        Promise.all(bookmarkChecks),
      ])

      const newFavorites = new Set<number>()
      const newBookmarks = new Set<number>()

      knowledgeItems.forEach((item, index) => {
        if (favResults[index]) newFavorites.add(item.id)
        if (bookResults[index]) newBookmarks.add(item.id)
      })

      setFavorites(newFavorites)
      setBookmarks(newBookmarks)
    }

    loadUserData()
  }, [user])

  // お気に入り切り替え
  const toggleFavorite = useCallback(async (e: React.MouseEvent, item: typeof knowledgeItems[0]) => {
    e.preventDefault()
    e.stopPropagation()
    if (!user) return

    const isFav = favorites.has(item.id)
    try {
      if (isFav) {
        await removeFavorite(user.uid, item.id)
        setFavorites(prev => {
          const newSet = new Set(prev)
          newSet.delete(item.id)
          return newSet
        })
      } else {
        await addFavorite(user.uid, { id: item.id, title: item.title, excerpt: item.excerpt })
        setFavorites(prev => new Set(prev).add(item.id))
      }
    } catch (error) {
      console.error('Error toggling favorite:', error)
    }
  }, [user, favorites])

  // ブックマーク切り替え
  const toggleBookmark = useCallback(async (e: React.MouseEvent, item: typeof knowledgeItems[0]) => {
    e.preventDefault()
    e.stopPropagation()
    if (!user) return

    const isBook = bookmarks.has(item.id)
    try {
      if (isBook) {
        await removeBookmark(user.uid, item.id)
        setBookmarks(prev => {
          const newSet = new Set(prev)
          newSet.delete(item.id)
          return newSet
        })
      } else {
        await addBookmark(user.uid, { id: item.id, title: item.title, excerpt: item.excerpt })
        setBookmarks(prev => new Set(prev).add(item.id))
      }
    } catch (error) {
      console.error('Error toggling bookmark:', error)
    }
  }, [user, bookmarks])

  // 検索クエリが変更されたらAPIを呼び出す
  useEffect(() => {
    if (!searchQuery) {
      setApiResults([])
      setWebResults([])
      setHasSearched(false)
      setError(null)
      return
    }

    const fetchResults = async () => {
      setIsLoading(true)
      setError(null)
      setHasSearched(true)

      try {
        // 外部Web検索を優先的に実行
        let webSearchResults: WebSearchResult[] = []
        try {
          const webResponse = await searchWeb(searchQuery, 8)
          webSearchResults = webResponse.results || []
        } catch (webErr) {
          console.warn("Web search failed:", webErr)
        }

        // Web検索の結果がある場合はそれを使用
        if (webSearchResults.length > 0) {
          setWebResults(webSearchResults)
          setApiResults([])
        } else {
          // Web検索の結果がない場合のみナレッジベースを検索
          const knowledgeResponse = await searchKnowledge(searchQuery, 10)
          const sortedResults = (knowledgeResponse.results || []).sort((a, b) => {
            const relevanceA = a.relevance || 0
            const relevanceB = b.relevance || 0
            return relevanceB - relevanceA
          })

          const RELEVANCE_THRESHOLD = 0.3
          const relevantResults = sortedResults.filter(r => (r.relevance || 0) >= RELEVANCE_THRESHOLD)

          setApiResults(relevantResults)
          setWebResults([])
        }
      } catch (err) {
        console.error("Search error:", err)
        setError("検索中にエラーが発生しました。バックエンドが起動しているか確認してください。")
        setApiResults([])
        setWebResults([])
      } finally {
        setIsLoading(false)
      }
    }

    fetchResults()
  }, [searchQuery])

  // ローカルデータのフィルタリング（検索していない場合のみ使用）
  const filteredAndSortedItems = useMemo(() => {
    let items = [...knowledgeItems]

    // カテゴリフィルター
    if (activeFilter !== "all") {
      const filterTags = filterTagMapping[activeFilter] || []
      items = items.filter((item) =>
        item.tags.some((tag) => filterTags.some((filterTag) => tag.includes(filterTag)))
      )
    }

    // ソート
    switch (activeSort) {
      case "popular":
        items.sort((a, b) => b.votes - a.votes)
        break
      case "views":
        items.sort((a, b) => b.views - a.views)
        break
      case "updated":
      case "newest":
      default:
        // デフォルトの順序を維持（新着順）
        break
    }

    return items
  }, [activeFilter, activeSort])

  // ページネーション計算
  const totalPages = Math.ceil(filteredAndSortedItems.length / ITEMS_PER_PAGE)
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE
  const endIndex = startIndex + ITEMS_PER_PAGE
  const paginatedItems = filteredAndSortedItems.slice(startIndex, endIndex)

  // ページ変更ハンドラー
  const handlePageChange = useCallback((page: number) => {
    const params = new URLSearchParams(searchParams.toString())
    if (page === 1) {
      params.delete("page")
    } else {
      params.set("page", page.toString())
    }
    const queryString = params.toString()
    router.push(queryString ? `/?${queryString}` : "/")
  }, [router, searchParams])

  // ページ番号配列を生成
  const getPageNumbers = () => {
    const pages: (number | string)[] = []
    const showEllipsis = totalPages > 7

    if (!showEllipsis) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      if (currentPage <= 4) {
        for (let i = 1; i <= 5; i++) pages.push(i)
        pages.push("...")
        pages.push(totalPages)
      } else if (currentPage >= totalPages - 3) {
        pages.push(1)
        pages.push("...")
        for (let i = totalPages - 4; i <= totalPages; i++) pages.push(i)
      } else {
        pages.push(1)
        pages.push("...")
        for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push(i)
        pages.push("...")
        pages.push(totalPages)
      }
    }
    return pages
  }

  // ローディング表示
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-muted-foreground">
          「{searchQuery}」を検索中...
        </p>
      </div>
    )
  }

  // API検索結果の表示
  if (hasSearched && searchQuery) {
    // API検索結果がある場合
    if (apiResults.length > 0) {
      return (
        <div className="space-y-0">
          <div className="mb-4 text-sm text-muted-foreground">
            「{searchQuery}」の検索結果: {apiResults.length}件
          </div>
          {apiResults.map((result, index) => (
            <article
              key={result.id || index}
              className={cn(
                "flex gap-4 py-4 hover:bg-muted/50 transition-colors cursor-pointer px-2 -mx-2 rounded-lg",
                index !== apiResults.length - 1 && "border-b border-border",
              )}
            >
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-medium text-primary hover:text-primary/80 line-clamp-2 leading-snug mb-2">
                  {result.metadata?.filename || "ナレッジベースの結果"}
                </h3>
                <p className="text-sm text-muted-foreground line-clamp-3 mb-3">
                  {result.content}
                </p>
                {result.relevance && (
                  <Badge variant="secondary" className="text-xs">
                    関連度: {(result.relevance * 100).toFixed(0)}%
                  </Badge>
                )}
              </div>
            </article>
          ))}
        </div>
      )
    }

    // Web検索結果がある場合
    if (webResults.length > 0) {
      return (
        <div className="space-y-0">
          <div className="mb-4 text-sm text-muted-foreground flex items-center gap-2">
            <Globe className="h-4 w-4" />
            「{searchQuery}」のWeb検索結果: {webResults.length}件
          </div>
          {webResults.map((result, index) => (
            <a
              key={index}
              href={result.url}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "block py-4 hover:bg-muted/50 transition-colors cursor-pointer px-2 -mx-2 rounded-lg",
                index !== webResults.length - 1 && "border-b border-border",
              )}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <Globe className="h-4 w-4 text-blue-500" />
                  <Badge variant="outline" className="text-xs">Web</Badge>
                </div>
                <h3 className="text-base font-medium text-primary hover:text-primary/80 line-clamp-2 leading-snug mb-2">
                  {result.title}
                </h3>
                <p className="text-sm text-muted-foreground line-clamp-3 mb-2">
                  {result.snippet || result.content}
                </p>
                <p className="text-xs text-blue-500 truncate">
                  {result.url}
                </p>
              </div>
            </a>
          ))}
        </div>
      )
    }

    // 結果が見つからない場合は関連リンクを表示
    const query = encodeURIComponent(searchQuery)
    const fallbackLinks = [
      { title: `Microsoft Learn で「${searchQuery}」を検索`, url: `https://learn.microsoft.com/ja-jp/search/?terms=${query}`, description: "Microsoft公式ドキュメント" },
      { title: `Microsoft 365 管理センター ヘルプ`, url: "https://learn.microsoft.com/ja-jp/microsoft-365/admin/", description: "M365管理に関する公式ガイド" },
      { title: `Azure ドキュメント`, url: `https://learn.microsoft.com/ja-jp/azure/search/?terms=${query}`, description: "Azureサービスの公式ドキュメント" },
      { title: `Googleで「${searchQuery}」を検索`, url: `https://www.google.com/search?q=${query}+Microsoft`, description: "より広範な検索結果" },
    ]

    return (
      <div className="space-y-4">
        <div className="mb-4 text-sm text-muted-foreground">
          「{searchQuery}」の検索結果は見つかりませんでしたが、以下の参考リンクをご確認ください。
        </div>
        {error && (
          <div className="p-3 rounded-lg bg-warning/10 text-warning text-sm mb-4">
            注: バックエンドサーバーへの接続に問題が発生しています。
          </div>
        )}
        <div className="space-y-0">
          {fallbackLinks.map((link, index) => (
            <a
              key={index}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "block py-4 hover:bg-muted/50 transition-colors cursor-pointer px-2 -mx-2 rounded-lg",
                index !== fallbackLinks.length - 1 && "border-b border-border",
              )}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <Globe className="h-4 w-4 text-blue-500" />
                  <Badge variant="outline" className="text-xs">参考リンク</Badge>
                </div>
                <h3 className="text-base font-medium text-primary hover:text-primary/80 line-clamp-2 leading-snug mb-1">
                  {link.title}
                </h3>
                <p className="text-sm text-muted-foreground mb-2">
                  {link.description}
                </p>
                <p className="text-xs text-blue-500 truncate">
                  {link.url}
                </p>
              </div>
            </a>
          ))}
        </div>
      </div>
    )
  }

  // 検索していない場合はローカルデータを表示
  if (filteredAndSortedItems.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">
          該当するナレッジがありません
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-0">
      {paginatedItems.map((item, index) => (
        <Link key={item.id} href={`/knowledge/${item.id}`}>
          <article
            className={cn(
              "flex gap-4 py-4 hover:bg-muted/50 transition-colors cursor-pointer px-2 -mx-2 rounded-lg",
              index !== paginatedItems.length - 1 && "border-b border-border",
            )}
          >
          {/* 統計情報 */}
          <div className="hidden sm:flex flex-col items-end gap-1 w-20 shrink-0 text-sm">
            <div
              className={cn(
                "flex items-center gap-1 font-medium",
                item.votes > 20 ? "text-success" : "text-muted-foreground",
              )}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
              {item.votes}
            </div>
            <div
              className={cn(
                "flex items-center gap-1 px-2 py-0.5 rounded",
                item.isAnswered ? "bg-success/10 text-success" : "text-muted-foreground",
              )}
            >
              {item.isAnswered && <CheckCircle2 className="h-3.5 w-3.5" />}
              <MessageSquare className="h-3.5 w-3.5" />
              {item.answers}
            </div>
            <div className="flex items-center gap-1 text-muted-foreground">
              <Eye className="h-3.5 w-3.5" />
              {item.views}
            </div>
          </div>

          {/* コンテンツ */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="text-base font-medium text-primary hover:text-primary/80 line-clamp-2 leading-snug flex-1">
                {item.title}
              </h3>
              {/* お気に入り・ブックマークボタン */}
              {user && (
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={(e) => toggleFavorite(e, item)}
                    title={favorites.has(item.id) ? "お気に入りから削除" : "お気に入りに追加"}
                  >
                    <Heart
                      className={cn(
                        "h-4 w-4 transition-colors",
                        favorites.has(item.id) ? "fill-red-500 text-red-500" : "text-muted-foreground hover:text-red-500"
                      )}
                    />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={(e) => toggleBookmark(e, item)}
                    title={bookmarks.has(item.id) ? "ブックマークから削除" : "ブックマークに追加"}
                  >
                    <BookMarked
                      className={cn(
                        "h-4 w-4 transition-colors",
                        bookmarks.has(item.id) ? "fill-blue-500 text-blue-500" : "text-muted-foreground hover:text-blue-500"
                      )}
                    />
                  </Button>
                </div>
              )}
            </div>

            <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{item.excerpt}</p>

            {/* タグ */}
            <div className="flex flex-wrap items-center gap-1.5 mb-3">
              <Badge variant="secondary" className={cn("text-xs", difficultyStyles[item.difficulty])}>
                {item.difficulty}
              </Badge>
              {item.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="text-xs bg-accent text-accent-foreground hover:bg-primary/10 cursor-pointer"
                >
                  <Tag className="h-2.5 w-2.5 mr-1" />
                  {tag}
                </Badge>
              ))}
            </div>

            {/* メタ情報 */}
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <User className="h-3 w-3" />
                {item.author}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {item.date}
              </span>

              {/* モバイル用統計 */}
              <div className="flex sm:hidden items-center gap-2 ml-auto">
                <span className="flex items-center gap-1">
                  <ThumbsUp className="h-3 w-3" />
                  {item.votes}
                </span>
                <span className="flex items-center gap-1">
                  <MessageSquare className="h-3 w-3" />
                  {item.answers}
                </span>
              </div>
            </div>
          </div>
          </article>
        </Link>
      ))}

      {/* ページネーション */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1 pt-6">
          {/* 前へボタン */}
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className={cn(
              "flex items-center gap-1 px-3 h-8 rounded text-sm font-medium transition-colors",
              currentPage === 1
                ? "text-muted-foreground/50 cursor-not-allowed"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <ChevronLeft className="h-4 w-4" />
            前へ
          </button>

          {/* ページ番号 */}
          {getPageNumbers().map((page, index) => (
            typeof page === "number" ? (
              <button
                key={index}
                onClick={() => handlePageChange(page)}
                className={cn(
                  "w-8 h-8 rounded text-sm font-medium transition-colors",
                  page === currentPage
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {page}
              </button>
            ) : (
              <span key={index} className="px-2 text-muted-foreground">...</span>
            )
          ))}

          {/* 次へボタン */}
          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className={cn(
              "flex items-center gap-1 px-3 h-8 rounded text-sm font-medium transition-colors",
              currentPage === totalPages
                ? "text-muted-foreground/50 cursor-not-allowed"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            次へ
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  )
}
