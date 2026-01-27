"""
Microsoft Learn ドキュメント初期データ投入スクリプト

使用方法:
    cd backend
    python scripts/seed_ms_learn.py

このスクリプトは以下のMicrosoft Learnドキュメントをナレッジベースに追加します：
- Entra ID
- Intune
- Defender
- Copilot
"""

import sys
from pathlib import Path

# パスを追加
sys.path.insert(0, str(Path(__file__).parent.parent))

from services.web_service import WebService
from services.rag_service import RAGService

# Microsoft Learn の主要ドキュメントURL
MS_LEARN_DOCS = {
    "Entra ID": [
        "https://learn.microsoft.com/ja-jp/entra/fundamentals/whatis",
        "https://learn.microsoft.com/ja-jp/entra/identity/authentication/overview-authentication",
        "https://learn.microsoft.com/ja-jp/entra/identity/authentication/concept-mfa-howitworks",
        "https://learn.microsoft.com/ja-jp/entra/identity/conditional-access/overview",
        "https://learn.microsoft.com/ja-jp/entra/identity/conditional-access/concept-conditional-access-policies",
        "https://learn.microsoft.com/ja-jp/entra/identity/managed-identities-azure-resources/overview",
        "https://learn.microsoft.com/ja-jp/entra/identity/enterprise-apps/what-is-single-sign-on",
        "https://learn.microsoft.com/ja-jp/entra/identity/role-based-access-control/permissions-reference",
        "https://learn.microsoft.com/ja-jp/entra/identity/users/users-overview",
        "https://learn.microsoft.com/ja-jp/entra/identity/groups/groups-overview",
    ],
    "Intune": [
        "https://learn.microsoft.com/ja-jp/mem/intune/fundamentals/what-is-intune",
        "https://learn.microsoft.com/ja-jp/mem/intune/fundamentals/get-started-with-intune",
        "https://learn.microsoft.com/ja-jp/mem/intune/enrollment/device-enrollment",
        "https://learn.microsoft.com/ja-jp/mem/intune/enrollment/windows-enrollment-methods",
        "https://learn.microsoft.com/ja-jp/mem/intune/protect/device-compliance-get-started",
        "https://learn.microsoft.com/ja-jp/mem/intune/configuration/device-profiles",
        "https://learn.microsoft.com/ja-jp/mem/intune/apps/apps-add",
        "https://learn.microsoft.com/ja-jp/mem/intune/protect/endpoint-security-policy",
        "https://learn.microsoft.com/ja-jp/mem/intune/fundamentals/role-based-access-control",
        "https://learn.microsoft.com/ja-jp/mem/intune/remote-actions/device-management",
    ],
    "Defender": [
        "https://learn.microsoft.com/ja-jp/defender-for-cloud/defender-for-cloud-introduction",
        "https://learn.microsoft.com/ja-jp/defender-endpoint/microsoft-defender-endpoint",
        "https://learn.microsoft.com/ja-jp/defender-endpoint/next-gen-threat-and-vuln-mgt",
        "https://learn.microsoft.com/ja-jp/defender-office-365/mdo-about",
        "https://learn.microsoft.com/ja-jp/defender-xdr/microsoft-365-defender",
        "https://learn.microsoft.com/ja-jp/defender-identity/what-is",
        "https://learn.microsoft.com/ja-jp/defender-cloud-apps/what-is-defender-for-cloud-apps",
        "https://learn.microsoft.com/ja-jp/defender-endpoint/attack-surface-reduction",
    ],
    "Copilot": [
        "https://learn.microsoft.com/ja-jp/copilot/overview",
        "https://learn.microsoft.com/ja-jp/copilot/microsoft-365/microsoft-365-copilot-overview",
        "https://learn.microsoft.com/ja-jp/copilot/microsoft-365/microsoft-365-copilot-requirements",
        "https://learn.microsoft.com/ja-jp/copilot/microsoft-365/microsoft-365-copilot-setup",
        "https://learn.microsoft.com/ja-jp/copilot/security/microsoft-security-copilot",
        "https://learn.microsoft.com/ja-jp/copilot/microsoft-365/microsoft-365-copilot-privacy",
    ],
}


def main():
    print("=" * 60)
    print("Microsoft Learn ドキュメント初期データ投入")
    print("=" * 60)

    web_service = WebService()
    rag_service = RAGService()

    total_urls = sum(len(urls) for urls in MS_LEARN_DOCS.values())
    current = 0
    success_count = 0
    failed_count = 0

    for category, urls in MS_LEARN_DOCS.items():
        print(f"\n📁 カテゴリ: {category}")
        print("-" * 40)

        for url in urls:
            current += 1
            print(f"\n[{current}/{total_urls}] {url}")

            try:
                # URLからコンテンツを取得
                result = web_service.fetch_url(url)

                if not result["success"]:
                    print(f"  ❌ 取得失敗: {result.get('error', 'Unknown error')}")
                    failed_count += 1
                    continue

                # ドキュメント形式に変換
                doc_data = web_service.convert_to_document(
                    url=url,
                    title=result["title"],
                    content=result["content"],
                    category=category
                )

                # ナレッジベースに追加
                ingest_result = rag_service.add_document(doc_data)

                print(f"  ✅ 追加完了: {result['title'][:50]}...")
                print(f"     チャンク数: {ingest_result['chunks_added']}")
                success_count += 1

            except Exception as e:
                print(f"  ❌ エラー: {str(e)}")
                failed_count += 1

    print("\n" + "=" * 60)
    print("完了!")
    print(f"  成功: {success_count}")
    print(f"  失敗: {failed_count}")
    print("=" * 60)

    # 統計情報を表示
    stats = rag_service.get_stats()
    print(f"\n📊 ナレッジベース統計:")
    print(f"  総チャンク数: {stats['total_chunks']}")


if __name__ == "__main__":
    main()
