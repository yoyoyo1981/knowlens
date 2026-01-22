"""アプリケーション設定"""
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # LLM Provider設定
    llm_provider: str = "openai"  # "openai", "azure", "ollama", or "groq"

    # OpenAI設定
    openai_api_key: Optional[str] = None

    # Azure OpenAI設定
    azure_openai_api_key: Optional[str] = None
    azure_openai_endpoint: Optional[str] = None
    azure_openai_deployment_name: str = "gpt-4o"
    azure_openai_embedding_deployment: str = "text-embedding-ada-002"

    # Ollama設定
    ollama_base_url: str = "http://localhost:11434"
    ollama_chat_model: str = "qwen2.5:7b"
    ollama_embedding_model: str = "nomic-embed-text"

    # Groq設定
    groq_api_key: Optional[str] = None
    groq_chat_model: str = "llama-3.3-70b-versatile"

    # HuggingFace設定（Embedding用）
    huggingface_api_key: Optional[str] = None
    huggingface_embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"

    # アプリケーション設定
    chroma_persist_dir: str = "./data/chroma"
    documents_dir: str = "./documents"
    demo_mode: bool = False  # デモモード（APIキーなしで動作）

    # モデル設定
    embedding_model: str = "text-embedding-3-small"
    chat_model: str = "gpt-4o-mini"

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
