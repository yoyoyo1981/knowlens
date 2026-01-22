"""用語解説サービス - IT専門用語の解説機能"""
import json
from typing import Dict, List, Any, Optional
from pathlib import Path
from openai import OpenAI, AzureOpenAI

from config import settings


# 事前定義された用語集（基本的な用語）
DEFAULT_GLOSSARY = {
    "Entra ID": {
        "term": "Entra ID",
        "reading": "エントラ アイディー",
        "short_description": "Microsoftのクラウド型ID管理サービス",
        "detailed_description": "Microsoft Entra ID（旧Azure Active Directory）は、クラウドベースのID・アクセス管理サービスです。従業員がアプリやサービスにサインインする際の認証を担当し、シングルサインオン（一度のログインで複数サービスにアクセス）を実現します。",
        "examples": ["Microsoft 365へのログイン", "社内アプリへのアクセス制御", "多要素認証（MFA）の設定"],
        "related_terms": ["Azure AD", "シングルサインオン", "MFA", "条件付きアクセス"]
    },
    "Intune": {
        "term": "Intune",
        "reading": "インチューン",
        "short_description": "Microsoftのデバイス管理サービス",
        "detailed_description": "Microsoft Intuneは、会社のスマートフォン、タブレット、PCなどのデバイスを一元管理するクラウドサービスです。デバイスの設定、アプリの配布、セキュリティポリシーの適用などができます。",
        "examples": ["会社のスマホにアプリを自動インストール", "パスワードポリシーの強制", "紛失デバイスの遠隔ワイプ"],
        "related_terms": ["MDM", "MAM", "デバイス管理", "エンドポイント管理"]
    },
    "MFA": {
        "term": "MFA (Multi-Factor Authentication)",
        "reading": "エムエフエー / 多要素認証",
        "short_description": "複数の方法で本人確認を行うセキュリティ機能",
        "detailed_description": "多要素認証とは、パスワードだけでなく、スマートフォンへの通知、指紋認証、ワンタイムパスワードなど、複数の認証方法を組み合わせて本人確認を行う仕組みです。これにより、パスワードが漏洩しても不正アクセスを防げます。",
        "examples": ["ログイン時にスマホアプリで承認", "SMSで届くコードの入力", "指紋や顔認証"],
        "related_terms": ["2段階認証", "認証アプリ", "生体認証"]
    },
    "条件付きアクセス": {
        "term": "条件付きアクセス (Conditional Access)",
        "reading": "じょうけんつきアクセス",
        "short_description": "条件に基づいてアクセスを制御する機能",
        "detailed_description": "条件付きアクセスは、「誰が」「どこから」「どのデバイスで」「何にアクセスするか」などの条件に基づいて、アクセスを許可・拒否・追加認証を要求する機能です。例えば、社外からのアクセス時は追加の認証を求めるなどのルールを設定できます。",
        "examples": ["社外アクセス時にMFAを要求", "管理されていないデバイスからのアクセスをブロック", "特定の国からのアクセスを禁止"],
        "related_terms": ["Entra ID", "MFA", "ゼロトラスト"]
    },
    "シングルサインオン": {
        "term": "シングルサインオン (SSO)",
        "reading": "シングルサインオン / エスエスオー",
        "short_description": "一度のログインで複数のサービスにアクセスできる仕組み",
        "detailed_description": "シングルサインオンとは、一度の認証（ログイン）で、複数のアプリケーションやサービスにアクセスできる仕組みです。ユーザーは何度もパスワードを入力する必要がなくなり、利便性とセキュリティが向上します。",
        "examples": ["会社のポータルにログインすれば、メール、Teams、SharePointすべてにアクセス可能"],
        "related_terms": ["Entra ID", "SAML", "OAuth"]
    },
    "テナント": {
        "term": "テナント (Tenant)",
        "reading": "テナント",
        "short_description": "クラウドサービスにおける組織専用の領域",
        "detailed_description": "テナントとは、Microsoft 365やAzureなどのクラウドサービスにおいて、各組織（会社）に割り当てられる専用の領域です。テナントごとにユーザー、データ、設定が分離されており、他の組織のデータと混ざることはありません。",
        "examples": ["contoso.onmicrosoft.com というテナント"],
        "related_terms": ["Azure AD", "ドメイン", "サブスクリプション"]
    },
    "MDM": {
        "term": "MDM (Mobile Device Management)",
        "reading": "エムディーエム / モバイルデバイス管理",
        "short_description": "スマートフォンやタブレットを一元管理する仕組み",
        "detailed_description": "MDMは、企業が従業員のモバイルデバイス（スマートフォン、タブレット）を管理するための技術・ソリューションです。デバイスの設定、アプリのインストール、セキュリティポリシーの適用、紛失時のデータ消去などが可能です。",
        "examples": ["会社スマホへの業務アプリ配布", "パスコード設定の強制", "紛失時の遠隔ロック"],
        "related_terms": ["Intune", "MAM", "BYOD"]
    },
    "ゼロトラスト": {
        "term": "ゼロトラスト (Zero Trust)",
        "reading": "ゼロトラスト",
        "short_description": "「何も信頼しない」を前提としたセキュリティモデル",
        "detailed_description": "ゼロトラストとは、社内ネットワークであっても無条件に信頼せず、すべてのアクセスを検証するセキュリティの考え方です。「信頼するな、常に検証せよ」が基本原則で、ユーザー、デバイス、アプリケーションすべてを継続的に検証します。",
        "examples": ["社内からのアクセスでも認証を要求", "デバイスの健全性チェック", "最小権限の原則の適用"],
        "related_terms": ["条件付きアクセス", "MFA", "ID管理"]
    }
}


class GlossaryService:
    """IT用語の解説サービス"""

    def __init__(self, glossary_file: str = None):
        # LLMクライアント初期化
        if settings.llm_provider == "ollama":
            # Ollama: OpenAI互換APIを使用
            from openai import OpenAI
            self.client = OpenAI(
                base_url=f"{settings.ollama_base_url}/v1",
                api_key="ollama"
            )
            self.chat_model = settings.ollama_chat_model
            print(f"GlossaryService: Ollama initialized with {self.chat_model}")
        elif settings.llm_provider == "azure":
            self.client = AzureOpenAI(
                api_key=settings.azure_openai_api_key,
                api_version="2024-02-01",
                azure_endpoint=settings.azure_openai_endpoint
            )
            self.chat_model = settings.azure_openai_deployment_name
        else:
            self.client = OpenAI(api_key=settings.openai_api_key)
            self.chat_model = settings.chat_model

        # 用語集の読み込み
        self.glossary = DEFAULT_GLOSSARY.copy()
        if glossary_file and Path(glossary_file).exists():
            with open(glossary_file, "r", encoding="utf-8") as f:
                custom_glossary = json.load(f)
                self.glossary.update(custom_glossary)

    def get_term(self, term: str) -> Optional[Dict[str, Any]]:
        """用語の定義を取得"""
        # 完全一致
        if term in self.glossary:
            return self.glossary[term]

        # 大文字小文字を無視して検索
        term_lower = term.lower()
        for key, value in self.glossary.items():
            if key.lower() == term_lower:
                return value

        return None

    def search_terms(self, query: str) -> List[Dict[str, Any]]:
        """用語を検索"""
        results = []
        query_lower = query.lower()

        for key, value in self.glossary.items():
            # 用語名、読み方、説明に検索語が含まれるか確認
            if (query_lower in key.lower() or
                query_lower in value.get("reading", "").lower() or
                query_lower in value.get("short_description", "").lower()):
                results.append(value)

        return results

    def explain_term(self, term: str, detail_level: str = "beginner") -> Dict[str, Any]:
        """用語をAIで詳しく解説"""
        # まず用語集を確認
        glossary_entry = self.get_term(term)

        if glossary_entry:
            # 用語集にある場合はそれをベースに回答
            return {
                "term": term,
                "found_in_glossary": True,
                "explanation": glossary_entry,
                "ai_enhanced": False
            }

        # 用語集にない場合はAIで生成
        level_prompts = {
            "beginner": "ITの知識がまったくない新入社員",
            "intermediate": "基本的なIT知識はある社員",
            "advanced": "ITに詳しいエンジニア"
        }

        target = level_prompts.get(detail_level, level_prompts["beginner"])

        prompt = f"""以下のIT用語を{target}向けに説明してください。

用語: {term}

以下の形式でJSON形式で回答してください：
{{
    "term": "用語名",
    "reading": "読み方（カタカナ）",
    "short_description": "一言での説明（20文字以内）",
    "detailed_description": "詳しい説明（100-200文字）",
    "examples": ["具体例1", "具体例2"],
    "related_terms": ["関連用語1", "関連用語2"]
}}"""

        response = self.client.chat.completions.create(
            model=self.chat_model,
            messages=[
                {"role": "system", "content": "あなたはIT用語を分かりやすく解説する専門家です。JSON形式で回答してください。"},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3,
            max_tokens=800
        )

        try:
            content = response.choices[0].message.content
            # JSONブロックを抽出
            if "```json" in content:
                content = content.split("```json")[1].split("```")[0]
            elif "```" in content:
                content = content.split("```")[1].split("```")[0]

            explanation = json.loads(content.strip())
        except (json.JSONDecodeError, IndexError):
            explanation = {
                "term": term,
                "detailed_description": response.choices[0].message.content
            }

        return {
            "term": term,
            "found_in_glossary": False,
            "explanation": explanation,
            "ai_enhanced": True
        }

    def detect_terms_in_text(self, text: str) -> List[Dict[str, Any]]:
        """テキスト内の専門用語を検出"""
        detected = []

        for term, definition in self.glossary.items():
            if term.lower() in text.lower():
                detected.append({
                    "term": term,
                    "definition": definition
                })

        return detected

    def get_all_terms(self) -> List[Dict[str, Any]]:
        """全用語を取得"""
        return [
            {"term": key, **value}
            for key, value in self.glossary.items()
        ]

    def add_term(self, term_data: Dict[str, Any]) -> Dict[str, str]:
        """用語を追加"""
        term = term_data.get("term")
        if not term:
            raise ValueError("用語名(term)は必須です")

        self.glossary[term] = term_data
        return {"status": "success", "message": f"用語 '{term}' を追加しました"}
