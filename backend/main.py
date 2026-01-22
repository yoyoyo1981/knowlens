"""Knowledge Assistant API - メインアプリケーション"""
import os
import sys
from pathlib import Path

# パスを追加
sys.path.insert(0, str(Path(__file__).parent))

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import List
import shutil

from config import settings
from services import DocumentService, RAGService, GlossaryService, WebService
from services.review_service import ReviewService
from api.schemas import (
    QuestionRequest, AnswerResponse,
    TermRequest, TermResponse, AddTermRequest,
    IngestRequest, IngestResult,
    StatsResponse, HealthResponse,
    ReviewCardCreate, ReviewCardResponse, ReviewRequest, ReviewStatsResponse,
    UrlIngestRequest, WebSearchRequest, WebSearchResponse, WebSearchResult
)

# FastAPIアプリケーション
app = FastAPI(
    title="Knowledge Assistant API",
    description="新人エンジニア・IT初心者向けナレッジアシスタント",
    version="1.0.0"
)

# CORS設定
# 環境変数ALLOWED_ORIGINSでカンマ区切りで指定可能
allowed_origins = os.getenv("ALLOWED_ORIGINS", "*").split(",")
if allowed_origins == ["*"]:
    # 開発環境: すべてのオリジンを許可
    allow_origins_list = ["*"]
else:
    # 本番環境: 指定されたオリジンのみ許可
    allow_origins_list = [origin.strip() for origin in allowed_origins]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# サービスの遅延初期化
_rag_service = None
_glossary_service = None
_document_service = None
_review_service = None
_web_service = None


def get_rag_service() -> RAGService:
    global _rag_service
    if _rag_service is None:
        _rag_service = RAGService()
    return _rag_service


def get_glossary_service() -> GlossaryService:
    global _glossary_service
    if _glossary_service is None:
        _glossary_service = GlossaryService()
    return _glossary_service


def get_document_service() -> DocumentService:
    global _document_service
    if _document_service is None:
        _document_service = DocumentService(settings.documents_dir)
    return _document_service


def get_review_service() -> ReviewService:
    global _review_service
    if _review_service is None:
        _review_service = ReviewService(data_dir=str(Path(settings.chroma_persist_dir).parent))
    return _review_service


def get_web_service() -> WebService:
    global _web_service
    if _web_service is None:
        _web_service = WebService()
    return _web_service


# ==================== ヘルスチェック ====================

@app.get("/health", response_model=HealthResponse, tags=["System"])
async def health_check():
    """ヘルスチェック"""
    return HealthResponse(status="healthy", version="1.0.0")


@app.get("/stats", response_model=StatsResponse, tags=["System"])
async def get_stats():
    """ナレッジベースの統計情報を取得"""
    try:
        rag = get_rag_service()
        return rag.get_stats()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ==================== Q&A (RAG) ====================

@app.post("/api/ask", response_model=AnswerResponse, tags=["Q&A"])
async def ask_question(request: QuestionRequest):
    """
    質問に対する回答を取得

    - ナレッジベースから関連情報を検索
    - 見つからない場合はWeb検索にフォールバック
    - AIが分かりやすく回答を生成
    """
    try:
        rag = get_rag_service()
        result = rag.ask(request.question, request.explain_simply)

        # ナレッジベースに情報がない場合、Web検索にフォールバック
        if not result["sources"] or "見つかりませんでした" in result["answer"]:
            web = get_web_service()

            # Web検索を実行
            search_result = web.search_and_fetch(request.question, num_results=3)

            if search_result["results"]:
                # 検索結果をコンテキストとして使用
                context_docs = []
                for r in search_result["results"]:
                    if r.get("content"):
                        context_docs.append({
                            "content": r["content"],
                            "metadata": {"filename": r["url"]}
                        })

                if not context_docs:
                    # コンテンツが取得できなかった場合はスニペットを使用
                    for r in search_result["results"]:
                        context_docs.append({
                            "content": f"{r['title']}\n{r['snippet']}",
                            "metadata": {"filename": r["url"]}
                        })

                if context_docs:
                    # 回答を生成
                    answer = rag.generate_answer(request.question, context_docs, request.explain_simply)

                    # ソース情報（Web検索からの情報であることを明示）
                    sources = [
                        {"filename": f"[Web] {r['url']}", "relevance": None}
                        for r in search_result["results"]
                    ]

                    return AnswerResponse(
                        answer=answer,
                        sources=[{"filename": s["filename"], "relevance": s.get("relevance")} for s in sources],
                        query=request.question,
                        context_used=len(context_docs)
                    )

        return AnswerResponse(
            answer=result["answer"],
            sources=[{"filename": s["filename"], "relevance": s.get("relevance")} for s in result["sources"]],
            query=result["query"],
            context_used=result.get("context_used", 0)
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/search", tags=["Q&A"])
async def search_knowledge(q: str, limit: int = 5):
    """
    ナレッジベースを検索

    - キーワードに関連するドキュメントを検索
    """
    try:
        rag = get_rag_service()
        results = rag.search(q, n_results=limit)
        return {"query": q, "results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ==================== 用語解説 ====================

@app.post("/api/glossary/explain", response_model=TermResponse, tags=["Glossary"])
async def explain_term(request: TermRequest):
    """
    IT用語を解説

    - 用語集にある用語は即座に返答
    - 用語集にない用語はAIが解説
    """
    try:
        glossary = get_glossary_service()
        result = glossary.explain_term(request.term, request.detail_level)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/glossary/terms", tags=["Glossary"])
async def list_terms():
    """登録されている全用語を取得"""
    try:
        glossary = get_glossary_service()
        terms = glossary.get_all_terms()
        return {"terms": terms, "count": len(terms)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/glossary/search", tags=["Glossary"])
async def search_glossary(q: str):
    """用語を検索"""
    try:
        glossary = get_glossary_service()
        results = glossary.search_terms(q)
        return {"query": q, "results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/glossary/detect", tags=["Glossary"])
async def detect_terms(text: str):
    """テキスト内の専門用語を検出"""
    try:
        glossary = get_glossary_service()
        detected = glossary.detect_terms_in_text(text)
        return {"detected_terms": detected}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/glossary/add", tags=["Glossary"])
async def add_term(request: AddTermRequest):
    """用語を追加"""
    try:
        glossary = get_glossary_service()
        result = glossary.add_term(request.model_dump())
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ==================== ドキュメント取り込み ====================

@app.post("/api/ingest/upload", tags=["Ingestion"])
async def upload_document(file: UploadFile = File(...)):
    """
    ドキュメントをアップロードしてナレッジベースに追加

    - 対応形式: .docx, .pptx
    """
    # ファイル形式チェック
    if not file.filename.endswith(('.docx', '.pptx')):
        raise HTTPException(
            status_code=400,
            detail="サポートされていないファイル形式です。.docx または .pptx ファイルをアップロードしてください。"
        )

    try:
        # ファイルを保存
        doc_service = get_document_service()
        save_path = Path(settings.documents_dir) / file.filename

        with open(save_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # ドキュメントを処理してRAGに追加
        rag = get_rag_service()
        doc_data = doc_service.process_file(str(save_path))
        doc_data["source_path"] = str(save_path)
        result = rag.add_document(doc_data)

        return {
            "status": "success",
            "filename": file.filename,
            "chunks_added": result["chunks_added"]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/ingest/directory", tags=["Ingestion"])
async def ingest_directory(request: IngestRequest):
    """
    ディレクトリ内の全ドキュメントを取り込み
    """
    try:
        rag = get_rag_service()
        results = rag.ingest_all_documents(request.directory)
        return {
            "status": "success",
            "results": results,
            "total_processed": len(results)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/ingest/url", tags=["Ingestion"])
async def ingest_url(request: UrlIngestRequest):
    """
    URLからコンテンツを取得してナレッジベースに追加

    - Webページの内容を取得
    - テキストを抽出してナレッジベースに登録
    """
    try:
        web = get_web_service()
        rag = get_rag_service()

        # URLからコンテンツを取得
        result = web.fetch_url(request.url)

        if not result["success"]:
            raise HTTPException(
                status_code=400,
                detail=f"URLの取得に失敗しました: {result.get('error', 'Unknown error')}"
            )

        # ドキュメント形式に変換
        title = request.title or result["title"]
        doc_data = web.convert_to_document(request.url, title, result["content"])

        # ナレッジベースに追加
        ingest_result = rag.add_document(doc_data)

        return {
            "status": "success",
            "url": request.url,
            "title": title,
            "chunks_added": ingest_result["chunks_added"]
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ==================== Web検索 ====================

@app.post("/api/web/search", tags=["Web"])
async def web_search(request: WebSearchRequest):
    """
    Web検索を実行

    - DuckDuckGoを使用してWeb検索
    - 検索結果を返す
    """
    try:
        web = get_web_service()
        results = web.search_web(request.query, request.num_results)
        return WebSearchResponse(
            query=request.query,
            results=[WebSearchResult(**r) for r in results]
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/web/ask", tags=["Web"])
async def ask_web(request: QuestionRequest):
    """
    Web検索を使って質問に回答

    - Web検索を実行
    - 検索結果から関連コンテンツを取得
    - AIが回答を生成
    """
    try:
        web = get_web_service()
        rag = get_rag_service()

        # Web検索を実行してコンテンツを取得
        search_result = web.search_and_fetch(request.question, num_results=3)

        if not search_result["results"]:
            return AnswerResponse(
                answer="Web検索で関連情報が見つかりませんでした。",
                sources=[],
                query=request.question,
                context_used=0
            )

        # 検索結果をコンテキストとして使用
        context_docs = []
        for r in search_result["results"]:
            if r.get("content"):
                context_docs.append({
                    "content": r["content"],
                    "metadata": {"filename": r["url"]}
                })

        if not context_docs:
            # コンテンツが取得できなかった場合はスニペットを使用
            for r in search_result["results"]:
                context_docs.append({
                    "content": f"{r['title']}\n{r['snippet']}",
                    "metadata": {"filename": r["url"]}
                })

        # 回答を生成
        answer = rag.generate_answer(request.question, context_docs, request.explain_simply)

        # ソース情報
        sources = [
            {"filename": r["url"], "relevance": None}
            for r in search_result["results"]
        ]

        return AnswerResponse(
            answer=answer,
            sources=[{"filename": s["filename"], "relevance": s.get("relevance")} for s in sources],
            query=request.question,
            context_used=len(context_docs)
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ==================== 間隔反復学習 ====================

@app.get("/api/review/stats", response_model=ReviewStatsResponse, tags=["Review"])
async def get_review_stats():
    """復習の統計情報を取得"""
    try:
        review = get_review_service()
        stats = review.get_stats()
        return ReviewStatsResponse(
            total_cards=stats.total_cards,
            cards_due_today=stats.cards_due_today,
            cards_learned=stats.cards_learned,
            cards_new=stats.cards_new,
            average_ease=stats.average_ease,
            streak_days=stats.streak_days
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/review/cards", tags=["Review"])
async def get_review_cards():
    """全ての復習カードを取得"""
    try:
        review = get_review_service()
        cards = review.get_all_cards()
        return {
            "cards": [
                {
                    "id": c.id,
                    "term": c.term,
                    "question": c.question,
                    "answer": c.answer,
                    "category": c.category,
                    "ease_factor": c.ease_factor,
                    "interval": c.interval,
                    "repetitions": c.repetitions,
                    "next_review": c.next_review,
                    "last_review": c.last_review,
                    "created_at": c.created_at
                }
                for c in cards
            ],
            "count": len(cards)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/review/due", tags=["Review"])
async def get_due_cards(limit: int = 20):
    """今日復習すべきカードを取得"""
    try:
        review = get_review_service()
        cards = review.get_due_cards(limit=limit)
        return {
            "cards": [
                {
                    "id": c.id,
                    "term": c.term,
                    "question": c.question,
                    "answer": c.answer,
                    "category": c.category,
                    "interval": c.interval,
                    "repetitions": c.repetitions
                }
                for c in cards
            ],
            "count": len(cards)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/review/cards", tags=["Review"])
async def create_review_card(request: ReviewCardCreate):
    """新しい復習カードを作成"""
    try:
        review = get_review_service()
        card = review.create_card(
            term=request.term,
            question=request.question,
            answer=request.answer,
            category=request.category
        )
        return {
            "status": "success",
            "card": {
                "id": card.id,
                "term": card.term,
                "question": card.question,
                "answer": card.answer,
                "category": card.category,
                "next_review": card.next_review
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/review/cards/{card_id}/review", tags=["Review"])
async def review_card(card_id: str, request: ReviewRequest):
    """
    カードを復習して評価を記録

    quality:
    - 0: 全く覚えていない
    - 1: 間違えた
    - 2: 難しかったが思い出せた
    - 3: 正解したが少し迷った
    - 4: 正解（簡単）
    - 5: 完璧
    """
    if not 0 <= request.quality <= 5:
        raise HTTPException(status_code=400, detail="quality は 0-5 の範囲で指定してください")

    try:
        review = get_review_service()
        card = review.review_card(card_id, request.quality)
        if not card:
            raise HTTPException(status_code=404, detail="カードが見つかりません")

        return {
            "status": "success",
            "card": {
                "id": card.id,
                "term": card.term,
                "interval": card.interval,
                "ease_factor": round(card.ease_factor, 2),
                "next_review": card.next_review,
                "repetitions": card.repetitions
            },
            "message": f"次回復習: {card.interval}日後"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/review/import-glossary", tags=["Review"])
async def import_glossary_to_review():
    """用語集から復習カードを一括作成"""
    try:
        glossary = get_glossary_service()
        review = get_review_service()

        terms = glossary.get_all_terms()
        created_cards = review.create_cards_from_glossary(terms)

        return {
            "status": "success",
            "cards_created": len(created_cards),
            "message": f"{len(created_cards)}件の用語カードを作成しました"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/review/cards/{card_id}", tags=["Review"])
async def delete_review_card(card_id: str):
    """復習カードを削除"""
    try:
        review = get_review_service()
        success = review.delete_card(card_id)
        if not success:
            raise HTTPException(status_code=404, detail="カードが見つかりません")
        return {"status": "success", "message": "カードを削除しました"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ==================== メイン ====================

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
