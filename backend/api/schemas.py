"""APIスキーマ定義"""
from typing import List, Optional, Any
from pydantic import BaseModel


# リクエストスキーマ
class QuestionRequest(BaseModel):
    question: str
    explain_simply: bool = True


class TermRequest(BaseModel):
    term: str
    detail_level: str = "beginner"  # beginner, intermediate, advanced


class AddTermRequest(BaseModel):
    term: str
    reading: Optional[str] = None
    short_description: str
    detailed_description: str
    examples: List[str] = []
    related_terms: List[str] = []


class IngestRequest(BaseModel):
    directory: Optional[str] = None


# レスポンススキーマ
class SourceInfo(BaseModel):
    filename: str
    relevance: Optional[float] = None


class AnswerResponse(BaseModel):
    answer: str
    sources: List[SourceInfo]
    query: str
    context_used: int = 0


class TermExplanation(BaseModel):
    term: str
    reading: Optional[str] = None
    short_description: Optional[str] = None
    detailed_description: Optional[str] = None
    examples: List[str] = []
    related_terms: List[str] = []


class TermResponse(BaseModel):
    term: str
    found_in_glossary: bool
    explanation: TermExplanation
    ai_enhanced: bool = False


class IngestResult(BaseModel):
    filename: str
    status: str
    chunks_added: Optional[int] = None
    error: Optional[str] = None


class StatsResponse(BaseModel):
    total_chunks: int
    collection_name: str


class HealthResponse(BaseModel):
    status: str
    version: str


# ==================== 復習機能スキーマ ====================

class ReviewCardCreate(BaseModel):
    term: str
    question: str
    answer: str
    category: str = "glossary"


class ReviewCardResponse(BaseModel):
    id: str
    term: str
    question: str
    answer: str
    category: str
    ease_factor: float
    interval: int
    repetitions: int
    next_review: str
    last_review: str
    created_at: str


class ReviewRequest(BaseModel):
    quality: int  # 0-5: 0=忘れた, 5=完璧


class ReviewStatsResponse(BaseModel):
    total_cards: int
    cards_due_today: int
    cards_learned: int
    cards_new: int
    average_ease: float
    streak_days: int = 0


# ==================== Web機能スキーマ ====================

class UrlIngestRequest(BaseModel):
    url: str
    title: Optional[str] = None


class WebSearchRequest(BaseModel):
    query: str
    num_results: int = 5


class WebSearchResult(BaseModel):
    title: str
    url: str
    snippet: str


class WebSearchResponse(BaseModel):
    query: str
    results: List[WebSearchResult]
