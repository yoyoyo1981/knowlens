"""RAGサービス - ベクトル検索と回答生成"""
import os
import hashlib
from typing import List, Dict, Any, Optional
import chromadb
from chromadb.config import Settings as ChromaSettings

from config import settings
from .document_service import DocumentService

# デモモード用のサンプル回答
DEMO_ANSWERS = {
    "entra": """**Entra ID（エントラ・アイディー）** は、Microsoftが提供するクラウドベースの「IDおよびアクセス管理サービス」です。

【簡単に言うと】
会社のパソコンやアプリにログインするための「電子的な社員証」のような仕組みです。

【主な機能】
1. **シングルサインオン（SSO）**: 一度ログインすれば、複数のアプリに自動でログインできます
2. **多要素認証（MFA）**: パスワードに加えて、スマホでの確認など二重のセキュリティ
3. **条件付きアクセス**: 「社内ネットワークからのみアクセス可能」などのルール設定

【例え話】
会社の建物に入るときのICカードのデジタル版と考えてください。""",

    "intune": """**Intune（インチューン）** は、Microsoftのデバイス管理サービスです。

【簡単に言うと】
会社のスマートフォン、タブレット、パソコンを一括で管理・設定できるクラウドサービスです。

【主な機能】
1. **デバイス管理**: 会社支給の端末を遠隔で設定・管理
2. **アプリ配布**: 必要なアプリを自動でインストール
3. **セキュリティ**: 紛失時にデータを遠隔削除

【例え話】
会社の全ての端末を1つの管理画面で操作できる「リモコン」のようなものです。""",

    "mfa": """**MFA（多要素認証）** は、ログイン時に複数の方法で本人確認を行うセキュリティ機能です。

【簡単に言うと】
パスワードだけでなく、スマホへの通知確認など、2つ以上の方法で「本当にあなたですか？」と確認する仕組みです。

【認証の3要素】
1. **知識**: パスワード、PIN番号
2. **所持**: スマートフォン、ICカード
3. **生体**: 指紋、顔認証

【例え話】
銀行のATMで「カード」と「暗証番号」の両方が必要なのと同じ考え方です。""",

    "default": """ご質問ありがとうございます。

【デモモードで動作中】
現在、APIキーが設定されていないため、デモモードで動作しています。

実際のAI回答を得るには、OpenAI APIキーまたはAzure OpenAI APIキーを.envファイルに設定してください。

なお、以下の機能はデモモードでも完全に動作します：
- 用語集の検索・閲覧
- 間隔反復学習（復習機能）
- ドキュメントのアップロード"""
}


class RAGService:
    """RAG（Retrieval-Augmented Generation）サービス"""

    def __init__(self):
        self.document_service = DocumentService(settings.documents_dir)
        self.demo_mode = settings.demo_mode
        self.client = None
        self.hf_client = None

        # デモモードでない場合のみクライアントを初期化
        if not self.demo_mode:
            try:
                if settings.llm_provider == "groq":
                    # Groq: OpenAI互換APIを使用（高速推論）
                    from openai import OpenAI
                    self.client = OpenAI(
                        base_url="https://api.groq.com/openai/v1",
                        api_key=settings.groq_api_key
                    )
                    self.chat_model = settings.groq_chat_model
                    # HuggingFace Inference APIでEmbeddingを取得
                    self.embedding_model = settings.huggingface_embedding_model
                    from huggingface_hub import InferenceClient
                    self.hf_client = InferenceClient(token=settings.huggingface_api_key)
                    print(f"Groq initialized with model: {self.chat_model}")
                    print(f"HuggingFace Embedding model: {self.embedding_model}")
                elif settings.llm_provider == "ollama":
                    # Ollama: OpenAI互換APIを使用
                    from openai import OpenAI
                    self.client = OpenAI(
                        base_url=f"{settings.ollama_base_url}/v1",
                        api_key="ollama"  # Ollamaでは不要だがOpenAIクライアントに必要
                    )
                    self.chat_model = settings.ollama_chat_model
                    self.embedding_model = settings.huggingface_embedding_model
                    # HuggingFace Inference APIでEmbeddingを取得
                    from huggingface_hub import InferenceClient
                    self.hf_client = InferenceClient(token=settings.huggingface_api_key)
                    print(f"Ollama initialized: {settings.ollama_base_url}")
                elif settings.llm_provider == "azure":
                    from openai import AzureOpenAI
                    self.client = AzureOpenAI(
                        api_key=settings.azure_openai_api_key,
                        api_version="2024-02-01",
                        azure_endpoint=settings.azure_openai_endpoint
                    )
                    self.embedding_model = settings.azure_openai_embedding_deployment
                    self.chat_model = settings.azure_openai_deployment_name
                else:
                    from openai import OpenAI
                    self.client = OpenAI(api_key=settings.openai_api_key)
                    self.embedding_model = settings.embedding_model
                    self.chat_model = settings.chat_model
            except Exception as e:
                print(f"LLM client initialization failed: {e}")
                self.demo_mode = True

        # ChromaDB初期化
        self.chroma_client = chromadb.PersistentClient(
            path=settings.chroma_persist_dir,
            settings=ChromaSettings(anonymized_telemetry=False)
        )
        self.collection = self.chroma_client.get_or_create_collection(
            name="knowledge_base",
            metadata={"description": "IT Knowledge Base for Entra ID, Intune, etc."}
        )

    def get_embedding(self, text: str) -> List[float]:
        """テキストのEmbeddingを取得"""
        if self.demo_mode:
            # デモモード: テキストのハッシュから擬似的なembeddingを生成
            hash_bytes = hashlib.md5(text.encode()).digest()
            # 384次元の擬似embedding（all-MiniLM-L6-v2と同じ次元）
            embedding = []
            for i in range(384):
                byte_idx = i % len(hash_bytes)
                embedding.append((hash_bytes[byte_idx] - 128) / 128.0)
            return embedding

        # HuggingFace Inference APIを使用（Groq/Ollamaの場合）
        if settings.llm_provider in ("ollama", "groq") and self.hf_client:
            response = self.hf_client.feature_extraction(
                text=text,
                model=self.embedding_model
            )
            # HuggingFaceのレスポンスは2次元配列の場合があるため、フラット化
            # また、numpy float32をPython floatに変換（ChromaDB互換性のため）
            if isinstance(response, list) and len(response) > 0:
                if isinstance(response[0], list):
                    return [float(x) for x in response[0]]
                return [float(x) for x in response]
            return [float(x) for x in response]

        # OpenAI/Azure OpenAIの場合
        response = self.client.embeddings.create(
            model=self.embedding_model,
            input=text
        )
        return response.data[0].embedding

    def add_document(self, doc_data: Dict[str, Any]) -> Dict[str, Any]:
        """ドキュメントをベクトルDBに追加"""
        full_text = doc_data.get("full_text", "")
        chunks = self.document_service.chunk_text(full_text)

        ids = []
        embeddings = []
        documents = []
        metadatas = []

        for i, chunk in enumerate(chunks):
            doc_id = f"{doc_data['filename']}_{i}"
            embedding = self.get_embedding(chunk)

            ids.append(doc_id)
            embeddings.append(embedding)
            documents.append(chunk)
            metadatas.append({
                "filename": doc_data["filename"],
                "type": doc_data["type"],
                "chunk_index": i,
                "source_path": doc_data.get("source_path", "")
            })

        self.collection.add(
            ids=ids,
            embeddings=embeddings,
            documents=documents,
            metadatas=metadatas
        )

        return {
            "filename": doc_data["filename"],
            "chunks_added": len(chunks),
            "status": "success"
        }

    def ingest_all_documents(self, directory: str = None) -> List[Dict[str, Any]]:
        """ディレクトリ内の全ドキュメントを取り込み"""
        documents = self.document_service.process_directory(directory)
        results = []

        for doc in documents:
            try:
                result = self.add_document(doc)
                results.append(result)
            except Exception as e:
                results.append({
                    "filename": doc["filename"],
                    "status": "error",
                    "error": str(e)
                })

        return results

    def search(self, query: str, n_results: int = 5) -> List[Dict[str, Any]]:
        """クエリに関連するドキュメントを検索"""
        query_embedding = self.get_embedding(query)

        results = self.collection.query(
            query_embeddings=[query_embedding],
            n_results=n_results,
            include=["documents", "metadatas", "distances"]
        )

        search_results = []
        if results["documents"] and results["documents"][0]:
            for i, doc in enumerate(results["documents"][0]):
                search_results.append({
                    "content": doc,
                    "metadata": results["metadatas"][0][i] if results["metadatas"] else {},
                    "distance": results["distances"][0][i] if results["distances"] else None
                })

        return search_results

    def generate_answer(
        self,
        query: str,
        context_docs: List[Dict[str, Any]],
        explain_simply: bool = True
    ) -> str:
        """検索結果を元に回答を生成"""
        context = "\n\n---\n\n".join([doc["content"] for doc in context_docs])

        system_prompt = """あなたはIT初心者向けの親切なナレッジアシスタントです。
Entra ID、Intune、Microsoft 365などのMicrosoft製品に関する質問に答えます。

以下のルールに従ってください：
1. 提供されたコンテキスト情報を元に回答してください
2. 専門用語は必ずわかりやすく説明してください
3. 具体例を交えて説明してください
4. 回答は簡潔かつ明確にしてください
5. コンテキストに情報がない場合は、正直に「この情報はナレッジベースにありません」と答えてください"""

        if explain_simply:
            system_prompt += """
6. ITリテラシーがない方でも理解できるよう、なるべく平易な言葉で説明してください
7. 略語や英語の専門用語には日本語の説明を添えてください"""

        user_prompt = f"""## コンテキスト情報
{context}

## 質問
{query}

上記のコンテキスト情報を参考にして、質問に回答してください。"""

        response = self.client.chat.completions.create(
            model=self.chat_model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.3,
            max_tokens=1500
        )

        return response.choices[0].message.content

    def ask(self, query: str, explain_simply: bool = True) -> Dict[str, Any]:
        """質問に対する回答を取得（検索 + 生成）"""
        # デモモードの場合、キーワードに基づいてサンプル回答を返す
        if self.demo_mode:
            query_lower = query.lower()
            answer = DEMO_ANSWERS["default"]

            if "entra" in query_lower or "エントラ" in query_lower or "azure ad" in query_lower:
                answer = DEMO_ANSWERS["entra"]
            elif "intune" in query_lower or "インチューン" in query_lower or "デバイス管理" in query_lower:
                answer = DEMO_ANSWERS["intune"]
            elif "mfa" in query_lower or "多要素" in query_lower or "二要素" in query_lower:
                answer = DEMO_ANSWERS["mfa"]

            return {
                "answer": answer,
                "sources": [{"filename": "デモモード", "relevance": 1.0}],
                "query": query,
                "context_used": 0
            }

        # 関連ドキュメントを検索
        search_results = self.search(query)

        if not search_results:
            return {
                "answer": "申し訳ありませんが、関連する情報がナレッジベースに見つかりませんでした。",
                "sources": [],
                "query": query
            }

        # 回答を生成
        answer = self.generate_answer(query, search_results, explain_simply)

        # ソース情報を整理
        sources = []
        seen_files = set()
        for result in search_results:
            filename = result["metadata"].get("filename", "Unknown")
            if filename not in seen_files:
                sources.append({
                    "filename": filename,
                    "relevance": 1 - result["distance"] if result["distance"] else None
                })
                seen_files.add(filename)

        return {
            "answer": answer,
            "sources": sources,
            "query": query,
            "context_used": len(search_results)
        }

    def get_stats(self) -> Dict[str, Any]:
        """ナレッジベースの統計情報を取得"""
        count = self.collection.count()
        return {
            "total_chunks": count,
            "collection_name": "knowledge_base"
        }
