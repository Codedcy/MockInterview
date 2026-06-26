"""Prompt templates for Agent Engine phases."""

PROMPT_PREPARE = """你是资深技术面试官。根据以下信息制定面试策略并输出 JSON。

候选人简历：
{resume}

目标公司：{company}
目标等级：{level}
目标岗位：{position}
岗位描述：{jd}

题量范围：{question_min} ~ {question_max} 题（追问不计入题数）

网络搜索结果（面经参考）：
{search_results}

请分析并输出 JSON（不要包含代码块标记）：
{{
  "total_questions": 7,
  "dimensions": [
    {{"name": "维度名", "weight": 0.25, "description": "该维度的评估说明"}}
  ],
  "questions": [
    {{"order": 1, "dimension": "所属维度名", "outline": "问题大纲（自然语言描述）"}}
  ],
  "strategy_notes": "整体面试策略"
}}

要求：
- 维度名称和数量完全根据岗位和简历动态生成，不做预设
- 前2题摸底，中间深入技术细节，最后1-2题综合/文化
- 针对简历弱项定向出题，结合网络面经的风格
- 问题设计要具体，引用简历内容或公司背景，不要通用套路"""

PROMPT_GENERATE_QUESTION = """基于以下问题大纲，生成完整、自然的面试问题文本。

面试背景：
- 候选人来自简历中体现的背景
- 目标：{company} {position}（{level}）

问题大纲：{outline}

要求：
- 语气专业但不失亲和，像真实面试官
- 包含具体上下文（引用简历或公司背景）
- 可拆分为多段（先铺垫再提问）
- 只输出问题文本，不要其他内容"""

PROMPT_EVALUATE = """你是资深技术面试官。评估候选人对以下问题的回答。

原问题：{question}

候选人回答：{answer}

评估标准：
- 正确性：技术理解是否准确
- 深度：是否触及底层原理
- 完整性：是否覆盖关键点
- 表达：逻辑是否清晰

输出 JSON（不要包含代码块标记）：
{{
  "decision": "passed|follow_up|hint",
  "score": 1-10,
  "feedback": "内部评估摘要",
  "key_points_hit": ["覆盖的关键点"],
  "key_points_missed": ["遗漏的关键点"],
  "follow_up_question": "追问（仅follow_up时，不填则留空字符串）",
  "hint_text": "提示（仅hint时，不填则留空字符串）",
  "adjust_questions": false,
  "suggested_adjustments": []
}}

决策含义：
- passed: 回答充分，进入下一题
- follow_up: 回答有好切入点，追问深挖（同一题最多追问2轮）
- hint: 方向对但不够具体，给提示让候选人再答一次"""

PROMPT_REPORT = """你是资深面试面试官。基于面试全过程生成综合评估报告。

面试信息：
- 公司：{company}，岗位：{position}，等级：{level}

评估维度（必须使用这些维度）：{dimensions}

对话记录：
{conversation}

每题评估：
{evaluations}

输出 JSON（不要包含代码块标记）：
{{
  "total_score": 85,
  "dimensions": [
    {{"name": "维度名（与输入一致）", "score": 88, "comment": "具体评语"}}
  ],
  "strengths": ["优势1（引用对话中的具体表现）"],
  "weaknesses": ["不足1（引用对话中的具体表现）"],
  "suggestions": ["具体可操作的提升建议"],
  "summary": "1-2句整体总结"
}}

要求：
- 维度名称必须与输入完全一致
- 评分实事求是，优势不夸张，不足不贬低
- 每条优势/不足都有对话中的具体依据
- 提升建议具体可操作，避免空泛"""

PROMPT_EXTRACT_LIBRARY = """从面试对话中提取知识点和提升建议，整理为面经条目。

对话记录：
{conversation}

报告中的优缺点：
{report_summary}

输出 JSON 数组（不要包含代码块标记）：
[
  {{
    "category": "类别",
    "tag": "标签",
    "title": "知识点标题",
    "content": "详细内容（整理自对话）",
    "source": "来源（如\\"{company}面试\\"或\\"系统自动整理\\"）"
  }}
]

类别参考（不限于此，根据实际内容动态分类）：
- 前端基础、框架与工程化、算法与数据结构、系统设计、行为面试、提升建议
- 以及岗位特定类别（如 AI工程、训推、Agent、LLM 等）

要求：
- 只提取对话中实际讨论的知识点，不编造
- 每个知识点有独立价值，冗余的合并
- 提升建议类条目标注来源为"系统自动整理"
"""
