"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  MessageCircle,
  Book,
  Brain,
  Upload,
  Sparkles,
  ArrowRight,
  Shield,
  Zap,
  Users
} from "lucide-react"

const features = [
  {
    icon: MessageCircle,
    title: "AIに質問",
    description: "Entra ID、Intuneなど、専門的な内容も初心者にわかりやすく解説",
  },
  {
    icon: Book,
    title: "用語集",
    description: "IT用語を検索して、すぐに理解。関連用語も一緒に学べる",
  },
  {
    icon: Brain,
    title: "復習機能",
    description: "間隔反復学習でIT知識を定着。効率的に記憶できる",
  },
  {
    icon: Upload,
    title: "資料追加",
    description: "社内資料をアップロードして、独自のナレッジベースを構築",
  },
]

const benefits = [
  {
    icon: Zap,
    title: "すぐに理解",
    description: "難しい専門用語もAIがわかりやすく解説",
  },
  {
    icon: Shield,
    title: "セキュア",
    description: "社内資料は安全に管理。認証機能で保護",
  },
  {
    icon: Users,
    title: "チーム共有",
    description: "ナレッジを共有して、チーム全体のスキルアップ",
  },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/10" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />

        <div className="relative max-w-6xl mx-auto px-4 py-24 sm:py-32">
          <div className="text-center space-y-8">
            {/* Logo */}
            <div className="flex justify-center">
              <div className="flex items-center gap-3 px-4 py-2 rounded-full glass">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
                  <Sparkles className="h-5 w-5 text-primary-foreground" />
                </div>
                <span className="text-2xl font-bold gradient-text">Knowlens</span>
              </div>
            </div>

            {/* Headline */}
            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight">
                ITナレッジを、
                <br />
                <span className="gradient-text">もっとクリアに</span>
              </h1>
              <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">
                新人エンジニア向けのスマートナレッジベース。
                <br />
                Entra ID、Intuneなどの専門知識をAIがわかりやすく解説します。
              </p>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" variant="glow" asChild>
                <Link href="/chat">
                  今すぐ始める
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/glossary">
                  用語集を見る
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-muted/30">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">主な機能</h2>
            <p className="text-muted-foreground">
              IT学習をサポートする4つの機能
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, i) => (
              <Card key={i} className="group hover:shadow-lg transition-all hover:-translate-y-1">
                <CardHeader>
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle>{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{feature.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-24">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">なぜKnowlens？</h2>
            <p className="text-muted-foreground">
              IT学習をもっと効率的に
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {benefits.map((benefit, i) => (
              <div key={i} className="text-center space-y-4">
                <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
                  <benefit.icon className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold">{benefit.title}</h3>
                <p className="text-muted-foreground">{benefit.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-muted/30">
        <div className="max-w-3xl mx-auto px-4 text-center space-y-8">
          <h2 className="text-3xl font-bold">
            今すぐ始めましょう
          </h2>
          <p className="text-lg text-muted-foreground">
            ITの知識を、もっと身近に。
            <br />
            Knowlensで効率的に学習を始めましょう。
          </p>
          <Button size="lg" variant="glow" asChild>
            <Link href="/chat">
              無料で始める
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <span className="font-semibold">Knowlens</span>
          </div>
          <p className="text-sm text-muted-foreground">
            &copy; 2024 Knowlens. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  )
}
