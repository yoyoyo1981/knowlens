// Types
export interface Message {
  role: 'user' | 'assistant'
  content: string
  sources?: { filename: string; relevance?: number }[]
}

export interface Term {
  term: string
  reading?: string
  short_description?: string
  detailed_description?: string
  examples?: string[]
  related_terms?: string[]
}

export interface Stats {
  total_chunks: number
  collection_name: string
}

export interface ReviewCard {
  id: string
  term: string
  question: string
  answer: string
  category: string
  interval: number
  repetitions: number
}

export interface ReviewStats {
  total_cards: number
  cards_due_today: number
  cards_learned: number
  cards_new: number
  average_ease: number
}

// API Base URL
const getApiBase = () => {
  if (typeof window !== 'undefined') {
    return process.env.NEXT_PUBLIC_API_URL || ''
  }
  return process.env.API_URL || 'http://localhost:8000'
}

// API Functions
export async function askQuestion(question: string): Promise<{
  answer: string
  sources: { filename: string; relevance?: number }[]
}> {
  const res = await fetch(`${getApiBase()}/api/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, explain_simply: true })
  })
  if (!res.ok) throw new Error('Failed to get answer')
  return res.json()
}

export async function explainTerm(term: string): Promise<{
  term: string
  found_in_glossary: boolean
  explanation: Term
  ai_enhanced: boolean
}> {
  const res = await fetch(`${getApiBase()}/api/glossary/explain`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ term, detail_level: 'beginner' })
  })
  if (!res.ok) throw new Error('Failed to explain term')
  return res.json()
}

export async function getAllTerms(): Promise<{ terms: Term[]; count: number }> {
  const res = await fetch(`${getApiBase()}/api/glossary/terms`)
  if (!res.ok) throw new Error('Failed to get terms')
  return res.json()
}

export async function uploadDocument(file: File): Promise<{
  status: string
  filename: string
  chunks_added: number
}> {
  const formData = new FormData()
  formData.append('file', file)
  const res = await fetch(`${getApiBase()}/api/ingest/upload`, {
    method: 'POST',
    body: formData
  })
  if (!res.ok) throw new Error('Failed to upload document')
  return res.json()
}

export async function getStats(): Promise<Stats> {
  const res = await fetch(`${getApiBase()}/stats`)
  if (!res.ok) throw new Error('Failed to get stats')
  return res.json()
}

export async function getReviewStats(): Promise<ReviewStats> {
  const res = await fetch(`${getApiBase()}/api/review/stats`)
  if (!res.ok) throw new Error('Failed to get review stats')
  return res.json()
}

export async function getDueCards(): Promise<{ cards: ReviewCard[]; count: number }> {
  const res = await fetch(`${getApiBase()}/api/review/due`)
  if (!res.ok) throw new Error('Failed to get due cards')
  return res.json()
}

export async function reviewCard(cardId: string, quality: number): Promise<{
  status: string
  card: { interval: number; next_review: string }
  message: string
}> {
  const res = await fetch(`${getApiBase()}/api/review/cards/${cardId}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quality })
  })
  if (!res.ok) throw new Error('Failed to review card')
  return res.json()
}

export async function importGlossaryToReview(): Promise<{ cards_created: number; message: string }> {
  const res = await fetch(`${getApiBase()}/api/review/import-glossary`, { method: 'POST' })
  if (!res.ok) throw new Error('Failed to import glossary')
  return res.json()
}

export async function healthCheck(): Promise<{ status: string; version: string }> {
  const res = await fetch(`${getApiBase()}/health`)
  if (!res.ok) throw new Error('Backend not available')
  return res.json()
}
