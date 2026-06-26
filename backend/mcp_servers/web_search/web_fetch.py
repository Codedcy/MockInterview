"""Single-page content fetcher with text extraction."""
import httpx
import re


class WebFetch:
    HEADERS = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36"
        ),
        "Accept": "text/html,application/xhtml+xml",
        "Accept-Language": "zh-CN,zh;q=0.9",
    }

    async def fetch(self, url: str, max_length: int = 8000) -> str:
        try:
            async with httpx.AsyncClient(timeout=15, follow_redirects=True) as client:
                resp = await client.get(url, headers=self.HEADERS)
                resp.raise_for_status()
                text = self._extract(resp.text)
                return text[:max_length]
        except Exception as e:
            return f"[无法抓取页面: {e}]"

    def _extract(self, html: str) -> str:
        try:
            import trafilatura  # lazy import
            text = trafilatura.extract(
                html, include_links=False, include_images=False,
                include_tables=False, favor_precision=True,
            )
            if text and len(text) > 200:
                return text
        except ImportError:
            pass
        return self._regex_extract(html)

    def _regex_extract(self, html: str) -> str:
        text = re.sub(
            r"<(script|style|nav|footer|header)[^>]*>.*?</\1>",
            "", html, flags=re.DOTALL,
        )
        text = re.sub(r"<[^>]+>", "\n", text)
        text = re.sub(r"&nbsp;", " ", text)
        text = re.sub(r"&[a-z]+;", " ", text)
        text = re.sub(r"&#\d+;", " ", text)
        text = re.sub(r"[ \t]+", " ", text)
        text = re.sub(r"\n\s*\n", "\n\n", text)
        return text.strip()
