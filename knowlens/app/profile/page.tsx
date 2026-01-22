"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { User, Heart, BookMarked, History, Settings, LogOut, Mail, Calendar } from "lucide-react"
import { Header } from "@/components/header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/components/auth-provider"
import { getUserProfile, getFavorites, getBookmarks, getViewHistory, type UserProfile } from "@/lib/firestore"

export default function ProfilePage() {
  const router = useRouter()
  const { user, loading: authLoading, signOut } = useAuth()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [stats, setStats] = useState({ favorites: 0, bookmarks: 0, history: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/")
    }
  }, [user, authLoading, router])

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return

      try {
        const [userProfile, favorites, bookmarks, history] = await Promise.all([
          getUserProfile(user.uid),
          getFavorites(user.uid),
          getBookmarks(user.uid),
          getViewHistory(user.uid),
        ])

        setProfile(userProfile)
        setStats({
          favorites: favorites.length,
          bookmarks: bookmarks.length,
          history: history.length,
        })
      } catch (error) {
        console.error("Error fetching profile data:", error)
      } finally {
        setLoading(false)
      }
    }

    if (user) {
      fetchData()
    }
  }, [user])

  const handleSignOut = async () => {
    await signOut()
    router.push("/")
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="max-w-4xl mx-auto px-4 py-8">
          <div className="space-y-6">
            <Skeleton className="h-48 w-full" />
            <div className="grid grid-cols-3 gap-4">
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </div>
          </div>
        </main>
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="space-y-6">
          {/* プロフィールカード */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={user.photoURL || undefined} alt={user.displayName || "User"} />
                  <AvatarFallback className="text-2xl">
                    {user.displayName?.charAt(0) || user.email?.charAt(0) || "U"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 text-center sm:text-left">
                  <h1 className="text-2xl font-bold">{user.displayName || "ユーザー"}</h1>
                  <div className="flex items-center justify-center sm:justify-start gap-2 text-muted-foreground mt-1">
                    <Mail className="h-4 w-4" />
                    <span>{user.email}</span>
                  </div>
                  {profile?.createdAt && (
                    <div className="flex items-center justify-center sm:justify-start gap-2 text-muted-foreground mt-1">
                      <Calendar className="h-4 w-4" />
                      <span>
                        {profile.createdAt.toDate().toLocaleDateString("ja-JP")} から利用
                      </span>
                    </div>
                  )}
                </div>
                <Button variant="outline" onClick={handleSignOut} className="gap-2">
                  <LogOut className="h-4 w-4" />
                  ログアウト
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* 統計カード */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link href="/profile/favorites">
              <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-lg bg-red-500/10">
                      <Heart className="h-6 w-6 text-red-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats.favorites}</p>
                      <p className="text-sm text-muted-foreground">お気に入り</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>

            <Link href="/profile/bookmarks">
              <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-lg bg-blue-500/10">
                      <BookMarked className="h-6 w-6 text-blue-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats.bookmarks}</p>
                      <p className="text-sm text-muted-foreground">ブックマーク</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>

            <Link href="/profile/history">
              <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-lg bg-green-500/10">
                      <History className="h-6 w-6 text-green-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats.history}</p>
                      <p className="text-sm text-muted-foreground">閲覧履歴</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>

          {/* クイックアクセス */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">クイックアクセス</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Link href="/profile/favorites">
                  <Button variant="outline" className="w-full justify-start gap-2">
                    <Heart className="h-4 w-4 text-red-500" />
                    お気に入り一覧を見る
                  </Button>
                </Link>
                <Link href="/profile/bookmarks">
                  <Button variant="outline" className="w-full justify-start gap-2">
                    <BookMarked className="h-4 w-4 text-blue-500" />
                    ブックマーク一覧を見る
                  </Button>
                </Link>
                <Link href="/profile/history">
                  <Button variant="outline" className="w-full justify-start gap-2">
                    <History className="h-4 w-4 text-green-500" />
                    閲覧履歴を見る
                  </Button>
                </Link>
                <Link href="/">
                  <Button variant="outline" className="w-full justify-start gap-2">
                    <User className="h-4 w-4" />
                    ナレッジを探す
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
