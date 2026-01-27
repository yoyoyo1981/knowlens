"""
Microsoft Learn ドキュメントインポーター

使用方法:
    cd backend
    python scripts/import_mslearn.py --category "Entra ID"
    python scripts/import_mslearn.py --dry-run
    python scripts/import_mslearn.py --list-categories
    python scripts/import_mslearn.py --all --max-pages 5

機能:
- Microsoft Learn の公開ドキュメントURLからコンテンツを取得
- 既存の WebService の fetch_url() を活用
- RAGService を使って ChromaDB にインポート
- レート制限付き（1秒間隔）でAPI負荷を軽減
"""

import sys
import json
import time
import argparse
from pathlib import Path
from typing import Dict, List, Any, Optional

# パスを追加
sys.path.insert(0, str(Path(__file__).parent.parent))

from services.web_service import WebService
from services.rag_service import RAGService


class MSLearnImporter:
    """Microsoft Learnドキュメントインポーター"""

    def __init__(self, config_path: str = None):
        self.web_service = WebService()
        self.rag_service = RAGService()

        # 設定ファイル読み込み
        if config_path is None:
            config_path = Path(__file__).parent / "config" / "mslearn_urls.json"

        with open(config_path, "r", encoding="utf-8") as f:
            self.config = json.load(f)

        self.rate_limit_delay = 1.0  # 1秒間隔

    def list_categories(self) -> Dict[str, List[str]]:
        """利用可能なカテゴリ一覧を取得"""
        result = {}
        for group_key, group_data in self.config["categories"].items():
            group_name = group_data["name"]
            items = list(group_data["urls"].keys())
            result[group_name] = items
        return result

    def get_category_info(self, category_name: str) -> Optional[Dict[str, Any]]:
        """カテゴリ情報を取得"""
        for group_key, group_data in self.config["categories"].items():
            if category_name in group_data["urls"]:
                return {
                    "base_url": group_data["urls"][category_name],
                    "description": f"{group_data['name']} - {category_name}",
                    "max_pages": self.config.get("default_max_pages", 5)
                }
        return None

    def import_category(
        self,
        category_name: str,
        max_pages: int = None,
        dry_run: bool = False,
        verbose: bool = True
    ) -> Dict[str, Any]:
        """
        単一カテゴリをインポート

        Args:
            category_name: カテゴリ名
            max_pages: 最大ページ数（Noneの場合は設定ファイルの値を使用）
            dry_run: Trueの場合、実際のインポートは行わない
            verbose: 詳細出力

        Returns:
            インポート結果
        """
        category_info = self.get_category_info(category_name)
        if not category_info:
            return {
                "category": category_name,
                "success": False,
                "error": f"カテゴリ '{category_name}' が見つかりません"
            }

        base_url = category_info["base_url"]
        if max_pages is None:
            max_pages = category_info.get("max_pages", 10)

        if verbose:
            print(f"\n{'='*60}")
            print(f"カテゴリ: {category_name}")
            print(f"説明: {category_info.get('description', '')}")
            print(f"ベースURL: {base_url}")
            print(f"最大ページ数: {max_pages}")
            print(f"{'='*60}")

        if dry_run:
            if verbose:
                print("\n[ドライラン] リンクを収集中...")

            links = self.web_service.get_microsoft_learn_links(base_url, max_pages)

            if verbose:
                print(f"発見されたリンク数: {len(links)}")
                for i, link in enumerate(links[:10], 1):
                    print(f"  {i}. {link}")
                if len(links) > 10:
                    print(f"  ... 他 {len(links) - 10} 件")

            return {
                "category": category_name,
                "success": True,
                "dry_run": True,
                "links_found": len(links),
                "links": links[:10]
            }

        # 実際のインポート
        results = []
        success_count = 0
        failed_count = 0

        def progress_callback(url: str, current: int, total: int):
            if verbose:
                print(f"\n[{current}/{total}] {url[:80]}...")

        pages = self.web_service.crawl_site(
            base_url=base_url,
            max_pages=max_pages,
            category=category_name,
            follow_links=True,
            callback=progress_callback
        )

        for page in pages:
            if not page["success"]:
                failed_count += 1
                if verbose:
                    print(f"  ❌ 取得失敗: {page.get('error', 'Unknown')}")
                continue

            try:
                # ドキュメント形式に変換
                doc_data = self.web_service.convert_to_document(
                    url=page["url"],
                    title=page["title"],
                    content=page["content"],
                    category=category_name
                )

                # ナレッジベースに追加
                ingest_result = self.rag_service.add_document(doc_data)

                if verbose:
                    title_short = page["title"][:50] if page["title"] else "No title"
                    print(f"  ✅ 追加完了: {title_short}")
                    print(f"     チャンク数: {ingest_result['chunks_added']}")

                success_count += 1
                results.append({
                    "url": page["url"],
                    "title": page["title"],
                    "chunks": ingest_result["chunks_added"],
                    "success": True
                })

            except Exception as e:
                failed_count += 1
                if verbose:
                    print(f"  ❌ インポートエラー: {str(e)}")
                results.append({
                    "url": page["url"],
                    "success": False,
                    "error": str(e)
                })

            # レート制限
            time.sleep(self.rate_limit_delay)

        return {
            "category": category_name,
            "success": True,
            "pages_processed": len(pages),
            "success_count": success_count,
            "failed_count": failed_count,
            "results": results
        }

    def import_all(
        self,
        max_pages_per_category: int = None,
        dry_run: bool = False,
        verbose: bool = True
    ) -> Dict[str, Any]:
        """全カテゴリをインポート"""
        all_results = []
        total_success = 0
        total_failed = 0

        for group_data in self.config["categories"].values():
            for category_name in group_data["urls"].keys():
                result = self.import_category(
                    category_name=category_name,
                    max_pages=max_pages_per_category,
                    dry_run=dry_run,
                    verbose=verbose
                )
                all_results.append(result)

                if result.get("success") and not dry_run:
                    total_success += result.get("success_count", 0)
                    total_failed += result.get("failed_count", 0)

        return {
            "total_categories": len(all_results),
            "total_success": total_success,
            "total_failed": total_failed,
            "results": all_results
        }


def main():
    parser = argparse.ArgumentParser(
        description="Microsoft Learnドキュメントをナレッジベースにインポート"
    )
    parser.add_argument(
        "--category", "-c",
        type=str,
        help="インポートするカテゴリ名"
    )
    parser.add_argument(
        "--all", "-a",
        action="store_true",
        help="全カテゴリをインポート"
    )
    parser.add_argument(
        "--list-categories", "-l",
        action="store_true",
        help="利用可能なカテゴリ一覧を表示"
    )
    parser.add_argument(
        "--dry-run", "-d",
        action="store_true",
        help="ドライラン（実際のインポートは行わない）"
    )
    parser.add_argument(
        "--max-pages", "-m",
        type=int,
        default=None,
        help="カテゴリあたりの最大ページ数"
    )
    parser.add_argument(
        "--quiet", "-q",
        action="store_true",
        help="静かなモード（進捗を表示しない）"
    )

    args = parser.parse_args()

    importer = MSLearnImporter()

    if args.list_categories:
        print("\n利用可能なカテゴリ:")
        print("="*60)
        categories = importer.list_categories()
        for group_name, items in categories.items():
            print(f"\n📁 {group_name}")
            for item in items:
                info = importer.get_category_info(item)
                desc = info.get("description", "") if info else ""
                print(f"   - {item}: {desc}")
        return

    if args.all:
        print("\n🚀 全カテゴリのインポートを開始...")
        result = importer.import_all(
            max_pages_per_category=args.max_pages,
            dry_run=args.dry_run,
            verbose=not args.quiet
        )

        print("\n" + "="*60)
        print("📊 インポート完了!")
        print(f"  カテゴリ数: {result['total_categories']}")
        if not args.dry_run:
            print(f"  成功: {result['total_success']}")
            print(f"  失敗: {result['total_failed']}")

    elif args.category:
        result = importer.import_category(
            category_name=args.category,
            max_pages=args.max_pages,
            dry_run=args.dry_run,
            verbose=not args.quiet
        )

        if result.get("success"):
            print("\n" + "="*60)
            print("📊 インポート完了!")
            if args.dry_run:
                print(f"  発見されたリンク数: {result.get('links_found', 0)}")
            else:
                print(f"  成功: {result.get('success_count', 0)}")
                print(f"  失敗: {result.get('failed_count', 0)}")
        else:
            print(f"\n❌ エラー: {result.get('error')}")

    else:
        parser.print_help()
        print("\n例:")
        print('  python scripts/import_mslearn.py --list-categories')
        print('  python scripts/import_mslearn.py --category "Entra ID" --dry-run')
        print('  python scripts/import_mslearn.py --category "Intune" --max-pages 5')
        print('  python scripts/import_mslearn.py --all --max-pages 3 --dry-run')

    # 統計情報を表示
    if not args.dry_run and (args.all or args.category):
        stats = importer.rag_service.get_stats()
        print(f"\n📊 ナレッジベース統計:")
        print(f"  総チャンク数: {stats['total_chunks']}")


if __name__ == "__main__":
    main()
