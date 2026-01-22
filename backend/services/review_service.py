"""
間隔反復学習サービス
SM-2アルゴリズムベースの復習スケジューリング
"""
import json
from datetime import datetime, timedelta
from pathlib import Path
from typing import Optional
from dataclasses import dataclass, asdict
import math


@dataclass
class ReviewCard:
    """復習カード"""
    id: str
    term: str
    question: str
    answer: str
    category: str  # 'glossary' or 'knowledge'
    # SM-2 parameters
    ease_factor: float = 2.5  # 難易度係数（1.3〜2.5）
    interval: int = 0  # 復習間隔（日数）
    repetitions: int = 0  # 連続正解回数
    next_review: str = ""  # 次回復習日 (ISO format)
    last_review: str = ""  # 最終復習日 (ISO format)
    created_at: str = ""  # 作成日


@dataclass
class ReviewStats:
    """学習統計"""
    total_cards: int = 0
    cards_due_today: int = 0
    cards_learned: int = 0
    cards_new: int = 0
    average_ease: float = 2.5
    streak_days: int = 0


class ReviewService:
    """間隔反復学習サービス"""

    def __init__(self, data_dir: str = "./data"):
        self.data_dir = Path(data_dir)
        self.cards_file = self.data_dir / "review_cards.json"
        self.stats_file = self.data_dir / "review_stats.json"
        self._ensure_data_dir()
        self._cards: dict[str, ReviewCard] = {}
        self._load_cards()

    def _ensure_data_dir(self):
        """データディレクトリを作成"""
        self.data_dir.mkdir(parents=True, exist_ok=True)

    def _load_cards(self):
        """カードをファイルから読み込み"""
        if self.cards_file.exists():
            try:
                with open(self.cards_file, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                    for card_id, card_data in data.items():
                        self._cards[card_id] = ReviewCard(**card_data)
            except Exception as e:
                print(f"Error loading cards: {e}")
                self._cards = {}

    def _save_cards(self):
        """カードをファイルに保存"""
        try:
            with open(self.cards_file, 'w', encoding='utf-8') as f:
                data = {card_id: asdict(card) for card_id, card in self._cards.items()}
                json.dump(data, f, ensure_ascii=False, indent=2)
        except Exception as e:
            print(f"Error saving cards: {e}")

    def create_card(
        self,
        term: str,
        question: str,
        answer: str,
        category: str = "glossary"
    ) -> ReviewCard:
        """新しい復習カードを作成"""
        card_id = f"{category}_{term.lower().replace(' ', '_')}_{datetime.now().strftime('%Y%m%d%H%M%S')}"

        # 既存のカードがあるか確認（同じtermで）
        existing = self.get_card_by_term(term)
        if existing:
            return existing

        now = datetime.now().isoformat()
        card = ReviewCard(
            id=card_id,
            term=term,
            question=question,
            answer=answer,
            category=category,
            next_review=now,  # すぐに復習可能
            created_at=now
        )
        self._cards[card_id] = card
        self._save_cards()
        return card

    def get_card_by_term(self, term: str) -> Optional[ReviewCard]:
        """用語でカードを検索"""
        for card in self._cards.values():
            if card.term.lower() == term.lower():
                return card
        return None

    def get_card(self, card_id: str) -> Optional[ReviewCard]:
        """IDでカードを取得"""
        return self._cards.get(card_id)

    def get_all_cards(self) -> list[ReviewCard]:
        """全てのカードを取得"""
        return list(self._cards.values())

    def get_due_cards(self, limit: int = 20) -> list[ReviewCard]:
        """今日復習すべきカードを取得"""
        now = datetime.now()
        due_cards = []

        for card in self._cards.values():
            if card.next_review:
                next_review_date = datetime.fromisoformat(card.next_review)
                if next_review_date <= now:
                    due_cards.append(card)

        # 期限が古い順にソート
        due_cards.sort(key=lambda c: c.next_review)
        return due_cards[:limit]

    def review_card(self, card_id: str, quality: int) -> Optional[ReviewCard]:
        """
        カードを復習し、SM-2アルゴリズムで次回復習日を計算

        quality: 0-5の評価
            0 - 全く覚えていない
            1 - 間違えた
            2 - 難しかったが思い出せた
            3 - 正解したが少し迷った
            4 - 正解（簡単）
            5 - 完璧
        """
        card = self._cards.get(card_id)
        if not card:
            return None

        now = datetime.now()
        card.last_review = now.isoformat()

        # SM-2アルゴリズム
        if quality < 3:
            # 失敗：間隔をリセット
            card.repetitions = 0
            card.interval = 1
        else:
            # 成功：間隔を延長
            if card.repetitions == 0:
                card.interval = 1
            elif card.repetitions == 1:
                card.interval = 3
            else:
                card.interval = round(card.interval * card.ease_factor)

            card.repetitions += 1

        # 難易度係数を更新
        card.ease_factor = max(1.3, card.ease_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)))

        # 次回復習日を設定
        next_review = now + timedelta(days=card.interval)
        card.next_review = next_review.isoformat()

        self._save_cards()
        return card

    def get_stats(self) -> ReviewStats:
        """学習統計を取得"""
        now = datetime.now()
        cards = list(self._cards.values())

        due_today = sum(1 for c in cards if c.next_review and datetime.fromisoformat(c.next_review) <= now)
        learned = sum(1 for c in cards if c.repetitions > 0)
        new_cards = sum(1 for c in cards if c.repetitions == 0)

        avg_ease = 2.5
        if cards:
            avg_ease = sum(c.ease_factor for c in cards) / len(cards)

        return ReviewStats(
            total_cards=len(cards),
            cards_due_today=due_today,
            cards_learned=learned,
            cards_new=new_cards,
            average_ease=round(avg_ease, 2)
        )

    def create_cards_from_glossary(self, glossary_terms: list[dict]) -> list[ReviewCard]:
        """用語集から復習カードを一括作成"""
        created_cards = []

        for term_data in glossary_terms:
            term = term_data.get('term', '')
            short_desc = term_data.get('short_description', '')
            detailed_desc = term_data.get('detailed_description', '')

            if not term:
                continue

            # 質問と回答を生成
            question = f"「{term}」とは何ですか？"
            answer = short_desc
            if detailed_desc:
                answer = f"{short_desc}\n\n【詳細】\n{detailed_desc}"

            card = self.create_card(
                term=term,
                question=question,
                answer=answer,
                category="glossary"
            )
            created_cards.append(card)

        return created_cards

    def delete_card(self, card_id: str) -> bool:
        """カードを削除"""
        if card_id in self._cards:
            del self._cards[card_id]
            self._save_cards()
            return True
        return False
