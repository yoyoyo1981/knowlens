# Knowledge Assistant

IT初心者・新人エンジニア向けのナレッジアシスタントアプリケーション。
Entra ID、Intune、Microsoft 365などの専門知識を、わかりやすく解説します。

## 機能

- **Q&A機能**: Word/PowerPointのナレッジ資料をもとに、質問に回答
- **用語解説**: IT専門用語を初心者向けにわかりやすく解説
- **資料アップロード**: Word/PowerPointファイルをドラッグ&ドロップで追加

## アーキテクチャ

```
┌─────────────────────────────────────────┐
│  Frontend (Next.js 16 + Tailwind CSS)   │
│  http://localhost:3000                  │
│  knowlens/                              │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  Backend (FastAPI)                      │
│  http://localhost:8000                  │
│  ├─ RAG Service (ChromaDB + OpenAI)     │
│  ├─ Glossary Service                    │
│  └─ Document Service                    │
└─────────────────────────────────────────┘
```

## セットアップ

### 前提条件

- Python 3.10以上
- Node.js 18以上
- OpenAI APIキー（または Azure OpenAI）

### 1. バックエンドのセットアップ

```bash
cd backend

# 仮想環境の作成と有効化
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate

# 依存関係のインストール
pip install -r requirements.txt

# 環境変数の設定
copy .env.example .env
# .env ファイルを編集してAPIキーを設定
```

**.env ファイルの設定例（OpenAI使用時）:**
```
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxx
LLM_PROVIDER=openai
CHROMA_PERSIST_DIR=./data/chroma
DOCUMENTS_DIR=./documents
```

**.env ファイルの設定例（Azure OpenAI使用時）:**
```
AZURE_OPENAI_API_KEY=your-azure-key
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
AZURE_OPENAI_DEPLOYMENT_NAME=gpt-4o
AZURE_OPENAI_EMBEDDING_DEPLOYMENT=text-embedding-ada-002
LLM_PROVIDER=azure
```

### 2. サンプルドキュメントの作成（オプション）

```bash
cd backend

# サンプルドキュメントを作成
python sample_data/create_sample_docs.py
```

### 3. バックエンドの起動

```bash
cd backend
python main.py
```

サーバーが http://localhost:8000 で起動します。
API ドキュメント: http://localhost:8000/docs

### 4. フロントエンドのセットアップと起動

```bash
cd knowlens

# 依存関係のインストール
npm install

# 開発サーバーの起動
npm run dev
```

または、`knowlens/run.bat` を実行してください。

ブラウザで http://localhost:3000 にアクセス。

## 使い方

### 1. 資料をアップロード

1. 「資料追加」タブをクリック
2. Word (.docx) または PowerPoint (.pptx) ファイルをドラッグ&ドロップ
3. アップロードが完了すると、ナレッジベースに追加されます

### 2. 質問する

1. 「質問する」タブをクリック
2. 質問を入力（例: "Entra IDとは何ですか？"）
3. AIが資料をもとに、わかりやすく回答します

### 3. 用語を調べる

1. 「用語集」タブをクリック
2. 用語を入力して「解説する」をクリック
3. 登録済み用語または AIによる解説が表示されます

## API エンドポイント

| Method | Endpoint | 説明 |
|--------|----------|------|
| POST | /api/ask | 質問に回答 |
| GET | /api/search | ナレッジ検索 |
| POST | /api/glossary/explain | 用語解説 |
| GET | /api/glossary/terms | 全用語取得 |
| POST | /api/ingest/upload | ドキュメントアップロード |
| GET | /health | ヘルスチェック |
| GET | /stats | 統計情報 |

## ディレクトリ構成

```
knowledge-assistant/
├── backend/
│   ├── api/
│   │   ├── __init__.py
│   │   └── schemas.py          # APIスキーマ定義
│   ├── services/
│   │   ├── __init__.py
│   │   ├── document_service.py # ドキュメント処理
│   │   ├── rag_service.py      # RAG検索・回答生成
│   │   └── glossary_service.py # 用語解説
│   ├── sample_data/
│   │   └── create_sample_docs.py
│   ├── documents/              # アップロードされた資料
│   ├── data/                   # ChromaDBデータ
│   ├── config.py               # 設定
│   ├── main.py                 # FastAPIアプリ
│   ├── requirements.txt
│   └── .env.example
├── knowlens/                   # フロントエンド (New UI)
│   ├── app/                    # Next.js App Router
│   ├── components/             # UIコンポーネント
│   ├── hooks/                  # カスタムフック
│   ├── lib/                    # ユーティリティ
│   ├── styles/                 # スタイル
│   ├── package.json
│   ├── run.bat                 # 起動スクリプト
│   └── next.config.mjs
├── frontend/                   # (deprecated - 旧UI)
└── README.md
```

## 今後の拡張予定

- [ ] Teams Bot の実装
- [ ] 間隔反復学習機能（復習リマインダー）
- [ ] Azure への デプロイ対応
- [ ] 管理画面の追加
- [ ] ユーザー認証機能

## トラブルシューティング

### バックエンドが起動しない

1. `.env` ファイルが正しく設定されているか確認
2. OpenAI APIキーが有効か確認
3. 必要なパッケージがインストールされているか確認

### フロントエンドからAPIに接続できない

1. バックエンドが http://localhost:8000 で起動しているか確認
2. ブラウザの開発者ツールでエラーを確認

### アップロードしたドキュメントが反映されない

1. ファイル形式が .docx または .pptx か確認
2. バックエンドのログでエラーを確認
