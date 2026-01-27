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
    UrlIngestRequest, WebSearchRequest, WebSearchResponse, WebSearchResult,
    BatchUrlIngestRequest, CrawlRequest, CrawlResponse, CrawlResult, DocumentListResponse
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
    - auto_cache=True の場合、Web検索結果を自動的にローカルDBにキャッシュ
    - AIが分かりやすく回答を生成
    """
    try:
        rag = get_rag_service()
        result = rag.ask(request.question, request.explain_simply)

        # ナレッジベースに情報がある場合
        if result["sources"] and "見つかりませんでした" not in result["answer"]:
            return AnswerResponse(
                answer=result["answer"],
                sources=[{"filename": s["filename"], "relevance": s.get("relevance")} for s in result["sources"]],
                query=result["query"],
                context_used=result.get("context_used", 0),
                from_cache=True  # ローカルキャッシュから回答
            )

        # ナレッジベースに情報がない場合、Web検索にフォールバック
        web = get_web_service()

        # Web検索を実行
        search_result = web.search_and_fetch(request.question, num_results=3)

        if not search_result["results"]:
            return AnswerResponse(
                answer="関連する情報が見つかりませんでした。質問を変えてお試しください。",
                sources=[],
                query=request.question,
                context_used=0
            )

        # 検索結果をコンテキストとして使用
        context_docs = []
        cached_count = 0

        for r in search_result["results"]:
            url = r.get("url", "")
            title = r.get("title", "")
            content = r.get("content", "")

            if content:
                context_docs.append({
                    "content": content,
                    "metadata": {"filename": url}
                })

                # 自動キャッシュが有効な場合、ローカルDBに保存
                if request.auto_cache and len(content) > 200:
                    try:
                        doc_data = web.convert_to_document(url, title, content)
                        rag.add_document(doc_data)
                        cached_count += 1
                    except Exception as cache_err:
                        print(f"Cache error for {url}: {cache_err}")

        if not context_docs:
            # コンテンツが取得できなかった場合はスニペットを使用
            for r in search_result["results"]:
                context_docs.append({
                    "content": f"{r['title']}\n{r['snippet']}",
                    "metadata": {"filename": r["url"]}
                })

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
            context_used=len(context_docs),
            cached=cached_count > 0,  # キャッシュされた場合True
            from_cache=False  # Web検索から回答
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


@app.post("/api/ingest/batch", tags=["Ingestion"])
async def batch_ingest_urls(request: BatchUrlIngestRequest):
    """
    複数URLを一括でナレッジベースに追加

    - 複数のWebページを一度に取り込み
    """
    web = get_web_service()
    rag = get_rag_service()

    results = []
    success_count = 0

    for url in request.urls:
        try:
            result = web.fetch_url(url)

            if result["success"]:
                doc_data = web.convert_to_document(
                    url, result["title"], result["content"], request.category
                )
                ingest_result = rag.add_document(doc_data)

                results.append({
                    "url": url,
                    "title": result["title"],
                    "status": "success",
                    "chunks_added": ingest_result["chunks_added"]
                })
                success_count += 1
            else:
                results.append({
                    "url": url,
                    "title": "",
                    "status": "failed",
                    "error": result.get("error", "Unknown error")
                })
        except Exception as e:
            results.append({
                "url": url,
                "title": "",
                "status": "failed",
                "error": str(e)
            })

    return {
        "status": "success",
        "total": len(request.urls),
        "success_count": success_count,
        "failed_count": len(request.urls) - success_count,
        "results": results
    }


@app.post("/api/ingest/crawl", response_model=CrawlResponse, tags=["Ingestion"])
async def crawl_and_ingest(request: CrawlRequest):
    """
    サイトをクロールしてナレッジベースに追加

    - 指定されたURLから開始してリンクをたどる
    - 最大ページ数まで取得してインデックス
    """
    web = get_web_service()
    rag = get_rag_service()

    # クロール実行
    crawled_pages = web.crawl_site(
        base_url=request.base_url,
        max_pages=request.max_pages,
        category=request.category,
        follow_links=request.follow_links
    )

    results = []
    success_count = 0

    for page in crawled_pages:
        if page["success"]:
            try:
                doc_data = web.convert_to_document(
                    page["url"], page["title"], page["content"], request.category
                )
                ingest_result = rag.add_document(doc_data)

                results.append(CrawlResult(
                    url=page["url"],
                    title=page["title"],
                    status="success",
                    chunks_added=ingest_result["chunks_added"]
                ))
                success_count += 1
            except Exception as e:
                results.append(CrawlResult(
                    url=page["url"],
                    title=page["title"],
                    status="failed",
                    error=str(e)
                ))
        else:
            results.append(CrawlResult(
                url=page["url"],
                title="",
                status="failed",
                error=page.get("error", "Unknown error")
            ))

    return CrawlResponse(
        base_url=request.base_url,
        category=request.category,
        total_pages=len(crawled_pages),
        success_count=success_count,
        failed_count=len(crawled_pages) - success_count,
        results=results
    )


@app.get("/api/documents", tags=["Documents"])
async def list_documents():
    """
    インデックス済みドキュメント一覧を取得
    """
    try:
        rag = get_rag_service()
        stats = rag.get_stats()

        # ChromaDBから全ドキュメントのメタデータを取得
        collection = rag.collection
        all_data = collection.get(include=["metadatas"])

        # ユニークなドキュメントを抽出
        documents = {}
        for i, metadata in enumerate(all_data["metadatas"]):
            filename = metadata.get("filename", "unknown")
            if filename not in documents:
                documents[filename] = {
                    "filename": filename,
                    "type": metadata.get("type", "unknown"),
                    "source_url": metadata.get("source_url", ""),
                    "category": metadata.get("category", ""),
                    "chunk_count": 1
                }
            else:
                documents[filename]["chunk_count"] += 1

        return {
            "total": len(documents),
            "documents": list(documents.values())
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/documents/{filename}", tags=["Documents"])
async def delete_document(filename: str):
    """
    ドキュメントを削除
    """
    try:
        rag = get_rag_service()
        collection = rag.collection

        # 該当するドキュメントのIDを検索
        all_data = collection.get(include=["metadatas"])
        ids_to_delete = []

        for i, metadata in enumerate(all_data["metadatas"]):
            if metadata.get("filename") == filename:
                ids_to_delete.append(all_data["ids"][i])

        if not ids_to_delete:
            raise HTTPException(status_code=404, detail="ドキュメントが見つかりません")

        # 削除実行
        collection.delete(ids=ids_to_delete)

        return {
            "status": "success",
            "filename": filename,
            "chunks_deleted": len(ids_to_delete)
        }
    except HTTPException:
        raise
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


# ==================== MS Learn 一括インポート ====================

# MS Learn設定の遅延読み込み
_mslearn_config = None

def get_mslearn_config():
    global _mslearn_config
    if _mslearn_config is None:
        import json
        config_path = Path(__file__).parent / "scripts" / "config" / "mslearn_urls.json"
        if config_path.exists():
            with open(config_path, "r", encoding="utf-8") as f:
                _mslearn_config = json.load(f)
        else:
            _mslearn_config = {"categories": {}}
    return _mslearn_config


@app.get("/api/admin/mslearn/categories", tags=["Admin"])
async def list_mslearn_categories():
    """
    MS Learnインポート可能なカテゴリ一覧を取得
    """
    config = get_mslearn_config()
    categories = []
    for key, data in config.get("categories", {}).items():
        categories.append({
            "key": key,
            "name": data.get("name", key),
            "url_count": len(data.get("urls", {})),
            "urls": list(data.get("urls", {}).keys())
        })
    return {"categories": categories}


@app.post("/api/admin/mslearn/import", tags=["Admin"])
async def import_mslearn_category(
    category: str,
    max_pages: int = 5,
    dry_run: bool = False
):
    """
    MS Learnカテゴリをインポート

    - category: カテゴリキーまたはURL名
    - max_pages: 各URLあたりの最大ページ数
    - dry_run: Trueの場合、実際のインポートは行わない
    """
    config = get_mslearn_config()
    web = get_web_service()
    rag = get_rag_service()

    # カテゴリを検索
    target_urls = {}
    category_name = category

    for cat_key, cat_data in config.get("categories", {}).items():
        if cat_key == category or cat_data.get("name") == category:
            target_urls = cat_data.get("urls", {})
            category_name = cat_data.get("name", cat_key)
            break
        # 個別URL名で検索
        if category in cat_data.get("urls", {}):
            target_urls = {category: cat_data["urls"][category]}
            category_name = category
            break

    if not target_urls:
        raise HTTPException(status_code=404, detail=f"カテゴリ '{category}' が見つかりません")

    results = []
    total_pages = 0
    total_chunks = 0

    for name, url in target_urls.items():
        if dry_run:
            # ドライラン: リンクを取得
            try:
                links = web.get_microsoft_learn_links(url, max_pages)
                results.append({
                    "name": name,
                    "url": url,
                    "status": "dry_run",
                    "links_found": len(links)
                })
            except Exception as e:
                results.append({
                    "name": name,
                    "url": url,
                    "status": "error",
                    "error": str(e)
                })
        else:
            # 実際のインポート
            try:
                crawled = web.crawl_site(
                    base_url=url,
                    max_pages=max_pages,
                    category=category_name,
                    follow_links=True
                )

                page_count = 0
                chunk_count = 0

                for page in crawled:
                    if page["success"] and page["content"]:
                        try:
                            doc_data = web.convert_to_document(
                                page["url"], page["title"], page["content"], category_name
                            )
                            result = rag.add_document(doc_data)
                            page_count += 1
                            chunk_count += result["chunks_added"]
                        except Exception:
                            pass

                results.append({
                    "name": name,
                    "url": url,
                    "status": "success",
                    "pages_imported": page_count,
                    "chunks_added": chunk_count
                })
                total_pages += page_count
                total_chunks += chunk_count

            except Exception as e:
                results.append({
                    "name": name,
                    "url": url,
                    "status": "error",
                    "error": str(e)
                })

    return {
        "category": category_name,
        "dry_run": dry_run,
        "total_urls": len(target_urls),
        "total_pages": total_pages,
        "total_chunks": total_chunks,
        "results": results
    }


# ==================== 用語集自動生成 ====================

# 用語集生成設定の遅延読み込み
_glossary_gen_config = None

def get_glossary_gen_config():
    global _glossary_gen_config
    if _glossary_gen_config is None:
        import json
        config_path = Path(__file__).parent / "scripts" / "config" / "glossary_categories.json"
        if config_path.exists():
            with open(config_path, "r", encoding="utf-8") as f:
                _glossary_gen_config = json.load(f)
        else:
            _glossary_gen_config = {"categories": {}}
    return _glossary_gen_config


@app.get("/api/admin/glossary/gen-categories", tags=["Admin"])
async def list_glossary_gen_categories():
    """
    用語集生成可能なカテゴリ一覧を取得
    """
    config = get_glossary_gen_config()
    categories = []
    for name, data in config.get("categories", {}).items():
        categories.append({
            "name": name,
            "description": data.get("description", ""),
            "target_count": data.get("target_count", 20),
            "sample_terms": data.get("sample_terms", data.get("keywords", []))[:5]
        })
    return {"categories": categories}


@app.post("/api/admin/glossary/generate", tags=["Admin"])
async def generate_glossary_terms(
    category: str,
    count: int = 10,
    apply: bool = False
):
    """
    AI用語を自動生成

    - category: カテゴリ名
    - count: 生成する用語数
    - apply: Trueの場合、用語集サービスに追加
    """
    config = get_glossary_gen_config()

    category_info = config.get("categories", {}).get(category)
    if not category_info:
        raise HTTPException(status_code=404, detail=f"カテゴリ '{category}' が見つかりません")

    # LLMクライアントを初期化
    try:
        if settings.llm_provider == "groq" and settings.groq_api_key:
            from openai import OpenAI
            client = OpenAI(
                base_url="https://api.groq.com/openai/v1",
                api_key=settings.groq_api_key
            )
            model = "llama-3.3-70b-versatile"
        elif settings.llm_provider == "ollama":
            from openai import OpenAI
            client = OpenAI(
                base_url=f"{settings.ollama_base_url}/v1",
                api_key="ollama"
            )
            model = settings.ollama_chat_model
        else:
            from openai import OpenAI
            client = OpenAI(api_key=settings.openai_api_key)
            model = settings.chat_model
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LLM初期化エラー: {str(e)}")

    # 既存の用語を取得
    glossary = get_glossary_service()
    existing_terms = [t["term"] for t in glossary.get_all_terms()]

    description = category_info.get("description", "")
    keywords = category_info.get("sample_terms", category_info.get("keywords", []))

    prompt = f"""以下のカテゴリのIT用語を{count}個生成してください。

カテゴリ: {category}
説明: {description}
関連キーワード: {', '.join(keywords)}

除外する既存用語: {', '.join(existing_terms[:50]) if existing_terms else 'なし'}

各用語について以下の形式でJSON配列を返してください：
[
  {{
    "term": "用語名",
    "reading": "読み方（カタカナ）",
    "short_description": "一言での説明（20文字以内）",
    "detailed_description": "詳しい説明（100-200文字）。ITリテラシーがない人でも理解できるように平易な言葉で。",
    "examples": ["具体的な使用例1", "具体的な使用例2"],
    "related_terms": ["関連用語1", "関連用語2"]
  }}
]

重要なルール:
1. 既存用語と重複しないこと
2. Microsoft製品・サービスに関連する用語を優先
3. IT初心者でも理解しやすい説明にすること
4. JSON形式で出力すること"""

    try:
        response = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": "あなたはMicrosoft製品のIT用語辞典を作成するエキスパートです。JSON形式で回答してください。"},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3,
            max_tokens=2000
        )

        content = response.choices[0].message.content

        # JSONを抽出
        import json
        if "```json" in content:
            content = content.split("```json")[1].split("```")[0]
        elif "```" in content:
            content = content.split("```")[1].split("```")[0]

        generated_terms = json.loads(content.strip())

    except json.JSONDecodeError as e:
        raise HTTPException(status_code=500, detail=f"JSON解析エラー: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"生成エラー: {str(e)}")

    # 用語を追加
    added_count = 0
    if apply:
        for term in generated_terms:
            term_name = term.get("term", "")
            if term_name and term_name not in existing_terms:
                try:
                    glossary.add_term(term)
                    added_count += 1
                except Exception:
                    pass

    return {
        "category": category,
        "generated_count": len(generated_terms),
        "applied": apply,
        "added_count": added_count,
        "terms": generated_terms
    }


# ==================== メイン ====================

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
