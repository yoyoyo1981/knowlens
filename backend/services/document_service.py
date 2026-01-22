"""ドキュメント取り込みサービス - Word/PowerPointファイルの解析"""
import os
from pathlib import Path
from typing import List, Dict, Any
from docx import Document
from pptx import Presentation


class DocumentService:
    """Word/PowerPointドキュメントを解析してテキストを抽出するサービス"""

    def __init__(self, documents_dir: str = "./documents"):
        self.documents_dir = Path(documents_dir)
        self.documents_dir.mkdir(parents=True, exist_ok=True)

    def extract_text_from_docx(self, file_path: str) -> Dict[str, Any]:
        """Wordファイルからテキストを抽出"""
        doc = Document(file_path)
        paragraphs = []

        for para in doc.paragraphs:
            text = para.text.strip()
            if text:
                paragraphs.append({
                    "text": text,
                    "style": para.style.name if para.style else "Normal"
                })

        # テーブルからもテキストを抽出
        tables_text = []
        for table in doc.tables:
            table_content = []
            for row in table.rows:
                row_text = [cell.text.strip() for cell in row.cells]
                table_content.append(" | ".join(row_text))
            tables_text.append("\n".join(table_content))

        return {
            "filename": os.path.basename(file_path),
            "type": "docx",
            "paragraphs": paragraphs,
            "tables": tables_text,
            "full_text": self._combine_content(paragraphs, tables_text)
        }

    def extract_text_from_pptx(self, file_path: str) -> Dict[str, Any]:
        """PowerPointファイルからテキストを抽出"""
        prs = Presentation(file_path)
        slides = []

        for slide_num, slide in enumerate(prs.slides, 1):
            slide_content = {
                "slide_number": slide_num,
                "texts": []
            }

            for shape in slide.shapes:
                if hasattr(shape, "text") and shape.text.strip():
                    slide_content["texts"].append(shape.text.strip())

            if slide_content["texts"]:
                slides.append(slide_content)

        return {
            "filename": os.path.basename(file_path),
            "type": "pptx",
            "slides": slides,
            "full_text": self._combine_slides(slides)
        }

    def _combine_content(self, paragraphs: List[Dict], tables: List[str]) -> str:
        """段落とテーブルを結合してフルテキストを作成"""
        texts = [p["text"] for p in paragraphs]
        texts.extend(tables)
        return "\n\n".join(texts)

    def _combine_slides(self, slides: List[Dict]) -> str:
        """スライドコンテンツを結合"""
        result = []
        for slide in slides:
            slide_text = f"[スライド {slide['slide_number']}]\n"
            slide_text += "\n".join(slide["texts"])
            result.append(slide_text)
        return "\n\n".join(result)

    def process_file(self, file_path: str) -> Dict[str, Any]:
        """ファイルを処理してテキストを抽出"""
        path = Path(file_path)

        if path.suffix.lower() == ".docx":
            return self.extract_text_from_docx(file_path)
        elif path.suffix.lower() == ".pptx":
            return self.extract_text_from_pptx(file_path)
        else:
            raise ValueError(f"サポートされていないファイル形式: {path.suffix}")

    def process_directory(self, directory: str = None) -> List[Dict[str, Any]]:
        """ディレクトリ内のすべてのドキュメントを処理"""
        dir_path = Path(directory) if directory else self.documents_dir
        results = []

        for file_path in dir_path.glob("**/*"):
            if file_path.suffix.lower() in [".docx", ".pptx"]:
                try:
                    result = self.process_file(str(file_path))
                    result["source_path"] = str(file_path)
                    results.append(result)
                except Exception as e:
                    print(f"Error processing {file_path}: {e}")

        return results

    def chunk_text(self, text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
        """テキストをチャンクに分割"""
        if len(text) <= chunk_size:
            return [text]

        chunks = []
        start = 0

        while start < len(text):
            end = start + chunk_size

            # 文の途中で切れないように調整
            if end < len(text):
                # 句点、改行、または空白で区切りを探す
                for sep in ["。", "\n", ".", " "]:
                    last_sep = text[start:end].rfind(sep)
                    if last_sep != -1:
                        end = start + last_sep + 1
                        break

            chunk = text[start:end].strip()
            if chunk:
                chunks.append(chunk)

            start = end - overlap

        return chunks
