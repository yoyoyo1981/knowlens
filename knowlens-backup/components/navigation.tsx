"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  MessageCircle,
  Book,
  Brain,
  Upload,
  Moon,
  Sun,
  LogOut,
  Sparkles
} from "lucide-react"
import { useTheme } from "next-themes"
import { Button } from "./ui/button"
import { Badge } from "./ui/badge"

interface NavigationProps {
  reviewCount?: number
}

const navItems = [
  { href: "/chat", icon: MessageCircle, label: "質問する", description: "AIに質問" },
  { href: "/glossary", icon: Book, label: "用語集", description: "IT用語を検索" },
  { href: "/review", icon: Brain, label: "復習", description: "フラッシュカード" },
  { href: "/upload", icon: Upload, label: "資料追加", description: "ナレッジ追加" },
]

export function Navigation({ reviewCount = 0 }: NavigationProps) {
  const pathname = usePathname()
  const { theme, setTheme } = useTheme()

  return (
    <aside className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-card">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 border-b px-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
          <Sparkles className="h-4 w-4 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-lg font-bold gradient-text">Knowlens</h1>
          <p className="text-[10px] text-muted-foreground">ITナレッジを、もっとクリアに</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href
          const Icon = item.icon
          const showBadge = item.href === "/review" && reviewCount > 0

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{item.label}</span>
                  {showBadge && (
                    <Badge variant="destructive" className="h-5 px-1.5 text-[10px]">
                      {reviewCount}
                    </Badge>
                  )}
                </div>
                <p className="text-[10px] text-muted-foreground">{item.description}</p>
              </div>
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="border-t p-4 space-y-2">
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          {theme === "dark" ? (
            <>
              <Sun className="h-4 w-4" />
              ライトモード
            </>
          ) : (
            <>
              <Moon className="h-4 w-4" />
              ダークモード
            </>
          )}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 text-muted-foreground"
        >
          <LogOut className="h-4 w-4" />
          ログアウト
        </Button>
      </div>
    </aside>
  )
}
