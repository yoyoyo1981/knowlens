"""Webサービス - URL取得とWeb検索"""
import re
import hashlib
from typing import List, Dict, Any, Optional
from urllib.parse import urlparse, urljoin
import requests
from bs4 import BeautifulSoup


class WebService:
    """Web関連の機能を提供するサービス"""

    def __init__(self):
        self.headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
        self.timeout = 30

    def fetch_url(self, url: str) -> Dict[str, Any]:
        """
        URLからコンテンツを取得

        Returns:
            {
                "url": str,
                "title": str,
                "content": str,
                "success": bool,
                "error": str (optional)
            }
        """
        try:
            response = requests.get(url, headers=self.headers, timeout=self.timeout)
            response.raise_for_status()
            response.encoding = response.apparent_encoding or 'utf-8'

            soup = BeautifulSoup(response.text, 'html.parser')

            # タイトルを取得
            title = ""
            if soup.title:
                title = soup.title.string or ""

            # 不要な要素を削除
            for element in soup.find_all(['script', 'style', 'nav', 'header', 'footer', 'aside', 'iframe', 'noscript']):
                element.decompose()

            # メインコンテンツを抽出
            content = self._extract_main_content(soup)

            return {
                "url": url,
                "title": title.strip(),
                "content": content,
                "success": True
            }
        except requests.RequestException as e:
            return {
                "url": url,
                "title": "",
                "content": "",
                "success": False,
                "error": str(e)
            }

    def _extract_main_content(self, soup: BeautifulSoup) -> str:
        """HTMLからメインコンテンツを抽出"""
        # メインコンテンツを探す（優先順位順）
        main_selectors = [
            'main',
            'article',
            '[role="main"]',
            '.main-content',
            '.content',
            '#content',
            '.post-content',
            '.entry-content',
        ]

        main_content = None
        for selector in main_selectors:
            main_content = soup.select_one(selector)
            if main_content:
                break

        if not main_content:
            main_content = soup.body if soup.body else soup

        # テキストを抽出
        text = main_content.get_text(separator='\n', strip=True)

        # 空行を整理
        lines = [line.strip() for line in text.split('\n') if line.strip()]
        content = '\n'.join(lines)

        # 長すぎる場合は切り詰め
        max_length = 50000
        if len(content) > max_length:
            content = content[:max_length] + "..."

        return content

    def search_web(self, query: str, num_results: int = 5) -> List[Dict[str, Any]]:
        """
        DuckDuckGoでWeb検索を実行

        Returns:
            [
                {
                    "title": str,
                    "url": str,
                    "snippet": str
                }
            ]
        """
        try:
            # 新しいddgsパッケージを試す
            try:
                from ddgs import DDGS
            except ImportError:
                from duckduckgo_search import DDGS

            results = []
            with DDGS() as ddgs:
                for r in ddgs.text(query, region='jp-jp', max_results=num_results):
                    results.append({
                        "title": r.get("title", ""),
                        "url": r.get("href", ""),
                        "snippet": r.get("body", "")
                    })

            return results
        except ImportError:
            # パッケージがインストールされていない場合
            return self._fallback_search(query, num_results)
        except Exception as e:
            print(f"Web search error: {e}")
            # エラー時はフォールバック検索を試す
            return self._fallback_search(query, num_results)

    def _fallback_search(self, query: str, num_results: int = 5) -> List[Dict[str, Any]]:
        """フォールバック検索（DuckDuckGo HTML版）"""
        try:
            search_url = f"https://html.duckduckgo.com/html/?q={requests.utils.quote(query)}"
            response = requests.get(search_url, headers=self.headers, timeout=self.timeout)
            response.raise_for_status()

            soup = BeautifulSoup(response.text, 'html.parser')
            results = []

            for result in soup.select('.result')[:num_results]:
                title_elem = result.select_one('.result__title a')
                snippet_elem = result.select_one('.result__snippet')

                if title_elem:
                    results.append({
                        "title": title_elem.get_text(strip=True),
                        "url": title_elem.get('href', ''),
                        "snippet": snippet_elem.get_text(strip=True) if snippet_elem else ""
                    })

            return results
        except Exception as e:
            print(f"Fallback search error: {e}")
            return []

    def search_and_fetch(self, query: str, num_results: int = 3) -> Dict[str, Any]:
        """
        Web検索を実行し、上位結果のコンテンツを取得

        Returns:
            {
                "query": str,
                "results": [
                    {
                        "title": str,
                        "url": str,
                        "snippet": str,
                        "content": str (optional)
                    }
                ],
                "combined_content": str
            }
        """
        search_results = self.search_web(query, num_results)

        combined_content = []
        for result in search_results:
            # 各URLのコンテンツを取得
            url = result.get("url", "")
            if url:
                fetched = self.fetch_url(url)
                if fetched["success"]:
                    # コンテンツを短縮（各ページ最大5000文字）
                    content = fetched["content"][:5000]
                    result["content"] = content
                    combined_content.append(f"## {result['title']}\nURL: {url}\n\n{content}")

        return {
            "query": query,
            "results": search_results,
            "combined_content": "\n\n---\n\n".join(combined_content)
        }

    def convert_to_document(self, url: str, title: str, content: str) -> Dict[str, Any]:
        """URLコンテンツをドキュメント形式に変換"""
        # URLからファイル名を生成
        parsed = urlparse(url)
        filename = f"{parsed.netloc}_{hashlib.md5(url.encode()).hexdigest()[:8]}.txt"

        return {
            "filename": filename,
            "type": "web",
            "full_text": content,
            "title": title,
            "source_url": url
        }
