"""Bing search — HTML scraping with regex extraction."""
import httpx
import re
from dataclasses import dataclass


@dataclass
class SearchResult:
    title: str
    url: str
    snippet: str


class BingSearch:
    BASE_URL = "https://cn.bing.com/search"
    HEADERS = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/130.0.0.0 Safari/537.36"
        ),
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    }

    async def search(self, query: str, num: int = 8) -> list[SearchResult]:
        params = {"q": query, "count": min(num, 20), "setlang": "zh-Hans"}
        async with httpx.AsyncClient(timeout=15, follow_redirects=True) as client:
            resp = await client.get(self.BASE_URL, params=params, headers=self.HEADERS)
            resp.raise_for_status()
            return self._parse(resp.text)

    def _parse(self, html: str) -> list[SearchResult]:
        results = []
        pattern = re.compile(
            r'<li class="b_algo"[^>]*>.*?'
            r'<h2[^>]*>.*?<a[^>]*href="([^"]+)"[^>]*>(.*?)</a>.*?</h2>'
            r'.*?<p[^>]*>(.*?)</p>',
            re.DOTALL,
        )
        for m in pattern.finditer(html):
            url = m.group(1)
            title = self._strip(m.group(2))
            snippet = self._strip(m.group(3))
            if url and title:
                results.append(SearchResult(title=title, url=url, snippet=snippet))
        return results

    @staticmethod
    def _strip(text: str) -> str:
        text = re.sub(r"<[^>]+>", " ", text)
        text = re.sub(r"&[a-z]+;", " ", text)
        text = re.sub(r"\s+", " ", text)
        return text.strip()
