"""Function calling tool definitions for DeepSeek API."""

WEB_SEARCH_TOOL = {
    "type": "function",
    "function": {
        "name": "web_search",
        "description": "搜索互联网获取信息，返回相关页面的标题、URL和摘要。用于搜索面经、技术趋势、公司信息等。",
        "parameters": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "搜索关键词"},
                "num": {"type": "integer", "description": "返回结果数量，默认8，最大20", "default": 8},
            },
            "required": ["query"],
        },
    },
}

WEB_FETCH_TOOL = {
    "type": "function",
    "function": {
        "name": "web_fetch",
        "description": "抓取指定URL的页面正文内容，提取纯文本。用于深入阅读面经详情。",
        "parameters": {
            "type": "object",
            "properties": {
                "url": {"type": "string", "description": "要抓取的页面URL"},
                "max_length": {"type": "integer", "description": "最大返回文本长度", "default": 8000},
            },
            "required": ["url"],
        },
    },
}

ALL_TOOLS = [WEB_SEARCH_TOOL, WEB_FETCH_TOOL]
