"""Web Search MCP Server — FastMCP entry point."""
from fastmcp import FastMCP
from .bing_search import BingSearch
from .web_fetch import WebFetch

mcp = FastMCP("web-search")
bing = BingSearch()
fetcher = WebFetch()


@mcp.tool()
async def web_search(query: str, num: int = 8) -> list[dict]:
    """Search the web and return results with title, url, snippet."""
    results = await bing.search(query, min(num, 20))
    return [{"title": r.title, "url": r.url, "snippet": r.snippet} for r in results]


@mcp.tool()
async def web_fetch(url: str, max_length: int = 8000) -> str:
    """Fetch a webpage and extract its main text content."""
    return await fetcher.fetch(url, max_length)


def main():
    mcp.run()


if __name__ == "__main__":
    main()
