# MockInterview — 端到端系统设计文档

> **版本:** v1.0 | **日期:** 2026-06-25 | **状态:** Draft

---

## 1. 产品概述

MockInterview 是 AI 驱动的模拟面试平台。用户上传简历、配置目标公司与岗位后，AI Agent 基于简历内容、目标岗位要求和网络检索信息，动态生成个性化面试问题列表，进行实时对话式面试。支持流式输出、追问、语音输入。面试完成后自动生成多维度评估报告，并按类别自动整理个人面经库。

**核心差异化：** 问题来自简历 + 岗位 + 网络实时信息，而非固定题库；维度根据岗位动态生成，不做预设。

---

## 2. 技术决策总览

| 维度 | 选择 |
|---|---|
| 前端框架 | React 18 + TypeScript + Vite |
| 样式方案 | Tailwind CSS（1:1 映射原型 design tokens） |
| 状态管理 | Zustand |
| 后端框架 | Python 3.12 + FastAPI |
| 数据库 | SQLite + aiosqlite（async） |
| ORM | SQLAlchemy 2.0 |
| LLM | DeepSeek V4 Pro（OpenAI 兼容 API，1.6T MoE，1M ctx） |
| Agent 编排 | 手写 Python 编排逻辑（4 阶段状态机） |
| MCP | FastMCP（WebSearch 工具） |
| 语音输入 | Web Speech API（浏览器端，连续长时识别） |
| 简历解析 | pdfplumber + python-docx，先转 Markdown，LLM 仅整理不扩展 |
| OCR | 可选接口适配层，配置了就用，未配置跳过 |
| 部署 | Web 应用 + 一键启动脚本（start.bat / start.sh） |
| 用户系统 | 单用户模式，无登录 |

---

## 3. 前端设计

### 3.1 项目结构

```
frontend/
├── index.html
├── package.json
├── vite.config.ts              # proxy /api → backend
├── tailwind.config.ts          # design tokens from prototype :root
├── tsconfig.json
├── src/
│   ├── main.tsx
│   ├── App.tsx                 # Routes + AppShell
│   ├── styles/index.css        # Tailwind directives + custom classes
│   ├── lib/
│   │   ├── api.ts              # fetch wrapper
│   │   ├── sse.ts              # EventSource wrapper
│   │   └── speech.ts           # Web Speech utils
│   ├── store/
│   │   ├── interview.ts        # Zustand: interview session state
│   │   └── app.ts              # Zustand: global state
│   ├── hooks/
│   │   ├── useSSE.ts
│   │   ├── useSpeech.ts
│   │   └── useInterview.ts
│   ├── components/
│   │   ├── layout/             # AppShell, Sidebar
│   │   ├── ui/                 # Button, Card, Badge, Input, Select, Textarea, EmptyState, ScoreRing
│   │   ├── interview/          # ChatPanel, MessageBubble, StreamingText, VoiceButton, ChatInputArea, QuestionPanel
│   │   ├── resume/             # UploadZone, ResumeList, ResumePreview
│   │   ├── report/             # DimensionBar, ProConList, SuggestionList
│   │   └── library/            # SearchBar, FilterChips, LibAccordion, LibItem
│   └── pages/
│       ├── LandingPage.tsx
│       ├── DashboardPage.tsx
│       ├── ResumesPage.tsx
│       ├── CreateInterviewPage.tsx
│       ├── InterviewPage.tsx   # 核心：SSE 流式 + 语音 + 问题面板
│       ├── ReportPage.tsx
│       ├── LibraryPage.tsx
│       └── ResumePreviewPage.tsx
```

### 3.2 Tailwind Design Token 映射

从原型 `styles.css` 的 `:root` 变量映射到 Tailwind `theme.extend`：

- **Colors:** `bg`, `surface`, `surface-warm`, `fg`, `fg-2`, `muted`, `meta`, `border`, `border-soft`, `accent`/`hover`/`active`/`on`, `success`, `warn`, `danger`
- **Fonts:** `display` (SF Pro Display), `body` (SF Pro Text), `mono` (SF Mono)
- **Font sizes:** `xs` (12px) ~ `3xl` (56px)
- **Border radii:** `sm` (8px), `md` (12px), `lg` (18px), `pill` (980px)
- **Shadows:** `ring`, `raised`, `focus-ring`

原型现有组件类（`.btn-*`, `.card`, `.upload-zone`, `.interview-layout` 等）转为 React 组件，视觉 1:1 还原。

### 3.3 面试会话状态（Zustand Store）

```typescript
interface InterviewSessionState {
  interview: Interview | null;
  questions: Question[];
  messages: Message[];
  isStreaming: boolean;
  streamingText: string;
  isRecording: boolean;
  transcriptBuffer: string;
  currentQuestionIndex: number;
  totalQuestions: number;

  // Actions
  connectSSE: (interviewId: number) => void;
  closeSSE: () => void;
  sendAnswer: (text: string) => Promise<void>;
  startRecording: () => void;
  stopRecording: () => void;
}
```

SSE 通过在组件外直接操作 store 实现（Zustand 天然支持 `set`/`get` 在组件外调用）。

### 3.4 SSE 客户端

```typescript
connectSSE: (interviewId) => {
  const es = new EventSource(`/api/v1/interviews/${interviewId}/stream`);
  es.addEventListener('start', handleStart);
  es.addEventListener('token', handleToken);
  es.addEventListener('question', handleQuestion);
  es.addEventListener('evaluation', handleEvaluation);
  es.addEventListener('follow_up', handleFollowUp);
  es.addEventListener('complete', handleComplete);
  es.addEventListener('error', () => setTimeout(reconnect, 3000));
}
```

事件类型：`start` | `token` | `question` | `evaluation` | `follow_up` | `hint` | `complete` | `error`

### 3.5 语音输入（Web Speech API）

- `SpeechRecognition` API，`continuous: true`，`interimResults: true`，`lang: 'zh-CN'`
- 分段累积到 `transcriptParts[]`，用户点击停止后将合并文本移入输入框
- 错误静默恢复（`no-speech`/`network` 自动重试）
- 不支持 Web Speech API 的浏览器隐藏语音按钮
- 完全还原原型语音按钮的脉冲动画效果

---

## 4. 后端设计

### 4.1 项目结构

```
backend/
├── main.py                    # FastAPI 入口
├── config.py                  # 配置（DB path, DeepSeek key, OCR config 等）
├── database.py                # SQLite + 表初始化
├── models/                    # SQLAlchemy ORM
│   ├── resume.py
│   ├── interview.py
│   ├── question.py
│   ├── message.py
│   ├── report.py
│   └── library.py
├── schemas/                   # Pydantic 模型
├── routers/                   # FastAPI 路由（薄层）
├── services/                  # 业务逻辑
│   ├── resume_service.py
│   ├── resume_parser/
│   │   ├── parser.py          # 统一入口
│   │   ├── pdf_parser.py      # pdfplumber
│   │   ├── docx_parser.py     # python-docx
│   │   ├── ocr_adapter.py     # OCR 适配层（可选）
│   │   └── structurizer.py    # LLM 整理 Markdown
│   ├── interview_service.py
│   ├── report_service.py
│   └── library_service.py
├── agent/                     # Agent Engine
│   ├── engine.py              # 4 阶段编排
│   ├── llm_client.py          # DeepSeek API（chat + streaming）
│   ├── mcp_client.py          # MCP 客户端管理
│   ├── prompts.py             # System Prompt 模板
│   └── tools.py               # Function Calling schema 定义
├── mcp_servers/
│   └── web_search/
│       ├── server.py          # FastMCP 入口
│       ├── bing_search.py     # Bing HTML 抓取 + 正则解析
│       ├── web_fetch.py       # 页面抓取 + 正文提取
│       └── text_cleaner.py    # HTML 清洗
└── data/
    └── mockinterview.db
```

### 4.2 数据库模型

6 张表：`resumes`, `interviews`, `questions`, `messages`, `reports`, `library_items`

**Interviews 关键字段：**
- `duration: int | None` — 预计时长（15/30/45/自定义）
- `question_min: int` — 最小题数，默认 7
- `question_max: int` — 最大题数，默认 9
- `status: str` — `in_progress` / `completed`

**JSON 存储策略：** SQLite 不支持原生 JSON，用 SQLAlchemy `JSON` 类型自动序列化为 TEXT。

### 4.3 API 路由

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/resumes` | 上传简历（multipart） |
| `GET` | `/api/v1/resumes` | 简历列表 |
| `GET` | `/api/v1/resumes/{id}` | 简历详情（含解析后的 Markdown） |
| `DELETE` | `/api/v1/resumes/{id}` | 删除简历 |
| `POST` | `/api/v1/interviews` | 创建面试 |
| `GET` | `/api/v1/interviews` | 面试列表 |
| `GET` | `/api/v1/interviews/{id}` | 面试详情 |
| `POST` | `/api/v1/interviews/{id}/start` | 开始面试 → SSE 流 |
| `POST` | `/api/v1/interviews/{id}/answer` | 提交回答 |
| `POST` | `/api/v1/interviews/{id}/end` | 结束面试 |
| `GET` | `/api/v1/reports/{id}` | 报告详情 |
| `GET` | `/api/v1/interviews/{id}/report` | 面试关联报告 |
| `GET` | `/api/v1/library` | 面经列表（`?category=&search=`） |
| `PATCH` | `/api/v1/library/{id}` | 更新面经内容 |

### 4.4 SSE 通信模型

Agent Engine 内部使用两个 `asyncio.Queue`：
- `stream_queue` → Agent 推送事件 → SSE `StreamingResponse`
- `answer_queue` → POST `/answer` 注入用户回答 → Agent 阻塞处接收

前端：一个 `POST /start` 启动 → 后续通过 `EventSource` 消费 SSE，通过 `POST /answer` 发送回答。

### 4.5 面试时长/题量配置

创建面试表单新增：
- 快捷选项：15 分钟（约 5-6 题）、30 分钟（约 7-9 题，默认）、45 分钟（约 9-12 题）
- 自定义：`question_min` ~ `question_max`，取值范围 [1, 20]

Agent 根据范围规划题数，追问不计入题数。

---

## 5. Agent Engine 设计

### 5.1 架构概览

```
FastAPI 启动
  ├── 初始化 MCPClientManager
  ├── 连接 web-search MCP Server
  └── InterviewAgent 实例化（注入 llm, mcp, db, stream_queue）

面试生命周期:
  Phase 1: PREPARE  ─→ 搜索面经+分析简历 → 生成动态维度+问题大纲
  Phase 2: EXECUTE  ─→ 逐题流式输出→等待回答→评估→决策(pass/follow_up/hint)
  Phase 3: REPORT   ─→ 综合评估→生成报告
  Phase 4: EXTRACT  ─→ 提取知识点→写入面经库
```

### 5.2 Phase 1: PREPARE（准备阶段）

**输入：** 简历 Markdown + 公司/等级/岗位 + JD（可选）+ 题量范围

**步骤：**
1. 调用 `web_search` MCP 工具搜索目标公司面经 + 岗位技术趋势
2. 调用 `web_fetch` 获取最有价值的 2-3 篇面经详情
3. LLM 分析简历，识别强项/弱项
4. LLM 综合所有信息，输出面试策略 JSON：
   - `total_questions`（在题量范围内）
   - `dimensions[]`（动态生成的评估维度，含 name、weight、description）
   - `questions[]`（问题大纲列表，含 order、dimension、outline）
   - `strategy_notes`（整体策略说明）

**维度示例（AI 工程师岗位）：** LLM 架构理解、Agent 系统设计、训练与推理工程、Prompt 工程与评估、工程落地能力、技术视野与学习能力

**维度示例（前端工程师岗位）：** JS/TS 深度、框架与工程化、系统设计、性能优化、CSS/UI 工程、技术视野

维度不做任何硬编码假设，完全由 Agent 根据上下文动态决定。

### 5.3 Phase 2: EXECUTE（执行阶段）

主循环伪代码：

```
for each question_outline in strategy.questions:
    1. LLM 生成完整问题文本（流式）
       → SSE: token, token, token, ..., question
    2. 等待用户回答 (await answer_queue.get())
    3. LLM 评估回答
       → SSE: evaluation (内部，不展示)
    4. 决策:
       - passed → 下一题
       - follow_up → 生成追问 → 回到步骤 2
       - hint → 给提示 → 回到步骤 2
       - adjust → 调整后续问题大纲
```

**追问循环保护：** 同一题最多追问 2 轮，防止陷入死循环。

**问题动态调整：** 如果评估中发现候选人对某领域特别强或特别弱，Agent 可调整后续问题的大纲，替换或重排。

**主动结束面试（`POST /end`）：** 用户可在面试中途主动结束。Agent 收到结束信号后，立即跳过剩余问题，已完成的问答纳入报告评估（未完成的不扣分），直接进入 Phase 3 生成报告。

### 5.4 Phase 3: REPORT（报告生成）

**输入：** 完整对话记录 + 每题评估结果 + Phase 1 生成的维度定义

**LLM 使用 Phase 1 产出的同一套 `dimensions[]` 进行评分**，确保报告维度与面试设计一致。

**输出：**
- `total_score`（0-100）
- `dimensions[]`（每个维度的 score + comment）
- `strengths[]`（3-5 条具体优势，引用对话中的实际情况）
- `weaknesses[]`（3-5 条待提升项）
- `suggestions[]`（4+ 条可操作建议）
- `summary`（整体总结）

### 5.5 Phase 4: EXTRACT（面经提取，异步）

**输入：** 对话记录 + 报告中的优缺点

**LLM 提取：**
1. 从对话中识别技术知识点
2. 从评估中提取待提升项
3. 按类别归档（前端基础/框架工程化/算法/系统设计/行为面试/提升建议 + 岗位特定类别）
4. 生成标题 + 标签 + 内容
5. 标注来源（公司名 + 面试）

**输出：** LibraryItem 列表 → 写入数据库

### 5.6 LLM Client（DeepSeek V4 Pro）

```python
# agent/llm_client.py

class LLMClient:
    BASE_URL = "https://api.deepseek.com"
    MODEL = "deepseek-v4-pro"
    
    async def chat(
        self, messages, tools=None, response_format=None,
        reasoning_effort=None,  # "high" | "max" for thinking mode
    ) -> ChatCompletion:
        ...
    
    async def chat_stream(self, messages, ...) -> AsyncIterator[str]:
        """流式返回 token 片段"""
        ...
```

- OpenAI 兼容 API，`/v1/chat/completions`
- 温度: `1.0`, `top_p: 1.0`（DeepSeek 推荐值）
- Thinking mode: Phase 1/3/4 使用 `reasoning_effort="high"`，Phase 2 出题/评估使用默认

### 5.7 MCP 集成

Agent Engine 通过 `MCPClientManager` 以子进程方式启动 MCP Server（FastMCP），通过 stdio 通信。

**web-search MCP Server 提供两个工具：**
- `web_search(query, num)` → `[{title, url, snippet}]`
- `web_fetch(url, max_length)` → 正文文本

**工具调用流程：** Agent 向 DeepSeek 发送带 `tools` 的消息 → LLM 返回 `tool_calls` → Agent 通过 MCP Client 执行 → 结果注入 `role: "tool"` 消息 → 继续 LLM 对话。

### 5.8 WebSearch 实现

Bing 搜索直接抓取 HTML 页面（`https://www.bing.com/search?q=...`），正则提取 `class="b_algo"` 中的标题/链接/摘要。页面抓取使用 `trafilatura`（优先）或正则回退提取正文。User-Agent 伪装浏览器。

---

## 6. 简历解析

### 6.1 流程

```
PDF/DOCX → 提取为 Markdown → 文本不足+OCR已配 → OCR补提
                                    │
                                    ▼
                          LLM 整理 Markdown
                          （只整理结构，不扩展）
                                    │
                                    ▼
                          存入 content_text + content_structured
```

### 6.2 关键约束

1. pdfplumber / python-docx 提取时保留格式（字号/加粗→标题，列表→`-`，表格→markdown table）
2. LLM 整理规则：只提取已有信息，不编造；保持原文措辞；缺失章节跳过不输出
3. 简历中非标准章节（专利、论文、开源贡献、证书、语言能力等）同样保留，按原文顺序组织
4. OCR 适配层可按需接入阿里云 OCR / 百度 OCR / PaddleOCR

### 6.3 语言

全中文界面和提示词，面试和报告为中文生成。

---

## 7. 错误处理与边界

### 7.0 后端错误响应格式

所有错误响应使用统一结构，同时携带机器可读的 `code` 和面向用户的 `userMessage`：

```json
{
  "code": "PARSE_ERROR_UNSUPPORTED_FORMAT",
  "userMessage": "该文件格式暂不支持，请上传 PDF 或 DOCX 格式的简历",
  "detail": "file type: .xlsx"
}
```

- `code` — 机器可读错误码，前端可据此做逻辑判断
- `userMessage` — 人性化错误描述，可直接展示
- `detail` — 仅开发调试用途，**前端默认不展示**，用户点击「查看详情」才展开

### 7.1 前端错误展示规范

**核心原则：** 永远不向用户展示 HTTP 状态码、原始异常信息或技术堆栈。后端返回的 `userMessage` 直接展示；纯前端错误（如上传前校验）由本地字典提供消息。

```typescript
// lib/errors.ts

// 纯前端错误的消息映射（后端已返回 userMessage 的不用重复定义）
const CLIENT_ERROR_MESSAGES: Record<string, string> = {
  UPLOAD_NO_FILE:               "请先选择一个文件再上传",
  UPLOAD_UNSUPPORTED_TYPE:      "该文件格式暂不支持，请上传 PDF 或 DOCX 格式的简历",
  UPLOAD_FILE_TOO_LARGE:        "文件大小超过 10MB 限制",
  MICROPHONE_DENIED:            "需要麦克风权限才能使用语音输入，请在浏览器设置中允许",
  BROWSER_NO_SPEECH:            "当前浏览器不支持语音输入，请使用 Chrome 或 Edge",
  SERVICE_UNREACHABLE:          "无法连接服务，请确认服务已启动",
};

// 统一展示：优先用后端 userMessage，回退到客户端字典
function getUserMessage(error: ApiError | ClientError): string {
  return error.userMessage
    ?? CLIENT_ERROR_MESSAGES[error.code]
    ?? "操作失败，请稍后重试";
}
```

**错误展示组件：**

```
┌─────────────────────────────────────────────────┐
│  ⚠️  AI 服务暂时无法响应，请稍后重试。           │
│     如果问题持续，请检查网络连接和 API 配置       │
│                                                  │
│  [查看详情] [重试] [返回首页]                     │
└─────────────────────────────────────────────────┘
```

- 关键操作错误用 Toast 通知（自动消失，3 秒）
- 阻塞性错误用内联卡片，提供重试/返回操作
- 可点击「查看详情」展开技术信息（折叠默认隐藏）

### 7.2 LLM 调用失败

- DeepSeek API 可恢复错误：前端静默重试（最多 1 次），重试期间底部显示"AI 响应超时，正在自动重试…"
- 重试仍失败：SSE `error` 事件携带 `userMessage` → 前端显示"AI 服务暂时无法响应，请稍后重试。面试进度已自动保存，可稍后从历史记录中继续"
- 面试状态保留为 `in_progress`，所有已回答问题已持久化

### 7.3 WebSearch 失败

- 搜索无结果或被反爬：Agent 收到空结果，静默降级——继续面试（仅基于简历 + JD 出题），不影响面试流程，不通知用户

### 7.4 会话中断恢复

- 浏览器刷新/关闭后再打开：前端自动调用 `GET /interviews/{id}` 恢复消息历史和问题状态，重新建立 SSE 连接
- SSE 连接断开：前端自动重连（3 秒间隔），重连期间底部显示"连接断开，正在重连…"
- 同一面试重复 `POST /start`：返回用户可读消息"该面试正在进行中，无需重复开始"

### 7.5 简历解析失败

- 非 PDF/DOCX：上传瞬间前端拦截 + Toast"该文件格式暂不支持，请上传 PDF 或 DOCX 格式的简历"
- 文件超 10MB：上传瞬间前端拦截 + Toast"文件大小超过 10MB 限制"
- PDF 无文字且未配 OCR：解析完成后返回 warning 标记，前端显示黄色提示卡片："该 PDF 可能为扫描件，识别效果可能不佳。建议在设置中配置 OCR 识别服务以提升效果"
- 文件损坏无法打开：红色错误卡片"文件似乎已损坏，无法正常打开"

### 7.6 前端错误边界

- React ErrorBoundary 包裹每个页面，崩溃时展示：
  - 图标 + "页面显示异常" + "请尝试刷新页面，或返回首页"
  - [刷新页面] [返回首页] 两个操作按钮
- 后端未启动时，首页/简历管理等独立页面正常渲染；依赖后端的功能（创建面试、报告等）显示"无法连接服务，请确认服务已启动"，并提供检查清单

### 7.7 网络异常

- API 请求失败：自动重试 1 次 → 仍失败 → Toast"网络连接失败，请检查网络后重试"
- 面试中网络断开：SSE 自动重连，重连成功后从断点恢复

### 7.8 日志

结构化日志记录关键事件：面试启动、问题生成、回答提交、评估结果、报告生成、LLM 调用耗时/token、网络搜索耗时。

---

## 8. 部署

### 8.1 一键启动

**Windows (`start.bat`):**
1. 检查 Python 3.12+ / Node.js 18+
2. `pip install -r requirements.txt`
3. `npm install`
4. 启动后端（`python main.py` :8080）
5. 启动前端（`npx vite --port 5173`）
6. 按任意键停止全部服务

**macOS/Linux (`start.sh`):** 同上，`trap EXIT` 清理子进程。

### 8.2 开发模式

- 前端 Vite dev server 在 5173，`vite.config.ts` proxy `/api` → `localhost:8080`
- 后端 `uvicorn` 热重载

### 8.3 生产模式

- 前端 `vite build` 输出到 `dist/`
- 后端 `StaticFiles` mount `dist/`，单端口 8080 对外服务

---

## 9. 前端重构策略

从现有 vanilla HTML/CSS/JS 原型到 React + TypeScript + Vite：

1. **保持视觉和交互 1:1** — 所有 CSS 类、动画、布局不变
2. **Tailwind config 直接映射**现有 design tokens
3. **侧边栏不再复制粘贴** — 抽取为 `<Sidebar>` 组件，所有页面共享
4. **MockStore** 替换为 API 调用（`lib/api.ts`）+ Zustand 前端缓存
5. **SVG 图标** 保留 `icons.js` 的 `<defs>` 注入逻辑，转为 React 组件
6. **面试会话**的状态管理从全局变量 + `innerHTML` 迁移到 Zustand + React 组件

---

## 10. 配置管理

所有配置通过环境变量 + `.env` 文件管理，`config.py` 集中读取。

| 变量 | 必填 | 说明 | 默认值 |
|---|---|---|---|
| `DEEPSEEK_API_KEY` | 是 | DeepSeek API 密钥 | — |
| `DEEPSEEK_BASE_URL` | 否 | API 地址 | `https://api.deepseek.com` |
| `DEEPSEEK_MODEL` | 否 | 模型 ID | `deepseek-v4-pro` |
| `DB_PATH` | 否 | SQLite 文件路径 | `backend/data/mockinterview.db` |
| `OCR_PROVIDER` | 否 | OCR 提供方（`aliyun`/`baidu`/`paddleocr`） | — |
| `OCR_API_KEY` | 否 | OCR API 密钥 | — |
| `OCR_API_SECRET` | 否 | OCR API 密钥对 | — |
| `LOG_LEVEL` | 否 | 日志级别 | `INFO` |

未配置 OCR 时，pdfplumber 提取文本为空则返回 warning，不阻塞流程。

---

## 11. 前端页面迁移对照

| 原型文件 | React 页面 | 迁移要点 |
|---|---|---|
| `front_end/index.html` | `LandingPage.tsx` | 启动卡片网格，链接改为 React Router |
| `front_end/screens/dashboard.html` | `DashboardPage.tsx` | 统计卡片 + 面试表格，MockStore → API |
| `front_end/screens/resumes.html` | `ResumesPage.tsx` | 上传区 + 简历列表，上传对接真实 API |
| `front_end/screens/resume-preview.html` | `ResumePreviewPage.tsx` | URL `?id=` → React Router params |
| `front_end/screens/create-interview.html` | `CreateInterviewPage.tsx` | 表单新增时长/题量配置 |
| `front_end/screens/interview-session.html` | `InterviewPage.tsx` | 最大改动：setInterval 模拟替换为 SSE + Zustand + 真实语音 |
| `front_end/screens/report.html` | `ReportPage.tsx` | 硬编码报告替换为 API 数据，新增历史报告 tab |
| `front_end/screens/library.html` | `LibraryPage.tsx` | 面经数据从 API 获取，搜索/筛选/编辑对接后端 |

---

## 12. 关键 Prompt 要点汇总

- **PREPARE:** 输出动态维度 + 问题大纲，维度不预设，基于岗位/简历/网络信息生成
- **GENERATE_QUESTION:** 基于大纲生成完整自然的问题，引用简历/公司具体上下文
- **EVALUATE:** 决策 passed / follow_up / hint，可建议调整后续问题
- **REPORT:** 使用 PREPARE 阶段产出的同一组维度评分，维度-评分-评语三要素
- **EXTRACT_LIBRARY:** 从对话中提取知识点，按类别归档，标注来源
- **RESUME_STRUCTURIZE:** 只整理不扩展，缺失章节跳过，非标准章节保留
