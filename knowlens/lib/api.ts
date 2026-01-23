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
 * 質問に対する回答を取得（ナレッジベース + Webフォールバック）
 */
export async function askQuestion(question: string, explainSimply: boolean = true): Promise<AskResponse> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 60000) // 60秒タイムアウト

  try {
    const response = await fetch(`${API_BASE_URL}/api/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, explain_simply: explainSimply }),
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
