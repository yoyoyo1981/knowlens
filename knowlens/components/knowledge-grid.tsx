"use client"

import { useState } from "react"
import { Shield, Smartphone, Cloud, Users, ArrowUpRight, Clock, Sparkles, BookOpen, Share2, MessageSquare, Zap, ShieldCheck, Bot } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const categories = [
  { id: "all", label: "すべて", icon: BookOpen },
  { id: "entra", label: "Entra ID", icon: Shield },
  { id: "intune", label: "Intune", icon: Smartphone },
  { id: "azure", label: "Azure", icon: Cloud },
  { id: "m365", label: "M365", icon: Users },
  { id: "sharepoint", label: "SharePoint", icon: Share2 },
  { id: "teams", label: "Teams", icon: MessageSquare },
  { id: "power", label: "Power Platform", icon: Zap },
  { id: "defender", label: "Defender", icon: ShieldCheck },
  { id: "copilot", label: "Copilot", icon: Bot },
]

const knowledgeItems = [
  {
    id: 1,
    title: "Entra IDとは？初心者向け完全ガイド",
    description: "クラウドベースのID管理サービスについてゼロから解説。",
    category: "entra",
    icon: Shield,
    difficulty: "初級",
    readTime: "5分",
    isNew: true,
    isFeatured: true,
  },
  {
    id: 2,
    title: "Intuneでデバイスを登録する方法",
    description: "Windows、iOS、Androidデバイスの登録手順を完全網羅。",
    category: "intune",
    icon: Smartphone,
    difficulty: "中級",
    readTime: "8分",
    isNew: false,
    isFeatured: false,
  },
  {
    id: 3,
    title: "条件付きアクセスポリシーの作成",
    description: "ゼロトラストセキュリティの第一歩を学びましょう。",
    category: "entra",
    icon: Shield,
    difficulty: "中級",
    readTime: "10分",
    isNew: false,
    isFeatured: true,
  },
  {
    id: 4,
    title: "Azure基礎：リソースグループとは",
    description: "Azureの基本概念を実例を交えてわかりやすく解説。",
    category: "azure",
    icon: Cloud,
    difficulty: "初級",
    readTime: "4分",
    isNew: false,
    isFeatured: false,
  },
  {
    id: 5,
    title: "Microsoft 365グループの種類",
    description: "セキュリティグループ、配布グループの違いを解説。",
    category: "m365",
    icon: Users,
    difficulty: "初級",
    readTime: "6分",
    isNew: true,
    isFeatured: false,
  },
  {
    id: 6,
    title: "Intuneコンプライアンスポリシー入門",
    description: "組織のセキュリティ基準を満たすポリシー設定方法。",
    category: "intune",
    icon: Smartphone,
    difficulty: "中級",
    readTime: "12分",
    isNew: false,
    isFeatured: false,
  },
  {
    id: 7,
    title: "SharePointサイトの権限設定",
    description: "チームサイトの権限を適切に管理する方法を解説。",
    category: "sharepoint",
    icon: Share2,
    difficulty: "中級",
    readTime: "10分",
    isNew: true,
    isFeatured: false,
  },
  {
    id: 8,
    title: "Teamsで効率的な会議を実現",
    description: "オンライン会議の設定と生産性向上のテクニック。",
    category: "teams",
    icon: MessageSquare,
    difficulty: "初級",
    readTime: "7分",
    isNew: false,
    isFeatured: true,
  },
  {
    id: 9,
    title: "Power Automateで業務自動化",
    description: "日常業務をワークフローで自動化する入門ガイド。",
    category: "power",
    icon: Zap,
    difficulty: "中級",
    readTime: "15分",
    isNew: true,
    isFeatured: false,
  },
  {
    id: 10,
    title: "Defender for Endpoint導入ガイド",
    description: "エンタープライズ向けエンドポイント保護の設定方法。",
    category: "defender",
    icon: ShieldCheck,
    difficulty: "上級",
    readTime: "20分",
    isNew: false,
    isFeatured: false,
  },
  {
    id: 11,
    title: "Copilot for M365活用術",
    description: "AIアシスタントを使って生産性を劇的に向上。",
    category: "copilot",
    icon: Bot,
    difficulty: "初級",
    readTime: "8分",
    isNew: true,
    isFeatured: true,
  },
]

const difficultyStyles: Record<string, { bg: string; text: string }> = {
  初級: { bg: "bg-success/15", text: "text-success" },
  中級: { bg: "bg-warning/15", text: "text-warning" },
  上級: { bg: "bg-destructive/15", text: "text-destructive" },
}

const categoryStyles: Record<string, { bg: string; border: string; icon: string }> = {
  entra: { bg: "bg-chart-1/10", border: "border-chart-1/30", icon: "text-chart-1" },
  intune: { bg: "bg-chart-2/10", border: "border-chart-2/30", icon: "text-chart-2" },
  azure: { bg: "bg-chart-3/10", border: "border-chart-3/30", icon: "text-chart-3" },
  m365: { bg: "bg-chart-4/10", border: "border-chart-4/30", icon: "text-chart-4" },
  sharepoint: { bg: "bg-teal-500/10", border: "border-teal-500/30", icon: "text-teal-500" },
  teams: { bg: "bg-violet-500/10", border: "border-violet-500/30", icon: "text-violet-500" },
  power: { bg: "bg-amber-500/10", border: "border-amber-500/30", icon: "text-amber-500" },
  defender: { bg: "bg-red-500/10", border: "border-red-500/30", icon: "text-red-500" },
  copilot: { bg: "bg-pink-500/10", border: "border-pink-500/30", icon: "text-pink-500" },
}

export function KnowledgeGrid() {
  const [activeTab, setActiveTab] = useState("all")

  const filteredItems =
    activeTab === "all" ? knowledgeItems : knowledgeItems.filter((item) => item.category === activeTab)

  return (
    <section className="py-8">
      {/* セクションヘッダー */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-2">ナレッジを探す</h2>
          <p className="text-muted-foreground">プロダクト別に整理されたナレッジベース</p>
        </div>
        <Button variant="ghost" className="text-primary gap-1 hover:bg-accent">
          すべて見る
          <ArrowUpRight className="h-4 w-4" />
        </Button>
      </div>

      {/* カテゴリタブ */}
      <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2 scrollbar-hide">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveTab(cat.id)}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap",
              activeTab === cat.id
                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                : "bg-card border border-border hover:bg-accent text-muted-foreground hover:text-foreground",
            )}
          >
            <cat.icon className="h-4 w-4" />
            {cat.label}
          </button>
        ))}
      </div>

      {/* グリッド */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredItems.map((item) => {
          const styles = categoryStyles[item.category]
          const diffStyle = difficultyStyles[item.difficulty]

          return (
            <Card
              key={item.id}
              className={cn(
                "group cursor-pointer transition-all duration-300 border-border/50 bg-card/50 backdrop-blur-sm hover:bg-card hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 overflow-hidden",
                item.isFeatured && "ring-1 ring-primary/20",
              )}
            >
              <CardContent className="p-5">
                {/* ヘッダー */}
                <div className="flex items-start justify-between mb-4">
                  <div className={cn("p-2.5 rounded-xl", styles.bg, "border", styles.border)}>
                    <item.icon className={cn("h-5 w-5", styles.icon)} />
                  </div>
                  <div className="flex items-center gap-2">
                    {item.isNew && (
                      <Badge className="bg-primary/10 text-primary border-0 text-[10px] uppercase tracking-wider">
                        New
                      </Badge>
                    )}
                    {item.isFeatured && <Sparkles className="h-4 w-4 text-primary" />}
                  </div>
                </div>

                {/* コンテンツ */}
                <h3 className="font-semibold text-foreground mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                  {item.title}
                </h3>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-4">{item.description}</p>

                {/* フッター */}
                <div className="flex items-center justify-between pt-4 border-t border-border/50">
                  <Badge variant="secondary" className={cn(diffStyle.bg, diffStyle.text, "border-0 text-xs")}>
                    {item.difficulty}
                  </Badge>
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    {item.readTime}
                  </span>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </section>
  )
}
