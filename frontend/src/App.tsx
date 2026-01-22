import { useState, useEffect, useRef } from 'react'
import { Send, Book, Upload, MessageCircle, Brain, CheckCircle, XCircle, RotateCcw } from 'lucide-react'

// Types
interface Message {
  role: 'user' | 'assistant'
  content: string
  sources?: { filename: string; relevance?: number }[]
}

interface Term {
  term: string
  reading?: string
  short_description?: string
  detailed_description?: string
  examples?: string[]
  related_terms?: string[]
}

interface Stats {
  total_chunks: number
  collection_name: string
}

interface ReviewCard {
  id: string
  term: string
  question: string
  answer: string
  category: string
  interval: number
  repetitions: number
}

interface ReviewStats {
  total_cards: number
  cards_due_today: number
  cards_learned: number
  cards_new: number
  average_ease: number
}

// API functions
const API_BASE = ''

async function askQuestion(question: string): Promise<{
  answer: string
  sources: { filename: string; relevance?: number }[]
}> {
  const res = await fetch(`${API_BASE}/api/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, explain_simply: true })
  })
  if (!res.ok) throw new Error('Failed to get answer')
  return res.json()
}

async function explainTerm(term: string): Promise<{
  term: string
  found_in_glossary: boolean
  explanation: Term
  ai_enhanced: boolean
}> {
  const res = await fetch(`${API_BASE}/api/glossary/explain`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ term, detail_level: 'beginner' })
  })
  if (!res.ok) throw new Error('Failed to explain term')
  return res.json()
}

async function getAllTerms(): Promise<{ terms: Term[]; count: number }> {
  const res = await fetch(`${API_BASE}/api/glossary/terms`)
  if (!res.ok) throw new Error('Failed to get terms')
  return res.json()
}

async function uploadDocument(file: File): Promise<{
  status: string
  filename: string
  chunks_added: number
}> {
  const formData = new FormData()
  formData.append('file', file)
  const res = await fetch(`${API_BASE}/api/ingest/upload`, {
    method: 'POST',
    body: formData
  })
  if (!res.ok) throw new Error('Failed to upload document')
  return res.json()
}

async function getStats(): Promise<Stats> {
  const res = await fetch(`${API_BASE}/stats`)
  if (!res.ok) throw new Error('Failed to get stats')
  return res.json()
}

// Review API functions
async function getReviewStats(): Promise<ReviewStats> {
  const res = await fetch(`${API_BASE}/api/review/stats`)
  if (!res.ok) throw new Error('Failed to get review stats')
  return res.json()
}

async function getDueCards(): Promise<{ cards: ReviewCard[]; count: number }> {
  const res = await fetch(`${API_BASE}/api/review/due`)
  if (!res.ok) throw new Error('Failed to get due cards')
  return res.json()
}

async function reviewCard(cardId: string, quality: number): Promise<{
  status: string
  card: { interval: number; next_review: string }
  message: string
}> {
  const res = await fetch(`${API_BASE}/api/review/cards/${cardId}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quality })
  })
  if (!res.ok) throw new Error('Failed to review card')
  return res.json()
}

async function importGlossaryToReview(): Promise<{ cards_created: number; message: string }> {
  const res = await fetch(`${API_BASE}/api/review/import-glossary`, { method: 'POST' })
  if (!res.ok) throw new Error('Failed to import glossary')
  return res.json()
}

// Components
function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'glossary' | 'upload' | 'review'>('chat')
  const [stats, setStats] = useState<Stats | null>(null)
  const [reviewStats, setReviewStats] = useState<ReviewStats | null>(null)

  useEffect(() => {
    getStats().then(setStats).catch(console.error)
    getReviewStats().then(setReviewStats).catch(console.error)
  }, [])

  const refreshReviewStats = () => {
    getReviewStats().then(setReviewStats).catch(console.error)
  }

  return (
    <div className="app">
      <header className="header">
        <h1>Knowledge Assistant</h1>
        <p>IT初心者向けナレッジアシスタント - Entra ID / Intune / Microsoft 365</p>
      </header>

      <main className="main-content">
        <div className="stats-bar">
          {stats && (
            <div className="stat-item">
              <Book size={16} />
              ナレッジ数: <strong>{stats.total_chunks}</strong> チャンク
            </div>
          )}
          {reviewStats && reviewStats.cards_due_today > 0 && (
            <div className="stat-item review-alert">
              <Brain size={16} />
              今日の復習: <strong>{reviewStats.cards_due_today}</strong> 件
            </div>
          )}
        </div>

        <div className="tabs">
          <button
            className={`tab ${activeTab === 'chat' ? 'active' : ''}`}
            onClick={() => setActiveTab('chat')}
          >
            <MessageCircle size={16} style={{ marginRight: 8, verticalAlign: 'middle' }} />
            質問する
          </button>
          <button
            className={`tab ${activeTab === 'glossary' ? 'active' : ''}`}
            onClick={() => setActiveTab('glossary')}
          >
            <Book size={16} style={{ marginRight: 8, verticalAlign: 'middle' }} />
            用語集
          </button>
          <button
            className={`tab ${activeTab === 'review' ? 'active' : ''}`}
            onClick={() => setActiveTab('review')}
          >
            <Brain size={16} style={{ marginRight: 8, verticalAlign: 'middle' }} />
            復習
            {reviewStats && reviewStats.cards_due_today > 0 && (
              <span className="badge">{reviewStats.cards_due_today}</span>
            )}
          </button>
          <button
            className={`tab ${activeTab === 'upload' ? 'active' : ''}`}
            onClick={() => setActiveTab('upload')}
          >
            <Upload size={16} style={{ marginRight: 8, verticalAlign: 'middle' }} />
            資料追加
          </button>
        </div>

        {activeTab === 'chat' && <ChatSection onStatsUpdate={() => getStats().then(setStats)} />}
        {activeTab === 'glossary' && <GlossarySection />}
        {activeTab === 'review' && <ReviewSection onStatsUpdate={refreshReviewStats} />}
        {activeTab === 'upload' && <UploadSection onUploadComplete={() => getStats().then(setStats)} />}
      </main>
    </div>
  )
}

function ChatSection({ onStatsUpdate }: { onStatsUpdate: () => void }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: 'こんにちは！IT関連の質問があればお気軽にどうぞ。\n\nEntra ID、Intune、Microsoft 365などについて、初心者にもわかりやすく説明します。'
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || loading) return

    const question = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: question }])
    setLoading(true)

    try {
      const result = await askQuestion(question)
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: result.answer,
        sources: result.sources
      }])
      onStatsUpdate()
    } catch (error) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'エラーが発生しました。バックエンドサーバーが起動しているか確認してください。'
      }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="chat-section">
      <div className="chat-messages">
        {messages.map((msg, idx) => (
          <div key={idx} className={`message ${msg.role}`}>
            <div className="answer">{msg.content}</div>
            {msg.sources && msg.sources.length > 0 && (
              <div className="sources">
                参照元:
                {msg.sources.map((s, i) => (
                  <span key={i}>{s.filename}</span>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="message assistant">
            <div className="loading">
              <div className="loading-spinner"></div>
              回答を生成中...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input-area" onSubmit={handleSubmit}>
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="質問を入力してください（例: Entra IDとは何ですか？）"
          disabled={loading}
        />
        <button type="submit" disabled={loading || !input.trim()}>
          <Send size={18} />
        </button>
      </form>
    </div>
  )
}

function GlossarySection() {
  const [searchTerm, setSearchTerm] = useState('')
  const [terms, setTerms] = useState<Term[]>([])
  const [searchResult, setSearchResult] = useState<Term | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    getAllTerms().then(data => setTerms(data.terms)).catch(console.error)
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
    <div className="glossary-section">
      <div className="glossary-search">
        <input
          type="text"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          placeholder="用語を検索（例: MFA、条件付きアクセス）"
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
        />
        <button onClick={() => handleSearch()} disabled={loading}>
          {loading ? '検索中...' : '解説する'}
        </button>
      </div>

      {searchResult && (
        <div className="term-card" style={{ borderLeftColor: '#4caf50' }}>
          <h3>{searchResult.term}</h3>
          {searchResult.reading && <div className="reading">{searchResult.reading}</div>}
          {searchResult.short_description && (
            <div className="short-desc">{searchResult.short_description}</div>
          )}
          {searchResult.detailed_description && (
            <div className="detailed-desc">{searchResult.detailed_description}</div>
          )}
          {searchResult.examples && searchResult.examples.length > 0 && (
            <div className="examples">
              <h4>具体例:</h4>
              <ul>
                {searchResult.examples.map((ex, i) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            </div>
          )}
          {searchResult.related_terms && searchResult.related_terms.length > 0 && (
            <div className="related">
              関連用語:
              {searchResult.related_terms.map((rt, i) => (
                <span key={i} onClick={() => handleRelatedTermClick(rt)}>{rt}</span>
              ))}
            </div>
          )}
        </div>
      )}

      <h3 style={{ marginTop: '2rem', marginBottom: '1rem', color: '#333' }}>
        登録済み用語一覧
      </h3>
      {terms.map((term, idx) => (
        <div key={idx} className="term-card">
          <h3>{term.term}</h3>
          {term.reading && <div className="reading">{term.reading}</div>}
          {term.short_description && (
            <div className="short-desc">{term.short_description}</div>
          )}
          {term.detailed_description && (
            <div className="detailed-desc">{term.detailed_description}</div>
          )}
          {term.related_terms && term.related_terms.length > 0 && (
            <div className="related">
              関連用語:
              {term.related_terms.map((rt, i) => (
                <span key={i} onClick={() => handleRelatedTermClick(rt)}>{rt}</span>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function UploadSection({ onUploadComplete }: { onUploadComplete: () => void }) {
  const [dragging, setDragging] = useState(false)
  const [uploadResult, setUploadResult] = useState<{
    status: 'success' | 'error'
    message: string
  } | null>(null)
  const [loading, setLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(true)
  }

  const handleDragLeave = () => {
    setDragging(false)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)

    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) {
      await handleUpload(files[0])
    }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      await handleUpload(files[0])
    }
  }

  const handleUpload = async (file: File) => {
    if (!file.name.match(/\.(docx|pptx)$/i)) {
      setUploadResult({
        status: 'error',
        message: 'サポートされていないファイル形式です。.docx または .pptx ファイルをアップロードしてください。'
      })
      return
    }

    setLoading(true)
    setUploadResult(null)

    try {
      const result = await uploadDocument(file)
      setUploadResult({
        status: 'success',
        message: `${result.filename} をアップロードしました。${result.chunks_added} チャンクがナレッジベースに追加されました。`
      })
      onUploadComplete()
    } catch (error) {
      setUploadResult({
        status: 'error',
        message: 'アップロードに失敗しました。バックエンドサーバーが起動しているか確認してください。'
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="upload-section">
      <h3 style={{ marginBottom: '1rem' }}>ナレッジ資料をアップロード</h3>
      <p style={{ marginBottom: '1.5rem', color: '#666' }}>
        Word (.docx) や PowerPoint (.pptx) ファイルをアップロードすると、
        自動的に内容が解析され、ナレッジベースに追加されます。
      </p>

      <div
        className={`upload-area ${dragging ? 'dragging' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".docx,.pptx"
          onChange={handleFileSelect}
        />
        <Upload size={48} color="#0078d4" />
        <p style={{ marginTop: '1rem' }}>
          {loading ? 'アップロード中...' : 'ファイルをドラッグ＆ドロップ、またはクリックして選択'}
        </p>
        <p className="formats">対応形式: .docx, .pptx</p>
      </div>

      {uploadResult && (
        <div className={`upload-result ${uploadResult.status}`}>
          {uploadResult.message}
        </div>
      )}
    </div>
  )
}

function ReviewSection({ onStatsUpdate }: { onStatsUpdate: () => void }) {
  const [cards, setCards] = useState<ReviewCard[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [showAnswer, setShowAnswer] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [stats, setStats] = useState<ReviewStats | null>(null)
  const [sessionComplete, setSessionComplete] = useState(false)

  const loadCards = async () => {
    setLoading(true)
    try {
      const [dueData, statsData] = await Promise.all([getDueCards(), getReviewStats()])
      setCards(dueData.cards)
      setStats(statsData)
      setCurrentIndex(0)
      setShowAnswer(false)
      setSessionComplete(dueData.cards.length === 0)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCards()
  }, [])

  const handleImportGlossary = async () => {
    setLoading(true)
    try {
      const result = await importGlossaryToReview()
      setMessage(result.message)
      await loadCards()
      onStatsUpdate()
    } catch (error) {
      setMessage('用語のインポートに失敗しました')
    } finally {
      setLoading(false)
    }
  }

  const handleReview = async (quality: number) => {
    const currentCard = cards[currentIndex]
    if (!currentCard) return

    try {
      const result = await reviewCard(currentCard.id, quality)
      setMessage(result.message)

      // 次のカードへ
      if (currentIndex + 1 < cards.length) {
        setCurrentIndex(prev => prev + 1)
        setShowAnswer(false)
      } else {
        setSessionComplete(true)
        await loadCards()
      }
      onStatsUpdate()
    } catch (error) {
      setMessage('復習の記録に失敗しました')
    }
  }

  const currentCard = cards[currentIndex]

  if (loading) {
    return (
      <div className="review-section">
        <div className="loading">
          <div className="loading-spinner"></div>
          読み込み中...
        </div>
      </div>
    )
  }

  return (
    <div className="review-section">
      {/* 統計情報 */}
      {stats && (
        <div className="review-stats">
          <div className="stat-box">
            <span className="stat-number">{stats.total_cards}</span>
            <span className="stat-label">総カード数</span>
          </div>
          <div className="stat-box">
            <span className="stat-number">{stats.cards_due_today}</span>
            <span className="stat-label">今日の復習</span>
          </div>
          <div className="stat-box">
            <span className="stat-number">{stats.cards_learned}</span>
            <span className="stat-label">学習済み</span>
          </div>
          <div className="stat-box">
            <span className="stat-number">{stats.cards_new}</span>
            <span className="stat-label">新規</span>
          </div>
        </div>
      )}

      {/* メッセージ */}
      {message && (
        <div className="review-message">
          {message}
          <button onClick={() => setMessage(null)}>×</button>
        </div>
      )}

      {/* カードがない場合 */}
      {sessionComplete || cards.length === 0 ? (
        <div className="review-complete">
          <CheckCircle size={64} color="#4caf50" />
          <h3>お疲れさまでした！</h3>
          <p>今日の復習は全て完了しました。</p>
          <div className="review-actions">
            <button onClick={handleImportGlossary} className="btn-primary">
              <RotateCcw size={18} />
              用語集から復習カードを作成
            </button>
          </div>
        </div>
      ) : (
        /* フラッシュカード */
        <div className="flashcard-container">
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${((currentIndex + 1) / cards.length) * 100}%` }}
            />
          </div>
          <p className="progress-text">
            {currentIndex + 1} / {cards.length}
          </p>

          <div className={`flashcard ${showAnswer ? 'flipped' : ''}`}>
            <div className="flashcard-front">
              <h3>{currentCard?.term}</h3>
              <p>{currentCard?.question}</p>
            </div>
            <div className="flashcard-back">
              <h3>{currentCard?.term}</h3>
              <p className="answer-text">{currentCard?.answer}</p>
            </div>
          </div>

          {!showAnswer ? (
            <button className="btn-show-answer" onClick={() => setShowAnswer(true)}>
              答えを見る
            </button>
          ) : (
            <div className="review-buttons">
              <button
                className="btn-review btn-again"
                onClick={() => handleReview(1)}
                title="忘れた・間違えた"
              >
                <XCircle size={20} />
                もう一度
              </button>
              <button
                className="btn-review btn-hard"
                onClick={() => handleReview(2)}
                title="思い出すのが難しかった"
              >
                難しい
              </button>
              <button
                className="btn-review btn-good"
                onClick={() => handleReview(3)}
                title="正解した"
              >
                覚えた
              </button>
              <button
                className="btn-review btn-easy"
                onClick={() => handleReview(5)}
                title="簡単だった"
              >
                <CheckCircle size={20} />
                簡単
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default App
