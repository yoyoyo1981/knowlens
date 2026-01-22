"use client"

import { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Search, Loader2, BookOpen, ArrowRight } from "lucide-react"
import { explainTerm, getAllTerms, type Term } from "@/lib/api"

export default function GlossaryPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [terms, setTerms] = useState<Term[]>([])
  const [searchResult, setSearchResult] = useState<Term | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingTerms, setLoadingTerms] = useState(true)

  useEffect(() => {
    getAllTerms()
      .then((data) => setTerms(data.terms))
      .catch(console.error)
      .finally(() => setLoadingTerms(false))
  }, [])

  const handleSearch = async (term?: string) => {
    const termToSearch = term || searchTerm
    if (!termToSearch.trim()) return

    setLoading(true)
    try {
      const result = await explainTerm(termToSearch.trim())
      setSearchResult(result.explanation)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleRelatedTermClick = (term: string) => {
    setSearchTerm(term)
    handleSearch(term)
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">用語集</h1>
          <p className="text-muted-foreground">
            IT用語を検索して、わかりやすい解説を確認できます
          </p>
        </div>

        {/* Search */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="用語を検索（例: MFA、条件付きアクセス）"
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="pl-10"
                />
              </div>
              <Button onClick={() => handleSearch()} disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    検索中
                  </>
                ) : (
                  "解説する"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Search Result */}
        {searchResult && (
          <Card className="mb-6 border-l-4 border-l-green-500 animate-fade-in">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-xl text-green-600 dark:text-green-400">
                    {searchResult.term}
                  </CardTitle>
                  {searchResult.reading && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {searchResult.reading}
                    </p>
                  )}
                </div>
                <Badge variant="success">検索結果</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {searchResult.short_description && (
                <p className="font-medium">{searchResult.short_description}</p>
              )}
              {searchResult.detailed_description && (
                <p className="text-muted-foreground">
                  {searchResult.detailed_description}
                </p>
              )}
              {searchResult.examples && searchResult.examples.length > 0 && (
                <div className="pt-4 border-t">
                  <h4 className="text-sm font-medium mb-2">具体例:</h4>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                    {searchResult.examples.map((ex, i) => (
                      <li key={i}>{ex}</li>
                    ))}
                  </ul>
                </div>
              )}
              {searchResult.related_terms && searchResult.related_terms.length > 0 && (
                <div className="pt-4 border-t">
                  <h4 className="text-sm font-medium mb-2">関連用語:</h4>
                  <div className="flex flex-wrap gap-2">
                    {searchResult.related_terms.map((rt, i) => (
                      <Button
                        key={i}
                        variant="secondary"
                        size="sm"
                        onClick={() => handleRelatedTermClick(rt)}
                        className="gap-1"
                      >
                        {rt}
                        <ArrowRight className="h-3 w-3" />
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Term List */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <BookOpen className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">登録済み用語一覧</h2>
            <Badge variant="secondary">{terms.length}件</Badge>
          </div>

          {loadingTerms ? (
            <Card className="p-8">
              <div className="flex items-center justify-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                用語を読み込み中...
              </div>
            </Card>
          ) : (
            <div className="grid gap-4">
              {terms.map((term, idx) => (
                <Card
                  key={idx}
                  className="hover:shadow-md transition-shadow cursor-pointer group"
                  onClick={() => handleRelatedTermClick(term.term)}
                >
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-primary group-hover:underline">
                            {term.term}
                          </h3>
                          {term.reading && (
                            <span className="text-sm text-muted-foreground">
                              ({term.reading})
                            </span>
                          )}
                        </div>
                        {term.short_description && (
                          <p className="text-sm">{term.short_description}</p>
                        )}
                        {term.related_terms && term.related_terms.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-2">
                            {term.related_terms.slice(0, 3).map((rt, i) => (
                              <Badge key={i} variant="outline" className="text-xs">
                                {rt}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
