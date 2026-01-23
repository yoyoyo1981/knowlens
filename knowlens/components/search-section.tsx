"use client"

import { useState, useCallback } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Shield, Smartphone, Cloud, Users, LayoutGrid, Search, Sparkles, Command, Share2, MessageSquare, Zap, ShieldCheck, Monitor, Bot, Database, Globe } from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

const filters = [
  { id: "all", label: "すべて", icon: LayoutGrid, count: 256 },
  { id: "entra", label: "Entra ID", icon: Shield, count: 42 },
  { id: "intune", label: "Intune", icon: Smartphone, count: 38 },
  { id: "azure", label: "Azure", icon: Cloud, count: 45 },
  { id: "m365", label: "Microsoft 365", icon: Users, count: 35 },
  { id: "sharepoint", label: "SharePoint", icon: Share2, count: 28 },
  { id: "teams", label: "Teams", icon: MessageSquare, count: 32 },
  { id: "power", label: "Power Platform", icon: Zap, count: 24 },
  { id: "defender", label: "Defender", icon: ShieldCheck, count: 22 },
  { id: "windows", label: "Windows", icon: Monitor, count: 40 },
  { id: "copilot", label: "Copilot", icon: Bot, count: 30 },
  { id: "other", label: "その他", icon: Globe, count: 20 },
]

const sortOptions = [
  { id: "newest", label: "新着順" },
  { id: "popular", label: "人気順" },
  { id: "views", label: "閲覧数" },
  { id: "updated", label: "更新日" },
]

const suggestions = ["条件付きアクセスの設定方法", "IntuneでのiPhone登録", "MFAの有効化手順"]

export function SearchSection() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "")
  const [activeFilter, setActiveFilter] = useState(searchParams.get("filter") || "all")
  const [activeSort, setActiveSort] = useState(searchParams.get("sort") || "newest")
  const [searchFocused, setSearchFocused] = useState(false)

  const updateSearchParams = useCallback((params: { q?: string; filter?: string; sort?: string }) => {
    const current = new URLSearchParams(searchParams.toString())

    Object.entries(params).forEach(([key, value]) => {
      if (value && value !== "all" && value !== "newest" && value !== "") {
        current.set(key, value)
      } else {
        current.delete(key)
      }
    })

    const queryString = current.toString()
    router.push(queryString ? `/?${queryString}` : "/")
  }, [router, searchParams])

  const handleSearch = () => {
    updateSearchParams({ q: searchQuery, filter: activeFilter, sort: activeSort })
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch()
    }
  }

  const handleSuggestionClick = (suggestion: string) => {
    setSearchQuery(suggestion)
    updateSearchParams({ q: suggestion, filter: activeFilter, sort: activeSort })
  }

  const handleFilterChange = (filterId: string) => {
    setActiveFilter(filterId)
    updateSearchParams({ q: searchQuery, filter: filterId, sort: activeSort })
  }

  const handleSortChange = (sortId: string) => {
    setActiveSort(sortId)
    updateSearchParams({ q: searchQuery, filter: activeFilter, sort: sortId })
  }

  return (
    <div className="border-b border-border pb-4 mb-4">
      <div
        className={cn(
          "relative mb-6 p-6 rounded-xl border-2 transition-all duration-200",
          searchFocused
            ? "border-primary bg-primary/5 shadow-lg shadow-primary/10"
            : "border-border bg-card hover:border-primary/50",
        )}
      >
        {/* 検索ヘッダー */}
        <div className="flex items-center gap-2 mb-3">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10">
            <Sparkles className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">ナレッジを検索</h2>
            <p className="text-xs text-muted-foreground">Entra ID, Intune, Azure など 156件のナレッジから検索</p>
          </div>
        </div>

        {/* 検索入力フィールド */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            type="text"
            placeholder="キーワード、用語、手順を入力..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className={cn(
              "w-full h-14 pl-12 pr-32 text-base rounded-lg border-2 transition-all",
              searchFocused ? "border-primary bg-background" : "border-border bg-secondary/50 hover:border-primary/30",
            )}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2">
            <kbd className="hidden sm:flex items-center gap-1 px-2 py-1 text-xs font-mono text-muted-foreground bg-muted rounded border border-border">
              <Command className="h-3 w-3" />K
            </kbd>
            <Button size="sm" className="h-10 px-4" onClick={handleSearch}>
              検索
            </Button>
          </div>
        </div>

        {/* 検索候補 */}
        <div className="flex flex-wrap items-center gap-2 mt-3">
          <span className="text-xs text-muted-foreground">よく検索される:</span>
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => handleSuggestionClick(suggestion)}
              className="text-xs px-2.5 py-1 rounded-full bg-secondary hover:bg-muted text-secondary-foreground hover:text-foreground transition-colors"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>

      {/* タイトルと統計 */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-semibold text-foreground">ナレッジベース</h1>
        <span className="text-sm text-muted-foreground">156件のナレッジ</span>
      </div>

      {/* フィルタータブ */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {filters.map((filter) => (
          <button
            key={filter.id}
            onClick={() => handleFilterChange(filter.id)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
              activeFilter === filter.id
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-muted",
            )}
          >
            <filter.icon className="h-3.5 w-3.5" />
            {filter.label}
            <span
              className={cn(
                "ml-1 text-xs",
                activeFilter === filter.id ? "text-primary-foreground/80" : "text-muted-foreground",
              )}
            >
              {filter.count}
            </span>
          </button>
        ))}
      </div>

      {/* ソートオプション */}
      <div className="flex items-center gap-1">
        {sortOptions.map((option) => (
          <button
            key={option.id}
            onClick={() => handleSortChange(option.id)}
            className={cn(
              "px-3 py-1 text-sm rounded-md transition-colors",
              activeSort === option.id
                ? "text-foreground font-medium bg-muted"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
