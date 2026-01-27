/**
 * Backend API Client
 * バックエンドAPI（FastAPI）との通信を行うクライアント
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

export interface SearchResult {
  id: string
  content: string
  metadata: {
    filename: string
    source_path?: string
    chunk_index?: number
  }
  relevance?: number
}

export interface SearchResponse {
  query: string
  results: SearchResult[]
}

export interface WebSearchResult {
  title: string
  url: string
  snippet: string
  content?: string
}

export interface WebSearchResponse {
  query: string
  results: WebSearchResult[]
}

export interface AskResponse {
  answer: string
  sources: { filename: string; relevance?: number | null }[]
  query: string
  context_used: number
  cached?: boolean  // Web検索結果がキャッシュされたかどうか
  from_cache?: boolean  // ローカルキャッシュから回答されたかどうか
}

export interface StatsResponse {
  total_documents: number
  total_chunks: number
  documents_list: string[]
}

export interface HealthResponse {
  status: string
  version: string
}

/**
 * ナレッジベースを検索
 */
export async function searchKnowledge(query: string, limit: number = 10): Promise<SearchResponse> {
  const params = new URLSearchParams({ q: query, limit: limit.toString() })
  const response = await fetch(`${API_BASE_URL}/api/search?${params}`)

  if (!response.ok) {
    throw new Error(`Search failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Web検索を実行
 */
export async function searchWeb(query: string, numResults: number = 5): Promise<WebSearchResponse> {
  const response = await fetch(`${API_BASE_URL}/api/web/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, num_results: numResults }),
  })

  if (!response.ok) {
    throw new Error(`Web search failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * 質問に対する回答を取得（ナレッジベース + Webフォールバック + 自動キャッシュ）
 */
export async function askQuestion(
  question: string,
  explainSimply: boolean = true,
  autoCache: boolean = true
): Promise<AskResponse> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 60000) // 60秒タイムアウト

  try {
    const response = await fetch(`${API_BASE_URL}/api/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question,
        explain_simply: explainSimply,
        auto_cache: autoCache,
      }),
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      throw new Error(`Ask failed: ${response.statusText}`)
    }

    return response.json()
  } catch (error) {
    clearTimeout(timeoutId)
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('リクエストがタイムアウトしました。もう一度お試しください。')
    }
    throw error
  }
}

/**
 * Web検索で質問に回答
 */
export async function askWeb(question: string, explainSimply: boolean = true): Promise<AskResponse> {
  const response = await fetch(`${API_BASE_URL}/api/web/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, explain_simply: explainSimply }),
  })

  if (!response.ok) {
    throw new Error(`Web ask failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * 統計情報を取得
 */
export async function getStats(): Promise<StatsResponse> {
  const response = await fetch(`${API_BASE_URL}/stats`)

  if (!response.ok) {
    throw new Error(`Stats failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * ヘルスチェック
 */
export async function healthCheck(): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE_URL}/health`)

  if (!response.ok) {
    throw new Error(`Health check failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * 用語を検索
 */
export async function searchGlossary(query: string): Promise<{ query: string; results: unknown[] }> {
  const params = new URLSearchParams({ q: query })
  const response = await fetch(`${API_BASE_URL}/api/glossary/search?${params}`)

  if (!response.ok) {
    throw new Error(`Glossary search failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * 用語を解説
 */
export async function explainTerm(
  term: string,
  detailLevel: "simple" | "detailed" = "simple"
): Promise<{
  term: string
  explanation: string
  examples?: string[]
  related_terms?: string[]
  detail_level: string
  from_glossary: boolean
}> {
  const response = await fetch(`${API_BASE_URL}/api/glossary/explain`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ term, detail_level: detailLevel }),
  })

  if (!response.ok) {
    throw new Error(`Explain term failed: ${response.statusText}`)
  }

  return response.json()
}

// ==================== ドキュメント管理API ====================

export interface Document {
  filename: string
  type: string
  source_url?: string
  category?: string
  chunk_count: number
}

export interface DocumentListResponse {
  total: number
  documents: Document[]
}

export interface IngestUrlResponse {
  status: string
  url: string
  title: string
  chunks_added: number
}

export interface BatchIngestResponse {
  status: string
  total: number
  success_count: number
  failed_count: number
  results: {
    url: string
    title: string
    status: string
    chunks_added?: number
    error?: string
  }[]
}

export interface CrawlResponse {
  base_url: string
  category?: string
  total_pages: number
  success_count: number
  failed_count: number
  results: {
    url: string
    title: string
    status: string
    chunks_added?: number
    error?: string
  }[]
}

/**
 * ドキュメント一覧を取得
 */
export async function getDocuments(): Promise<DocumentListResponse> {
  const response = await fetch(`${API_BASE_URL}/api/documents`)

  if (!response.ok) {
    throw new Error(`Get documents failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * URLからドキュメントを取り込み
 */
export async function ingestUrl(url: string, title?: string): Promise<IngestUrlResponse> {
  const response = await fetch(`${API_BASE_URL}/api/ingest/url`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, title }),
  })

  if (!response.ok) {
    throw new Error(`Ingest URL failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * 複数URLを一括取り込み
 */
export async function batchIngestUrls(urls: string[], category?: string): Promise<BatchIngestResponse> {
  const response = await fetch(`${API_BASE_URL}/api/ingest/batch`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ urls, category }),
  })

  if (!response.ok) {
    throw new Error(`Batch ingest failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * サイトをクロールして取り込み
 */
export async function crawlAndIngest(
  baseUrl: string,
  maxPages: number = 10,
  category?: string,
  followLinks: boolean = true
): Promise<CrawlResponse> {
  const response = await fetch(`${API_BASE_URL}/api/ingest/crawl`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      base_url: baseUrl,
      max_pages: maxPages,
      category,
      follow_links: followLinks,
    }),
  })

  if (!response.ok) {
    throw new Error(`Crawl failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * ドキュメントを削除
 */
export async function deleteDocument(filename: string): Promise<{ status: string; chunks_deleted: number }> {
  const response = await fetch(`${API_BASE_URL}/api/documents/${encodeURIComponent(filename)}`, {
    method: "DELETE",
  })

  if (!response.ok) {
    throw new Error(`Delete document failed: ${response.statusText}`)
  }

  return response.json()
}

// ==================== MS Learn 一括インポートAPI ====================

export interface MSLearnCategory {
  key: string
  name: string
  url_count: number
  urls: string[]
}

export interface MSLearnImportResult {
  name: string
  url: string
  status: string
  pages_imported?: number
  chunks_added?: number
  links_found?: number
  error?: string
}

export interface MSLearnImportResponse {
  category: string
  dry_run: boolean
  total_urls: number
  total_pages: number
  total_chunks: number
  results: MSLearnImportResult[]
}

/**
 * MS Learnカテゴリ一覧を取得
 */
export async function getMSLearnCategories(): Promise<{ categories: MSLearnCategory[] }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/mslearn/categories`)

  if (!response.ok) {
    throw new Error(`Get MS Learn categories failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * MS Learnカテゴリをインポート
 */
export async function importMSLearnCategory(
  category: string,
  maxPages: number = 5,
  dryRun: boolean = false
): Promise<MSLearnImportResponse> {
  const params = new URLSearchParams({
    category,
    max_pages: maxPages.toString(),
    dry_run: dryRun.toString(),
  })

  const response = await fetch(`${API_BASE_URL}/api/admin/mslearn/import?${params}`, {
    method: "POST",
  })

  if (!response.ok) {
    throw new Error(`Import MS Learn failed: ${response.statusText}`)
  }

  return response.json()
}

// ==================== 用語集自動生成API ====================

export interface GlossaryGenCategory {
  name: string
  description: string
  target_count: number
  sample_terms: string[]
}

export interface GeneratedTerm {
  term: string
  reading: string
  short_description: string
  detailed_description: string
  examples: string[]
  related_terms: string[]
}

export interface GenerateGlossaryResponse {
  category: string
  generated_count: number
  applied: boolean
  added_count: number
  terms: GeneratedTerm[]
}

/**
 * 用語集生成カテゴリ一覧を取得
 */
export async function getGlossaryGenCategories(): Promise<{ categories: GlossaryGenCategory[] }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/glossary/gen-categories`)

  if (!response.ok) {
    throw new Error(`Get glossary categories failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * 用語を自動生成
 */
export async function generateGlossaryTerms(
  category: string,
  count: number = 10,
  apply: boolean = false
): Promise<GenerateGlossaryResponse> {
  const params = new URLSearchParams({
    category,
    count: count.toString(),
    apply: apply.toString(),
  })

  const response = await fetch(`${API_BASE_URL}/api/admin/glossary/generate?${params}`, {
    method: "POST",
  })

  if (!response.ok) {
    throw new Error(`Generate glossary failed: ${response.statusText}`)
  }

  return response.json()
}
