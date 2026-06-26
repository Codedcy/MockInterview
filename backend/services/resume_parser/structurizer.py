"""LLM-based resume Markdown structurizer — reorganize only, never expand."""

RESUME_STRUCT_PROMPT = """你是一个简历信息整理器。只做整理，不扩展。

输入是一份 Markdown 格式的简历原文。

严格规则：
1. 只整理简历中明确写到的信息，不添加、不推测、不编造
2. 保持原文措辞，不要改写或润色
3. 保留简历原有的所有章节，按原文顺序重新组织排版
4. 简历中有但不在常见范围内的章节（如"开源贡献"、"专利"、"论文"、"证书"、"社区活动"、"语言能力"等）同样保留整理
5. 缺失的章节不要凭空生成
6. 输出仍然是 Markdown，使用清晰的标题层级（# ## ###）
"""


async def structurize_resume(llm, raw_markdown: str) -> str:
    """Use LLM to reorganize resume markdown. Returns organized markdown."""
    response = await llm.chat(
        system_prompt=RESUME_STRUCT_PROMPT,
        user_message=raw_markdown,
    )
    return response
