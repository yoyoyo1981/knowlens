"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import {
  Plus,
  Trash2,
  RefreshCw,
  Globe,
  FileText,
  Loader2,
  CheckCircle,
  XCircle,
  ArrowLeft,
  Database,
  Link2,
  FolderUp,
  BookOpen,
  Sparkles,
} from "lucide-react"
import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  getDocuments,
  ingestUrl,
  batchIngestUrls,
  crawlAndIngest,
  deleteDocument,
  Document,
  getMSLearnCategories,
  importMSLearnCategory,
  getGlossaryGenCategories,
  generateGlossaryTerms,
  MSLearnCategory,
  MSLearnImportResult,
  GlossaryGenCategory,
  GeneratedTerm,
} from "@/lib/api"

// プリセットURL（Microsoft Learn）
const PRESET_URLS = {
  "Entra ID": [
    "https://learn.microsoft.com/ja-jp/entra/fundamentals/whatis",
    "https://learn.microsoft.com/ja-jp/entra/identity/authentication/overview-authentication",
    "https://learn.microsoft.com/ja-jp/entra/identity/conditional-access/overview",
    "https://learn.microsoft.com/ja-jp/entra/identity/managed-identities-azure-resources/overview",
  ],
  "Intune": [
    "https://learn.microsoft.com/ja-jp/mem/intune/fundamentals/what-is-intune",
    "https://learn.microsoft.com/ja-jp/mem/intune/fundamentals/get-started-with-intune",
    "https://learn.microsoft.com/ja-jp/mem/intune/enrollment/device-enrollment",
    "https://learn.microsoft.com/ja-jp/mem/intune/protect/device-compliance-get-started",
  ],
  "Defender": [
    "https://learn.microsoft.com/ja-jp/defender-for-cloud/defender-for-cloud-introduction",
    "https://learn.microsoft.com/ja-jp/defender-endpoint/microsoft-defender-endpoint",
    "https://learn.microsoft.com/ja-jp/defender-office-365/mdo-about",
  ],
  "Copilot": [
    "https://learn.microsoft.com/ja-jp/copilot/overview",
    "https://learn.microsoft.com/ja-jp/copilot/microsoft-365/microsoft-365-copilot-overview",
    "https://learn.microsoft.com/ja-jp/copilot/security/microsoft-security-copilot",
  ],
}

export default function AdminPage() {
  // ドキュメント一覧
  const [documents, setDocuments] = useState<Document[]>([])
  const [isLoadingDocs, setIsLoadingDocs] = useState(true)

  // 単一URL追加
  const [singleUrl, setSingleUrl] = useState("")
  const [singleTitle, setSingleTitle] = useState("")
  const [isAddingSingle, setIsAddingSingle] = useState(false)

  // 一括URL追加
  const [batchUrls, setBatchUrls] = useState("")
  const [batchCategory, setBatchCategory] = useState("")
  const [isAddingBatch, setIsAddingBatch] = useState(false)
  const [batchResults, setBatchResults] = useState<{ url: string; status: string; error?: string }[]>([])

  // クローリング
  const [crawlUrl, setCrawlUrl] = useState("")
  const [crawlMaxPages, setCrawlMaxPages] = useState("10")
  const [crawlCategory, setCrawlCategory] = useState("")
  const [isCrawling, setIsCrawling] = useState(false)
  const [crawlResults, setCrawlResults] = useState<{ url: string; title: string; status: string; error?: string }[]>([])

  // 削除中のドキュメント
  const [deletingFilename, setDeletingFilename] = useState<string | null>(null)

  // メッセージ
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  // MS Learn一括インポート
  const [mslearnCategories, setMslearnCategories] = useState<MSLearnCategory[]>([])
  const [selectedMslearnCategory, setSelectedMslearnCategory] = useState("")
  const [mslearnMaxPages, setMslearnMaxPages] = useState("5")
  const [isImportingMslearn, setIsImportingMslearn] = useState(false)
  const [mslearnResults, setMslearnResults] = useState<MSLearnImportResult[]>([])

  // 用語集自動生成
  const [glossaryCategories, setGlossaryCategories] = useState<GlossaryGenCategory[]>([])
  const [selectedGlossaryCategory, setSelectedGlossaryCategory] = useState("")
  const [glossaryCount, setGlossaryCount] = useState("10")
  const [isGeneratingGlossary, setIsGeneratingGlossary] = useState(false)
  const [generatedTerms, setGeneratedTerms] = useState<GeneratedTerm[]>([])

  // ドキュメント一覧を取得
  const loadDocuments = async () => {
    setIsLoadingDocs(true)
    try {
      const data = await getDocuments()
      setDocuments(data.documents)
    } catch (err) {
      console.error("Failed to load documents:", err)
      setMessage({ type: "error", text: "ドキュメントの取得に失敗しました" })
    } finally {
      setIsLoadingDocs(false)
    }
  }

  useEffect(() => {
    loadDocuments()
    loadMslearnCategories()
    loadGlossaryCategories()
  }, [])

  // MS Learnカテゴリを読み込み
  const loadMslearnCategories = async () => {
    try {
      const data = await getMSLearnCategories()
      setMslearnCategories(data.categories)
    } catch (err) {
      console.error("Failed to load MS Learn categories:", err)
    }
  }

  // 用語集カテゴリを読み込み
  const loadGlossaryCategories = async () => {
    try {
      const data = await getGlossaryGenCategories()
      setGlossaryCategories(data.categories)
    } catch (err) {
      console.error("Failed to load glossary categories:", err)
    }
  }

  // 単一URL追加
  const handleAddSingleUrl = async () => {
    if (!singleUrl.trim()) return

    setIsAddingSingle(true)
    setMessage(null)

    try {
      const result = await ingestUrl(singleUrl, singleTitle || undefined)
      setMessage({ type: "success", text: `「${result.title}」を追加しました（${result.chunks_added}チャンク）` })
      setSingleUrl("")
      setSingleTitle("")
      loadDocuments()
    } catch (err) {
      console.error("Failed to add URL:", err)
      setMessage({ type: "error", text: "URLの追加に失敗しました" })
    } finally {
      setIsAddingSingle(false)
    }
  }

  // 一括URL追加
  const handleBatchAdd = async () => {
    const urls = batchUrls
      .split("\n")
      .map((url) => url.trim())
      .filter((url) => url.length > 0)

    if (urls.length === 0) return

    setIsAddingBatch(true)
    setMessage(null)
    setBatchResults([])

    try {
      const result = await batchIngestUrls(urls, batchCategory || undefined)
      setBatchResults(result.results)
      setMessage({
        type: result.failed_count === 0 ? "success" : "error",
        text: `${result.success_count}件成功、${result.failed_count}件失敗`,
      })
      if (result.success_count > 0) {
        loadDocuments()
      }
    } catch (err) {
      console.error("Failed to batch add:", err)
      setMessage({ type: "error", text: "一括追加に失敗しました" })
    } finally {
      setIsAddingBatch(false)
    }
  }

  // プリセットURLを追加
  const handleAddPreset = (category: string) => {
    const urls = PRESET_URLS[category as keyof typeof PRESET_URLS]
    if (urls) {
      setBatchUrls(urls.join("\n"))
      setBatchCategory(category)
    }
  }

  // MS Learn一括インポート
  const handleMslearnImport = async (dryRun: boolean = false) => {
    if (!selectedMslearnCategory) return

    setIsImportingMslearn(true)
    setMessage(null)
    setMslearnResults([])

    try {
      const result = await importMSLearnCategory(
        selectedMslearnCategory,
        parseInt(mslearnMaxPages) || 5,
        dryRun
      )
      setMslearnResults(result.results)

      if (dryRun) {
        setMessage({
          type: "success",
          text: `プレビュー完了: ${result.total_urls}件のURL`
        })
      } else {
        setMessage({
          type: "success",
          text: `インポート完了: ${result.total_pages}ページ, ${result.total_chunks}チャンク`
        })
        loadDocuments()
      }
    } catch (err) {
      console.error("Failed to import MS Learn:", err)
      setMessage({ type: "error", text: "MS Learnインポートに失敗しました" })
    } finally {
      setIsImportingMslearn(false)
    }
  }

  // 用語集自動生成
  const handleGenerateGlossary = async (apply: boolean = false) => {
    if (!selectedGlossaryCategory) return

    setIsGeneratingGlossary(true)
    setMessage(null)
    setGeneratedTerms([])

    try {
      const result = await generateGlossaryTerms(
        selectedGlossaryCategory,
        parseInt(glossaryCount) || 10,
        apply
      )
      setGeneratedTerms(result.terms)

      if (apply) {
        setMessage({
          type: "success",
          text: `${result.added_count}件の用語を追加しました`
        })
      } else {
        setMessage({
          type: "success",
          text: `${result.generated_count}件の用語を生成しました（プレビュー）`
        })
      }
    } catch (err) {
      console.error("Failed to generate glossary:", err)
      setMessage({ type: "error", text: "用語生成に失敗しました" })
    } finally {
      setIsGeneratingGlossary(false)
    }
  }

  // クローリング実行
  const handleCrawl = async () => {
    if (!crawlUrl.trim()) return

    setIsCrawling(true)
    setMessage(null)
    setCrawlResults([])

    try {
      const result = await crawlAndIngest(
        crawlUrl,
        parseInt(crawlMaxPages) || 10,
        crawlCategory || undefined,
        true
      )
      setCrawlResults(result.results)
      setMessage({
        type: result.failed_count === 0 ? "success" : "error",
        text: `${result.success_count}ページ取得成功、${result.failed_count}ページ失敗`,
      })
      if (result.success_count > 0) {
        loadDocuments()
      }
    } catch (err) {
      console.error("Failed to crawl:", err)
      setMessage({ type: "error", text: "クローリングに失敗しました" })
    } finally {
      setIsCrawling(false)
    }
  }

  // ドキュメント削除
  const handleDelete = async (filename: string) => {
    if (!confirm(`「${filename}」を削除しますか？`)) return

    setDeletingFilename(filename)
    try {
      await deleteDocument(filename)
      setMessage({ type: "success", text: "ドキュメントを削除しました" })
      loadDocuments()
    } catch (err) {
      console.error("Failed to delete:", err)
      setMessage({ type: "error", text: "削除に失敗しました" })
    } finally {
      setDeletingFilename(null)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* ヘッダー */}
        <div className="flex items-center gap-4 mb-6">
          <Link href="/">
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              戻る
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground">ナレッジ管理</h1>
            <p className="text-sm text-muted-foreground">Webページをナレッジベースに追加・管理</p>
          </div>
        </div>

        {/* メッセージ */}
        {message && (
          <div
            className={`mb-6 p-4 rounded-lg flex items-center gap-2 ${
              message.type === "success"
                ? "bg-green-500/10 text-green-500"
                : "bg-red-500/10 text-red-500"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle className="h-5 w-5" />
            ) : (
              <XCircle className="h-5 w-5" />
            )}
            {message.text}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          {/* 左カラム: 追加機能 */}
          <div className="lg:col-span-2">
            <Tabs defaultValue="single" className="w-full">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="single" className="gap-2">
                  <Link2 className="h-4 w-4" />
                  単一URL
                </TabsTrigger>
                <TabsTrigger value="batch" className="gap-2">
                  <FolderUp className="h-4 w-4" />
                  一括追加
                </TabsTrigger>
                <TabsTrigger value="crawl" className="gap-2">
                  <Globe className="h-4 w-4" />
                  クローリング
                </TabsTrigger>
                <TabsTrigger value="mslearn" className="gap-2">
                  <BookOpen className="h-4 w-4" />
                  MS Learn
                </TabsTrigger>
                <TabsTrigger value="glossary" className="gap-2">
                  <Sparkles className="h-4 w-4" />
                  用語生成
                </TabsTrigger>
              </TabsList>

              {/* 単一URL追加 */}
              <TabsContent value="single">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">URLから追加</CardTitle>
                    <CardDescription>
                      Webページの内容を取得してナレッジベースに追加します
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="url">URL</Label>
                      <Input
                        id="url"
                        type="url"
                        placeholder="https://learn.microsoft.com/ja-jp/..."
                        value={singleUrl}
                        onChange={(e) => setSingleUrl(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="title">タイトル（任意）</Label>
                      <Input
                        id="title"
                        placeholder="自動取得されます"
                        value={singleTitle}
                        onChange={(e) => setSingleTitle(e.target.value)}
                      />
                    </div>
                    <Button
                      onClick={handleAddSingleUrl}
                      disabled={isAddingSingle || !singleUrl.trim()}
                      className="w-full"
                    >
                      {isAddingSingle ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          追加中...
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4 mr-2" />
                          追加
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* 一括URL追加 */}
              <TabsContent value="batch">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">一括URL追加</CardTitle>
                    <CardDescription>
                      複数のURLを一度に追加します（1行に1URL）
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* プリセットボタン */}
                    <div className="space-y-2">
                      <Label>プリセット（Microsoft Learn）</Label>
                      <div className="flex flex-wrap gap-2">
                        {Object.keys(PRESET_URLS).map((category) => (
                          <Button
                            key={category}
                            variant="outline"
                            size="sm"
                            onClick={() => handleAddPreset(category)}
                          >
                            {category}
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="batch-urls">URL一覧</Label>
                      <Textarea
                        id="batch-urls"
                        placeholder="https://example.com/page1&#10;https://example.com/page2&#10;https://example.com/page3"
                        value={batchUrls}
                        onChange={(e) => setBatchUrls(e.target.value)}
                        rows={8}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="batch-category">カテゴリ（任意）</Label>
                      <Select value={batchCategory} onValueChange={setBatchCategory}>
                        <SelectTrigger>
                          <SelectValue placeholder="カテゴリを選択" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Entra ID">Entra ID</SelectItem>
                          <SelectItem value="Intune">Intune</SelectItem>
                          <SelectItem value="Defender">Defender</SelectItem>
                          <SelectItem value="Copilot">Copilot</SelectItem>
                          <SelectItem value="Azure">Azure</SelectItem>
                          <SelectItem value="Microsoft 365">Microsoft 365</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <Button
                      onClick={handleBatchAdd}
                      disabled={isAddingBatch || !batchUrls.trim()}
                      className="w-full"
                    >
                      {isAddingBatch ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          追加中...
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4 mr-2" />
                          一括追加
                        </>
                      )}
                    </Button>

                    {/* 結果表示 */}
                    {batchResults.length > 0 && (
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {batchResults.map((result, i) => (
                          <div
                            key={i}
                            className={`text-sm p-2 rounded flex items-center gap-2 ${
                              result.status === "success"
                                ? "bg-green-500/10 text-green-500"
                                : "bg-red-500/10 text-red-500"
                            }`}
                          >
                            {result.status === "success" ? (
                              <CheckCircle className="h-4 w-4 shrink-0" />
                            ) : (
                              <XCircle className="h-4 w-4 shrink-0" />
                            )}
                            <span className="truncate">{result.url}</span>
                            {result.error && (
                              <span className="text-xs">({result.error})</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* クローリング */}
              <TabsContent value="crawl">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">サイトクローリング</CardTitle>
                    <CardDescription>
                      指定URLからリンクをたどって複数ページを取得します
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="crawl-url">開始URL</Label>
                      <Input
                        id="crawl-url"
                        type="url"
                        placeholder="https://learn.microsoft.com/ja-jp/entra/"
                        value={crawlUrl}
                        onChange={(e) => setCrawlUrl(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="max-pages">最大ページ数</Label>
                        <Input
                          id="max-pages"
                          type="number"
                          min="1"
                          max="50"
                          value={crawlMaxPages}
                          onChange={(e) => setCrawlMaxPages(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="crawl-category">カテゴリ（任意）</Label>
                        <Select value={crawlCategory} onValueChange={setCrawlCategory}>
                          <SelectTrigger>
                            <SelectValue placeholder="カテゴリを選択" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Entra ID">Entra ID</SelectItem>
                            <SelectItem value="Intune">Intune</SelectItem>
                            <SelectItem value="Defender">Defender</SelectItem>
                            <SelectItem value="Copilot">Copilot</SelectItem>
                            <SelectItem value="Azure">Azure</SelectItem>
                            <SelectItem value="Microsoft 365">Microsoft 365</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <Button
                      onClick={handleCrawl}
                      disabled={isCrawling || !crawlUrl.trim()}
                      className="w-full"
                    >
                      {isCrawling ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          クローリング中...
                        </>
                      ) : (
                        <>
                          <Globe className="h-4 w-4 mr-2" />
                          クローリング開始
                        </>
                      )}
                    </Button>

                    {/* 結果表示 */}
                    {crawlResults.length > 0 && (
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {crawlResults.map((result, i) => (
                          <div
                            key={i}
                            className={`text-sm p-2 rounded flex items-center gap-2 ${
                              result.status === "success"
                                ? "bg-green-500/10 text-green-500"
                                : "bg-red-500/10 text-red-500"
                            }`}
                          >
                            {result.status === "success" ? (
                              <CheckCircle className="h-4 w-4 shrink-0" />
                            ) : (
                              <XCircle className="h-4 w-4 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-medium">{result.title || result.url}</p>
                              <p className="text-xs truncate text-muted-foreground">{result.url}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* MS Learn一括インポート */}
              <TabsContent value="mslearn">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">MS Learn一括インポート</CardTitle>
                    <CardDescription>
                      Microsoft Learnのドキュメントをカテゴリ単位で一括インポート
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>カテゴリを選択</Label>
                      <Select value={selectedMslearnCategory} onValueChange={setSelectedMslearnCategory}>
                        <SelectTrigger>
                          <SelectValue placeholder="カテゴリを選択" />
                        </SelectTrigger>
                        <SelectContent>
                          {mslearnCategories.map((cat) => (
                            <SelectItem key={cat.key} value={cat.key}>
                              {cat.name} ({cat.url_count} URLs)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {selectedMslearnCategory && (
                      <div className="p-3 bg-muted rounded-lg">
                        <p className="text-sm font-medium mb-2">対象URL:</p>
                        <div className="text-xs text-muted-foreground space-y-1">
                          {mslearnCategories
                            .find((c) => c.key === selectedMslearnCategory)
                            ?.urls.map((url, i) => (
                              <p key={i} className="truncate">• {url}</p>
                            ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="mslearn-max-pages">URLあたりの最大ページ数</Label>
                      <Input
                        id="mslearn-max-pages"
                        type="number"
                        min="1"
                        max="20"
                        value={mslearnMaxPages}
                        onChange={(e) => setMslearnMaxPages(e.target.value)}
                      />
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => handleMslearnImport(true)}
                        disabled={isImportingMslearn || !selectedMslearnCategory}
                        className="flex-1"
                      >
                        {isImportingMslearn ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <FileText className="h-4 w-4 mr-2" />
                        )}
                        プレビュー
                      </Button>
                      <Button
                        onClick={() => handleMslearnImport(false)}
                        disabled={isImportingMslearn || !selectedMslearnCategory}
                        className="flex-1"
                      >
                        {isImportingMslearn ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <BookOpen className="h-4 w-4 mr-2" />
                        )}
                        インポート
                      </Button>
                    </div>

                    {/* 結果表示 */}
                    {mslearnResults.length > 0 && (
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {mslearnResults.map((result, i) => (
                          <div
                            key={i}
                            className={`text-sm p-2 rounded ${
                              result.status === "success" || result.status === "dry_run"
                                ? "bg-green-500/10 text-green-500"
                                : "bg-red-500/10 text-red-500"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              {result.status === "success" || result.status === "dry_run" ? (
                                <CheckCircle className="h-4 w-4 shrink-0" />
                              ) : (
                                <XCircle className="h-4 w-4 shrink-0" />
                              )}
                              <span className="font-medium">{result.name}</span>
                            </div>
                            <p className="text-xs mt-1 text-muted-foreground">
                              {result.status === "dry_run"
                                ? `${result.links_found || 0}件のリンクを発見`
                                : result.status === "success"
                                ? `${result.pages_imported || 0}ページ, ${result.chunks_added || 0}チャンク`
                                : result.error}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* 用語集自動生成 */}
              <TabsContent value="glossary">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">AI用語集自動生成</CardTitle>
                    <CardDescription>
                      AIを使ってIT用語を自動生成し、用語集に追加
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>カテゴリを選択</Label>
                      <Select value={selectedGlossaryCategory} onValueChange={setSelectedGlossaryCategory}>
                        <SelectTrigger>
                          <SelectValue placeholder="カテゴリを選択" />
                        </SelectTrigger>
                        <SelectContent>
                          {glossaryCategories.map((cat) => (
                            <SelectItem key={cat.name} value={cat.name}>
                              {cat.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {selectedGlossaryCategory && (
                      <div className="p-3 bg-muted rounded-lg">
                        <p className="text-sm font-medium mb-1">
                          {glossaryCategories.find((c) => c.name === selectedGlossaryCategory)?.description}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          サンプル: {glossaryCategories.find((c) => c.name === selectedGlossaryCategory)?.sample_terms.join(", ")}
                        </p>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="glossary-count">生成する用語数</Label>
                      <Input
                        id="glossary-count"
                        type="number"
                        min="1"
                        max="30"
                        value={glossaryCount}
                        onChange={(e) => setGlossaryCount(e.target.value)}
                      />
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => handleGenerateGlossary(false)}
                        disabled={isGeneratingGlossary || !selectedGlossaryCategory}
                        className="flex-1"
                      >
                        {isGeneratingGlossary ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <FileText className="h-4 w-4 mr-2" />
                        )}
                        プレビュー
                      </Button>
                      <Button
                        onClick={() => handleGenerateGlossary(true)}
                        disabled={isGeneratingGlossary || !selectedGlossaryCategory}
                        className="flex-1"
                      >
                        {isGeneratingGlossary ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Sparkles className="h-4 w-4 mr-2" />
                        )}
                        生成して追加
                      </Button>
                    </div>

                    {/* 生成結果表示 */}
                    {generatedTerms.length > 0 && (
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        <p className="text-sm font-medium">生成された用語:</p>
                        {generatedTerms.map((term, i) => (
                          <div
                            key={i}
                            className="text-sm p-3 rounded bg-muted"
                          >
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-bold">{term.term}</span>
                              <span className="text-xs text-muted-foreground">({term.reading})</span>
                            </div>
                            <p className="text-xs text-muted-foreground mb-1">
                              {term.short_description}
                            </p>
                            <p className="text-xs">
                              {term.detailed_description}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* 右カラム: ドキュメント一覧 */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Database className="h-5 w-5" />
                    登録済みドキュメント
                  </CardTitle>
                  <Button variant="ghost" size="icon" onClick={loadDocuments}>
                    <RefreshCw className={`h-4 w-4 ${isLoadingDocs ? "animate-spin" : ""}`} />
                  </Button>
                </div>
                <CardDescription>
                  {documents.length}件のドキュメントが登録されています
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingDocs ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : documents.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>ドキュメントがありません</p>
                    <p className="text-sm">URLを追加してナレッジベースを構築しましょう</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[600px] overflow-y-auto">
                    {documents.map((doc) => (
                      <div
                        key={doc.filename}
                        className="p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium truncate">{doc.filename}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="secondary" className="text-xs">
                                {doc.type}
                              </Badge>
                              {doc.category && (
                                <Badge variant="outline" className="text-xs">
                                  {doc.category}
                                </Badge>
                              )}
                              <span className="text-xs text-muted-foreground">
                                {doc.chunk_count}チャンク
                              </span>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="shrink-0 text-destructive hover:text-destructive"
                            onClick={() => handleDelete(doc.filename)}
                            disabled={deletingFilename === doc.filename}
                          >
                            {deletingFilename === doc.filename ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
