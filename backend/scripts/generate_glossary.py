"""
AI用語集自動生成スクリプト

使用方法:
    cd backend
    python scripts/generate_glossary.py --category "Microsoft 365"
    python scripts/generate_glossary.py --all --preview
    python scripts/generate_glossary.py --export json
    python scripts/generate_glossary.py --apply

機能:
- LLM (Groq) を使って IT用語を自動生成
- カテゴリ別に生成
- 既存の DEFAULT_GLOSSARY 形式に準拠
- JSON と Python 形式でエクスポート
"""

import sys
import json
import argparse
from pathlib import Path
from typing import Dict, List, Any, Optional
from datetime import datetime

# パスを追加
sys.path.insert(0, str(Path(__file__).parent.parent))

from config import settings


class GlossaryGenerator:
    """AI用語集自動生成"""

    def __init__(self, config_path: str = None):
        # 設定ファイル読み込み
        if config_path is None:
            config_path = Path(__file__).parent / "config" / "glossary_categories.json"

        with open(config_path, "r", encoding="utf-8") as f:
            self.config = json.load(f)

        # LLMクライアント初期化
        self.client = None
        self.model = None
        self._init_llm()

        # 出力ディレクトリ
        self.output_dir = Path(__file__).parent / "output"
        self.output_dir.mkdir(exist_ok=True)

    def _init_llm(self):
        """LLMクライアントを初期化"""
        llm_settings = self.config.get("llm_settings", {})
        provider = llm_settings.get("provider", settings.llm_provider)

        if provider == "groq":
            from openai import OpenAI
            self.client = OpenAI(
                base_url="https://api.groq.com/openai/v1",
                api_key=settings.groq_api_key
            )
            self.model = llm_settings.get("model", "llama-3.3-70b-versatile")
            print(f"Groq initialized with model: {self.model}")
        elif provider == "ollama":
            from openai import OpenAI
            self.client = OpenAI(
                base_url=f"{settings.ollama_base_url}/v1",
                api_key="ollama"
            )
            self.model = settings.ollama_chat_model
            print(f"Ollama initialized: {self.model}")
        else:
            from openai import OpenAI
            self.client = OpenAI(api_key=settings.openai_api_key)
            self.model = settings.chat_model

        self.temperature = llm_settings.get("temperature", 0.3)
        self.max_tokens = llm_settings.get("max_tokens", 2000)

    def list_categories(self) -> Dict[str, Dict[str, Any]]:
        """利用可能なカテゴリ一覧を取得"""
        return self.config.get("categories", {})

    def generate_terms(
        self,
        category: str,
        count: int = None,
        existing_terms: List[str] = None
    ) -> List[Dict[str, Any]]:
        """
        指定カテゴリの用語を生成

        Args:
            category: カテゴリ名
            count: 生成する用語数
            existing_terms: 除外する既存用語リスト

        Returns:
            生成された用語リスト
        """
        category_info = self.config["categories"].get(category)
        if not category_info:
            raise ValueError(f"カテゴリ '{category}' が見つかりません")

        if count is None:
            count = category_info.get("target_count", 20)

        description = category_info.get("description", "")
        keywords = category_info.get("keywords", category_info.get("sample_terms", []))
        existing_str = ", ".join(existing_terms) if existing_terms else "なし"

        prompt = f"""以下のカテゴリのIT用語を{count}個生成してください。

カテゴリ: {category}
説明: {description}
関連キーワード: {', '.join(keywords)}

除外する既存用語: {existing_str}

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
4. JSON形式で出力すること（マークダウンのコードブロックは不要）
"""

        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "system",
                        "content": "あなたはMicrosoft製品のIT用語辞典を作成するエキスパートです。JSON形式で回答してください。"
                    },
                    {"role": "user", "content": prompt}
                ],
                temperature=self.temperature,
                max_tokens=self.max_tokens
            )

            content = response.choices[0].message.content

            # JSONを抽出
            if "```json" in content:
                content = content.split("```json")[1].split("```")[0]
            elif "```" in content:
                content = content.split("```")[1].split("```")[0]

            terms = json.loads(content.strip())
            return terms

        except json.JSONDecodeError as e:
            print(f"JSON解析エラー: {e}")
            print(f"レスポンス: {content[:500]}")
            return []
        except Exception as e:
            print(f"生成エラー: {e}")
            return []

    def generate_all(
        self,
        max_per_category: int = None
    ) -> Dict[str, List[Dict[str, Any]]]:
        """全カテゴリの用語を生成"""
        all_terms = {}

        for category in self.config["categories"].keys():
            print(f"\n📚 カテゴリ: {category}")
            terms = self.generate_terms(
                category=category,
                count=max_per_category
            )
            all_terms[category] = terms
            print(f"   生成された用語数: {len(terms)}")

        return all_terms

    def export_json(self, terms: Dict[str, List[Dict]], output_file: str = None) -> str:
        """JSON形式でエクスポート"""
        if output_file is None:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            output_file = self.output_dir / f"glossary_{timestamp}.json"
        else:
            output_file = Path(output_file)

        # フラット化（カテゴリごとではなく全用語）
        flat_terms = {}
        for category, term_list in terms.items():
            for term in term_list:
                term_name = term.get("term", "")
                if term_name:
                    term["category"] = category
                    flat_terms[term_name] = term

        with open(output_file, "w", encoding="utf-8") as f:
            json.dump(flat_terms, f, ensure_ascii=False, indent=2)

        print(f"✅ JSONエクスポート完了: {output_file}")
        return str(output_file)

    def export_python(self, terms: Dict[str, List[Dict]], output_file: str = None) -> str:
        """Python形式でエクスポート（glossary_service.pyで使用可能）"""
        if output_file is None:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            output_file = self.output_dir / f"glossary_{timestamp}.py"
        else:
            output_file = Path(output_file)

        lines = [
            '"""自動生成された用語集"""',
            '',
            'GENERATED_GLOSSARY = {'
        ]

        for category, term_list in terms.items():
            lines.append(f'    # {category}')
            for term in term_list:
                term_name = term.get("term", "")
                if not term_name:
                    continue

                lines.append(f'    "{term_name}": {{')
                lines.append(f'        "term": "{term.get("term", "")}",')
                lines.append(f'        "reading": "{term.get("reading", "")}",')
                lines.append(f'        "short_description": "{term.get("short_description", "")}",')

                # detailed_descriptionは改行を処理
                detailed = term.get("detailed_description", "").replace('"', '\\"')
                lines.append(f'        "detailed_description": "{detailed}",')

                # examples
                examples = term.get("examples", [])
                examples_str = json.dumps(examples, ensure_ascii=False)
                lines.append(f'        "examples": {examples_str},')

                # related_terms
                related = term.get("related_terms", [])
                related_str = json.dumps(related, ensure_ascii=False)
                lines.append(f'        "related_terms": {related_str}')

                lines.append('    },')

        lines.append('}')
        lines.append('')

        with open(output_file, "w", encoding="utf-8") as f:
            f.write('\n'.join(lines))

        print(f"✅ Pythonエクスポート完了: {output_file}")
        return str(output_file)

    def apply_to_service(self, terms: Dict[str, List[Dict]]) -> Dict[str, Any]:
        """生成した用語をGlossaryServiceに追加"""
        from services.glossary_service import GlossaryService

        glossary_service = GlossaryService()
        added_count = 0
        skipped_count = 0

        for category, term_list in terms.items():
            for term in term_list:
                term_name = term.get("term", "")
                if not term_name:
                    continue

                # 既存チェック
                existing = glossary_service.get_term(term_name)
                if existing:
                    skipped_count += 1
                    continue

                try:
                    glossary_service.add_term(term)
                    added_count += 1
                except Exception as e:
                    print(f"❌ 追加エラー ({term_name}): {e}")

        return {
            "added": added_count,
            "skipped": skipped_count,
            "total": added_count + skipped_count
        }


def main():
    parser = argparse.ArgumentParser(
        description="AI用語集自動生成"
    )
    parser.add_argument(
        "--category", "-c",
        type=str,
        help="生成するカテゴリ名"
    )
    parser.add_argument(
        "--all", "-a",
        action="store_true",
        help="全カテゴリを生成"
    )
    parser.add_argument(
        "--list-categories", "-l",
        action="store_true",
        help="利用可能なカテゴリ一覧を表示"
    )
    parser.add_argument(
        "--count", "-n",
        type=int,
        default=None,
        help="カテゴリあたりの生成用語数"
    )
    parser.add_argument(
        "--preview", "-p",
        action="store_true",
        help="プレビュー（生成結果を表示するのみ）"
    )
    parser.add_argument(
        "--export",
        choices=["json", "python", "both"],
        help="エクスポート形式"
    )
    parser.add_argument(
        "--apply",
        action="store_true",
        help="生成した用語をGlossaryServiceに追加"
    )

    args = parser.parse_args()

    generator = GlossaryGenerator()

    if args.list_categories:
        print("\n利用可能なカテゴリ:")
        print("="*60)
        for name, info in generator.list_categories().items():
            print(f"\n📚 {name}")
            print(f"   説明: {info.get('description', '')}")
            print(f"   目標用語数: {info.get('target_count', 20)}")
            keywords = info.get('keywords', info.get('sample_terms', []))[:5]
            print(f"   キーワード例: {', '.join(keywords)}")
        return

    generated_terms = {}

    if args.all:
        print("\n🚀 全カテゴリの用語生成を開始...")
        generated_terms = generator.generate_all(max_per_category=args.count)

    elif args.category:
        print(f"\n🚀 カテゴリ '{args.category}' の用語生成を開始...")
        terms = generator.generate_terms(
            category=args.category,
            count=args.count
        )
        generated_terms[args.category] = terms

    else:
        parser.print_help()
        print("\n例:")
        print('  python scripts/generate_glossary.py --list-categories')
        print('  python scripts/generate_glossary.py --category "Microsoft 365" --preview')
        print('  python scripts/generate_glossary.py --all --count 10 --export json')
        print('  python scripts/generate_glossary.py --category "Security" --apply')
        return

    # プレビュー
    if args.preview or not (args.export or args.apply):
        print("\n" + "="*60)
        print("📋 生成結果プレビュー")
        print("="*60)
        for category, terms in generated_terms.items():
            print(f"\n📚 {category} ({len(terms)}個)")
            for term in terms[:5]:
                print(f"   - {term.get('term', '')}: {term.get('short_description', '')}")
            if len(terms) > 5:
                print(f"   ... 他 {len(terms) - 5} 件")

    # エクスポート
    if args.export:
        if args.export in ("json", "both"):
            generator.export_json(generated_terms)
        if args.export in ("python", "both"):
            generator.export_python(generated_terms)

    # GlossaryServiceに適用
    if args.apply:
        print("\n🔄 GlossaryServiceに適用中...")
        result = generator.apply_to_service(generated_terms)
        print(f"✅ 完了: 追加 {result['added']}件, スキップ {result['skipped']}件")

    # 統計
    total_terms = sum(len(terms) for terms in generated_terms.values())
    print(f"\n📊 統計:")
    print(f"   カテゴリ数: {len(generated_terms)}")
    print(f"   総用語数: {total_terms}")


if __name__ == "__main__":
    main()
