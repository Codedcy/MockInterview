# MockInterview

AI 驱动的模拟面试平台。上传简历，配置目标公司与岗位，AI Agent 基于你的背景和网络实时信息生成个性化面试，流式对话，支持语音输入，面试后自动生成多维度评估报告和专属面经库。

## 快速开始

### 前提

- Python 3.12+
- Node.js 18+
- DeepSeek API Key（[获取](https://platform.deepseek.com/api_keys)）

### 1. 配置 API Key

```bash
# Windows
setx DEEPSEEK_API_KEY sk-your-key-here

# macOS / Linux
export DEEPSEEK_API_KEY=sk-your-key-here
```

也可以写入 `backend/.env` 文件（参考 `backend/.env.example`）。

### 2. 一键启动

```bash
# macOS / Linux
./start.sh

# Windows
start.bat
```

启动后：
- 前端：http://localhost:5173
- 后端 API：http://localhost:8080
- 健康检查：http://localhost:8080/api/health

### 3. 手动启动（分步）

```bash
# 后端
cd backend
pip install -r requirements.txt
python main.py

# 前端（新终端）
cd frontend
npm install
npm run dev
```

## 功能

| 模块 | 说明 |
|---|---|
| **简历管理** | 上传 PDF/DOCX，自动解析并整理为结构化 Markdown |
| **创建面试** | 选择简历，配置目标公司、等级、岗位、JD、题量范围 |
| **AI 面试** | Agent 动态生成问题，流式输出，实时追问/提示，支持语音输入 |
| **面试报告** | 多维度评分、优势亮点、待提升项、具体建议 |
| **面经库** | 面试后自动提取知识点并分类归档，支持搜索和手动编辑 |

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | React 18 + TypeScript + Vite + Tailwind CSS v4 + Zustand |
| 后端 | Python 3.12 + FastAPI + SQLAlchemy 2.0 + SQLite |
| AI | DeepSeek V4 Pro（OpenAI 兼容 API） |
| 搜索 | 自建 MCP Server — Bing HTML 抓取 + 正文提取（零 API 依赖） |
| 语音 | Web Speech API（浏览器端，连续长时识别） |

## 项目结构

```
interview/
├── start.bat / start.sh        # 一键启动脚本
├── backend/
│   ├── main.py                 # FastAPI 入口
│   ├── config.py               # 环境变量配置
│   ├── database.py             # SQLite + aiosqlite
│   ├── errors.py               # 全局异常处理
│   ├── models/                 # SQLAlchemy ORM（6 张表）
│   ├── schemas/                # Pydantic 请求/响应模型
│   ├── routers/                # API 路由（14 REST + 3 SSE）
│   ├── services/               # 业务逻辑 + 简历解析
│   ├── agent/                  # Agent Engine + LLM Client + MCP
│   ├── mcp_servers/web_search/ # WebSearch MCP Server
│   └── tests/                  # pytest（20 tests）
├── frontend/
│   └── src/
│       ├── pages/              # 8 个页面组件
│       ├── components/         # layout / icons / ui
│       ├── store/              # Zustand 状态管理
│       ├── lib/                # API 客户端 / 语音 / 错误处理
│       └── styles/             # Tailwind v4 design tokens
├── front_end/                  # 原始 HTML/CSS/JS 原型（参考）
└── docs/                       # PRD / 设计文档 / 实现计划
```

## 运行测试

```bash
cd backend
python -m pytest tests/ -v
```

## 配置项

| 环境变量 | 必填 | 说明 | 默认值 |
|---|---|---|---|
| `DEEPSEEK_API_KEY` | 是 | DeepSeek API 密钥 | — |
| `DEEPSEEK_BASE_URL` | 否 | API 地址 | `https://api.deepseek.com` |
| `DEEPSEEK_MODEL` | 否 | 模型 ID | `deepseek-v4-pro` |
| `OCR_PROVIDER` | 否 | OCR 服务（`aliyun`/`baidu`/`paddleocr`） | — |

## License

MIT
