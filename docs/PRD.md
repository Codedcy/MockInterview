# MockInterview — 产品需求文档 (PRD)

> **版本:** v1.0
> **日期:** 2026-06-25
> **状态:** Draft

---

## 目录

1. [产品概述](#1-产品概述)
2. [目标用户](#2-目标用户)
3. [核心用户旅程](#3-核心用户旅程)
4. [功能需求](#4-功能需求)
5. [系统架构](#5-系统架构)
6. [数据模型](#6-数据模型)
7. [API 设计](#7-api-设计)
8. [AI Agent 设计](#8-ai-agent-设计)
9. [前端架构](#9-前端架构)
10. [非功能性需求](#10-非功能性需求)
11. [里程碑规划](#11-里程碑规划)

---

## 1. 产品概述

### 1.1 产品定位

MockInterview 是一款 **AI 驱动的模拟面试平台**。用户上传简历、配置目标公司与岗位后，AI Agent 基于简历内容、目标岗位要求和网络检索信息，动态生成个性化面试问题列表，进行实时对话式面试。面试过程中支持流式输出、追问与问题调整，支持用户语音输入。面试完成后自动生成多维度评估报告，并按类别自动整理个人面经库。

### 1.2 核心价值

- **个性化** — 每场面试基于用户简历 + 目标岗位 + 实时网络信息定制，而非通用题库
- **真实性** — 模拟真实面试的追问、节奏和互动模式
- **可复盘** — 自动生成报告 + 面经库，将面试经验结构化沉淀
- **全流程闭环** — 简历 → 面试 → 评估 → 复盘，一站式完成

### 1.3 竞品差异化

| 维度 | 传统模拟面试工具 | MockInterview |
|---|---|---|
| 问题来源 | 固定题库 | Agent 动态生成 + 网络检索 |
| 个性化 | 按岗位匹配通用题 | 基于简历 + JD + 面经 |
| 面试节奏 | 预编排 | 实时调整、追问、跳题 |
| 面试后 | 仅得分 | 报告 + 自动面经整理 |
| 交互 | 文本 | 文本 + 语音输入 |

---

## 2. 目标用户

### 2.1 主要用户画像

**求职者（核心用户）**
- 有 1-8 年工作经验的技术人员
- 正在准备跳槽面试
- 需要针对特定公司/岗位的模拟练习
- 希望系统性地发现不足并提升

### 2.2 次要用户

- 应届毕业生（校招面试准备）
- 转行求职者（需要针对性补强）
- HR/猎头（了解候选人面试表现维度）

---

## 3. 核心用户旅程

### 3.1 主线流程

```
┌─────────────┐    ┌─────────────┐    ┌────────────────┐
│  上传简历    │ → │  创建面试    │ → │  AI 面试进行中   │
│  (简历管理)  │    │  (配置目标)  │    │  (对话+语音)    │
└─────────────┘    └─────────────┘    └────────────────┘
                                              │
                    ┌─────────────────────────┘
                    ▼
┌─────────────┐    ┌─────────────┐
│  面经库     │ ←  │  面试报告    │
│ (自动整理)  │    │ (多维度评估) │
└─────────────┘    └─────────────┘
```

### 3.2 详细步骤

| 步骤 | 用户动作 | 系统行为 |
|---|---|---|
| 1. 上传简历 | 拖拽/点击上传 PDF/DOCX | 解析简历文本，存入简历库 |
| 2. 创建面试 | 选择简历，输入公司/等级/岗位/JD | 保存配置，准备 Agent 上下文 |
| 3. 开始面试 | 点击"开始模拟面试" | Agent 生成首轮问题（流式输出） |
| 4. 回答问题 | 文字输入或语音输入后手动发送 | Agent 流式接收/评估，决定追问或下一题 |
| 5. 面试结束 | 回答完所有问题或主动结束 | Agent 生成完整评估报告 |
| 6. 查看报告 | 进入报告页 | 展示总分、各维度得分、优缺点、建议 |
| 7. 浏览面经 | 进入面经库 | 查看系统自动整理的知识点和提升建议 |

---

## 4. 功能需求

### 4.1 简历管理

| ID | 功能 | 优先级 | 描述 |
|---|---|---|---|
| F-RES-01 | 简历上传 | P0 | 支持 PDF、DOCX 格式，拖拽或点击上传，最大 10MB |
| F-RES-02 | 简历解析 | P0 | 后端解析简历文件，提取文本内容、技能、工作经历等结构化信息 |
| F-RES-03 | 简历列表 | P0 | 展示所有已上传简历，包含名称、更新时间、文件大小 |
| F-RES-04 | 简历预览 | P1 | 点击预览以格式化页面展示简历内容 |
| F-RES-05 | 简历删除 | P1 | 支持删除不再需要的简历 |
| F-RES-06 | 简历编辑 | P2 | 支持手动修改解析后的简历内容 |

### 4.2 创建面试

| ID | 功能 | 优先级 | 描述 |
|---|---|---|---|
| F-IVC-01 | 选择简历 | P0 | 从已上传简历库中选择一份作为面试基础 |
| F-IVC-02 | 目标公司 | P0 | 输入目标公司名称（如"字节跳动"） |
| F-IVC-03 | 目标等级 | P0 | 输入目标等级（如"P7"、"T9"、"高级"） |
| F-IVC-04 | 目标岗位 | P0 | 输入目标岗位（如"前端工程师"） |
| F-IVC-05 | 岗位描述 | P1 | 可选粘贴 JD 文本，帮助 Agent 精准匹配面试方向 |
| F-IVC-06 | 面试时长/题量 | P2 | 可选配置面试题目数量（默认 6-8 题） |
| F-IVC-07 | 表单校验 | P0 | 简历、公司、岗位为必填项，未填时禁用开始按钮 |

### 4.3 面试进行中（核心功能）

| ID | 功能 | 优先级 | 描述 |
|---|---|---|---|
| F-IVS-01 | 动态问题生成 | P0 | Agent 基于简历、配置信息和网络检索结果，动态生成个性化问题列表 |
| F-IVS-02 | 流式输出 | P0 | 面试官消息通过 SSE 流式输出，用户可见逐字生成过程 |
| F-IVS-03 | 实时追问 | P0 | Agent 根据用户回答质量决定是否追问、跳题或补充新问题 |
| F-IVS-04 | 问题面板 | P0 | 侧边栏展示问题列表，标注当前题、已完成、待回答状态 |
| F-IVS-05 | 语音输入 | P1 | 用户点击麦克风按钮，浏览器采集语音并转文字，填入输入框（用户手动发送） |
| F-IVS-06 | 文本输入 | P0 | 文字输入框，Enter 发送，Shift+Enter 换行 |
| F-IVS-07 | 答案评估 | P0 | Agent 对每个回答进行实时评估（非展示），用于决定后续问题策略 |
| F-IVS-08 | 面试进度 | P0 | 实时显示当前题号/总题数 |
| F-IVS-09 | 面试中断/恢复 | P1 | 支持中途离开，后续可从面试列表继续 |
| F-IVS-10 | 面试结束 | P0 | 所有问题回答完毕后，Agent 生成评估报告，跳转报告页 |

### 4.4 面试报告

| ID | 功能 | 优先级 | 描述 |
|---|---|---|---|
| F-RPT-01 | 综合评分 | P0 | 总分（百分制）+ 环形图可视化 |
| F-RPT-02 | 多维度得分 | P0 | 技术深度、系统设计、项目经验、沟通表达、学习能力、文化匹配等维度得分 |
| F-RPT-03 | 优势亮点 | P0 | Agent 总结的 3-5 条优势 |
| F-RPT-04 | 待提升项 | P0 | Agent 总结的 3-5 条不足 |
| F-RPT-05 | 提升建议 | P0 | 具体可操作的改进建议（含学习资源方向） |
| F-RPT-06 | 面试复盘 | P1 | 按题目回顾问答内容，标注每题的评估 |
| F-RPT-07 | 历史报告 | P0 | 查看所有已完成面试的报告列表，点击可查看详情 |

### 4.5 面经库

| ID | 功能 | 优先级 | 描述 |
|---|---|---|---|
| F-LIB-01 | 自动整理 | P1 | 系统根据面试过程自动提取知识点，按类别（前端基础、框架与工程化、算法、系统设计、行为面试、提升建议）归档 |
| F-LIB-02 | 分类浏览 | P0 | 按类别折叠/展开浏览面经条目 |
| F-LIB-03 | 搜索过滤 | P0 | 按关键词搜索（标题、标签、内容、来源），按类别筛选 |
| F-LIB-04 | 展开详情 | P0 | 点击展开查看完整内容 |
| F-LIB-05 | 手动编辑 | P1 | 支持用户修改面经内容 |
| F-LIB-06 | 来源追溯 | P1 | 每条面经标注来源（如"字节跳动面试"、"系统自动整理"） |

### 4.6 首页概览

| ID | 功能 | 优先级 | 描述 |
|---|---|---|---|
| F-DSH-01 | 统计卡片 | P0 | 总面试次数、已完成数、平均得分、简历数量 |
| F-DSH-02 | 最近面试列表 | P0 | 最近 5 条面试记录表格（公司、岗位、等级、日期、状态、得分） |
| F-DSH-03 | 快捷入口 | P0 | 新建面试按钮 |

### 4.7 用户系统（远期）

| ID | 功能 | 优先级 | 描述 |
|---|---|---|---|
| F-USR-01 | 用户注册/登录 | P2 | 邮箱或手机号注册 |
| F-USR-02 | 数据同步 | P2 | 跨设备同步面试数据 |

---

## 5. 系统架构

### 5.1 架构总览

```
┌─────────────────────────────────────────────────────────┐
│                        Frontend                         │
│              React 18 + TypeScript + Vite               │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │
│  │ Dashboard│ │ Resumes  │ │Interview │ │  Report  │  │
│  │          │ │          │ │ Session  │ │          │  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘  │
│                         │                               │
│                    HTTP + SSE                           │
└─────────────────────────┼───────────────────────────────┘
                          │
┌─────────────────────────┼───────────────────────────────┐
│                        Backend                          │
│                 Python 3.12 + FastAPI                    │
│  ┌──────────┐ ┌──────────┐ ┌──────────────────────┐    │
│  │  Resume  │ │Interview │ │    Agent Service     │    │
│  │ Service  │ │ Service  │ │  (Orchestration)     │    │
│  └──────────┘ └──────────┘ └──────────────────────┘    │
│                                    │                    │
│  ┌──────────┐ ┌──────────┐ ┌──────┴───────┐           │
│  │ Library  │ │  Report  │ │   LLM Client  │           │
│  │ Service  │ │ Service  │ │  (Claude API) │           │
│  └──────────┘ └──────────┘ └──────────────┘           │
│                                                         │
│                         │                               │
│              PostgreSQL + SQLAlchemy                    │
└─────────────────────────────────────────────────────────┘
```

### 5.2 技术选型

| 层 | 技术 | 选型理由 |
|---|---|---|
| 前端框架 | React 18 + TypeScript | 用户技术栈偏好，面试会话页有复杂实时交互状态 |
| 前端构建 | Vite | 快速 HMR，TypeScript 原生支持 |
| 前端状态 | React Context + useReducer | 面试会话状态复杂，需要可预测的状态管理 |
| UI 样式 | Tailwind CSS | 快速开发，与现有 Apple 设计令牌可映射 |
| 后端框架 | FastAPI (Python 3.12) | 用户技术栈偏好，原生异步支持（SSE 流式） |
| ORM | SQLAlchemy 2.0 (async) | 用户技术栈偏好 |
| 数据库 | PostgreSQL | 结构化面试数据，JSON 字段存复杂结构 |
| LLM | Claude API (Sonnet/Opus) | 需要强推理能力（问题生成、答案评估、报告生成） |
| 语音识别 | Web Speech API (浏览器端) | 零成本，无需后端 ASR 服务 |
| 文档解析 | python-docx + PyPDF2/pdfplumber | 简历 PDF/DOCX 文本提取 |
| 部署 | 待定 | |

### 5.3 关于前端重构

当前前端为 **vanilla HTML/CSS/JS 原型**，不含框架。正式开发时建议用 **React + TypeScript + Vite** 重写，原因：

1. 面试会话页面有复杂状态（消息列表、流式更新、问题面板、语音状态、编辑状态），vanilla JS 下状态管理会迅速失控
2. 面经库页面有大量交互（搜索、筛选、展开/折叠、行内编辑），React 组件化更适合
3. 当前侧边栏在每个 HTML 文件中**复制粘贴**，React 可抽取为共享组件
4. TypeScript 为面试数据、报告、面经等复杂数据结构提供类型安全

CSS 设计令牌（`styles.css` `:root` 部分）和 SVG 图标库（`icons.js`）可直接迁移复用。

---

## 6. 数据模型

### 6.1 实体关系图

```
┌──────────┐       ┌──────────────┐       ┌──────────────┐
│  Resume  │       │  Interview   │       │   Message    │
├──────────┤       ├──────────────┤       ├──────────────┤
│ id       │──<    │ id           │──<    │ id           │
│ filename │       │ resume_id    │       │ interview_id │
│ content  │       │ company      │       │ role         │
│ parsed   │       │ level        │       │ content      │
│ size     │       │ position     │       │ created_at   │
│ created  │       │ jd           │       │ is_streaming │
│ updated  │       │ status       │       └──────────────┘
└──────────┘       │ total_score  │
                   │ created_at   │       ┌──────────────┐
                   │ completed_at│       │   Report     │
                   └──────────────┘       ├──────────────┤
                          │               │ id           │
                          │               │ interview_id │
                          │──<            │ total_score  │
                          │               │ dimensions   │ (JSON)
                          │               │ strengths    │ (JSON)
                          │               │ weaknesses   │ (JSON)
                          │               │ suggestions  │ (JSON)
                          │               │ summary      │
                          │               │ created_at   │
                          │               └──────────────┘
                          │
┌──────────────┐         │
│Library Item  │         │
├──────────────┤         │
│ id           │         │
│ interview_id │ (可选)   │
│ category     │         │
│ tag          │         │
│ title        │         │
│ content      │         │
│ source       │         │
│ created_at   │         │
│ updated_at   │         │
└──────────────┘         │
                          │
┌──────────────┐         │
│  Question    │         │
├──────────────┤         │
│ id           │         │
│ interview_id │──>      │
│ order        │         │
│ text         │         │
│ status       │         │
│ evaluation   │ (JSON)  │
│ created_at   │         │
└──────────────┘         │
```

### 6.2 核心实体字段说明

#### Resume（简历）
```python
class Resume(Base):
    id: int                    # 主键
    filename: str              # 原始文件名
    content_text: str          # 解析后的纯文本内容
    content_structured: dict   # 结构化信息（姓名、技能、工作经历等，JSON）
    file_size: int             # 文件大小（字节）
    file_type: str             # pdf / docx
    created_at: datetime
    updated_at: datetime
```

#### Interview（面试）
```python
class Interview(Base):
    id: int                    # 主键
    resume_id: int             # 关联简历 FK
    company: str               # 目标公司
    level: str                 # 目标等级
    position: str              # 目标岗位
    jd: str | None             # 岗位描述（可选）
    status: str                # in_progress / completed
    total_score: int | None    # 综合评分（完成时填入）
    created_at: datetime
    completed_at: datetime | None
```

#### Question（面试问题）
```python
class Question(Base):
    id: int                    # 主键
    interview_id: int          # 关联面试 FK
    order: int                 # 题号
    text: str                  # 问题文本
    status: str                # pending / current / done
    evaluation: dict | None    # Agent 对回答的评估（JSON）
    created_at: datetime
```

#### Message（对话消息）
```python
class Message(Base):
    id: int                    # 主键
    interview_id: int          # 关联面试 FK
    question_id: int | None    # 关联问题 FK（可选）
    role: str                  # agent / user
    content: str               # 消息内容
    created_at: datetime
```

#### Report（面试报告）
```python
class Report(Base):
    id: int                    # 主键
    interview_id: int          # 关联面试 FK（一对一）
    total_score: int           # 综合评分
    dimensions: list[dict]     # [{"name": "技术深度", "score": 88}, ...]
    strengths: list[str]       # 优势列表
    weaknesses: list[str]      # 不足列表
    suggestions: list[str]     # 提升建议
    summary: str               # 总结语
    created_at: datetime
```

#### LibraryItem（面经条目）
```python
class LibraryItem(Base):
    id: int                    # 主键
    interview_id: int | None   # 来源面试 FK（可选）
    category: str              # 分类（前端基础 / 框架与工程化 / 算法 / 系统设计 / 行为面试 / 提升建议）
    tag: str                   # 标签（如 "JS 核心", "React", "算法"）
    title: str                 # 标题
    content: str               # 内容
    source: str                # 来源（如 "字节跳动面试"、"系统自动整理"）
    created_at: datetime
    updated_at: datetime
```

---

## 7. API 设计

### 7.1 基础约定

- Base URL: `/api/v1`
- 请求/响应格式: JSON
- 流式接口: SSE（`text/event-stream`）
- 认证: 远期加入 JWT，MVP 阶段暂不做用户系统

### 7.2 接口列表

#### 简历管理

| Method | Path | Description |
|---|---|---|
| `POST` | `/resumes` | 上传简历（multipart/form-data） |
| `GET` | `/resumes` | 获取简历列表 |
| `GET` | `/resumes/{id}` | 获取简历详情（含结构化信息） |
| `DELETE` | `/resumes/{id}` | 删除简历 |

#### 面试管理

| Method | Path | Description |
|---|---|---|
| `POST` | `/interviews` | 创建面试 |
| `GET` | `/interviews` | 获取面试列表 |
| `GET` | `/interviews/{id}` | 获取面试详情 |
| `PATCH` | `/interviews/{id}` | 更新面试状态 |
| `DELETE` | `/interviews/{id}` | 删除面试 |

#### 面试会话（核心）

| Method | Path | Description |
|---|---|---|
| `POST` | `/interviews/{id}/start` | 开始面试，返回首个 SSE 流 |
| `POST` | `/interviews/{id}/answer` | 提交回答，返回 SSE 流（评估 + 下一题） |
| `GET` | `/interviews/{id}/stream` | 建立 SSE 连接（续接进行中的面试） |
| `POST` | `/interviews/{id}/end` | 主动结束面试 |

**SSE 事件类型：**

```
event: question
data: {"question_id": 1, "order": 1, "text": "...", "status": "current"}

event: token
data: {"text": "你好"}

event: evaluation
data: {"question_id": 1, "passed": true, "feedback": "..."}

event: complete
data: {"interview_id": 1, "report_id": 1}

event: error
data: {"code": "xxx", "message": "..."}
```

#### 面试报告

| Method | Path | Description |
|---|---|---|
| `GET` | `/reports/{id}` | 获取报告详情 |
| `GET` | `/interviews/{id}/report` | 获取某面试的报告 |

#### 面经库

| Method | Path | Description |
|---|---|---|
| `GET` | `/library` | 获取面经列表（支持 `?category=&search=`） |
| `PATCH` | `/library/{id}` | 更新面经内容 |
| `POST` | `/interviews/{id}/sync-library` | 手动触发从面试记录同步面经 |

---

## 8. AI Agent 设计

### 8.1 Agent 职责

Agent 是系统的核心引擎，负责以下环节：

```
┌──────────────────────────────────────────────────┐
│                 Interview Agent                   │
│                                                   │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐          │
│  │ Planner │  │Executor │  │Evaluator│          │
│  │ 规划问题 │  │ 执行面试 │  │ 评估答案 │          │
│  └────┬────┘  └────┬────┘  └────┬────┘          │
│       │            │            │                │
│  ┌────┴────────────┴────────────┴────┐          │
│  │           Context                 │          │
│  │  · 简历内容     · 目标公司/岗位  │          │
│  │  · JD 描述      · 网络检索结果   │          │
│  │  · 历史对话     · 已回答问题评估  │          │
│  └──────────────────────────────────┘          │
│                                                   │
│  ┌─────────┐  ┌────────────────────┐            │
│  │Reporter │  │ Knowledge Extractor│            │
│  │ 生成报告 │  │ 面经知识提取       │            │
│  └─────────┘  └────────────────────┘            │
└──────────────────────────────────────────────────┘
```

### 8.2 Agent 工作流

#### Phase 1: 准备阶段（面试开始前）

```
输入:
  - 简历结构化内容
  - 目标公司、等级、岗位
  - JD（可选）

Agent 动作:
  1. 分析简历：提取关键技术栈、项目经验、薄弱点
  2. 网络检索：搜索目标公司的面经、技术栈、面试风格
  3. 生成面试计划：确定题目数量、各维度权重、问题大纲

输出:
  - 面试元信息（维度分布、预计题量）
  - 首个问题（流式输出给前端）
```

#### Phase 2: 执行阶段（每道题）

```
循环 (对每一道题):
  1. 流式输出问题文本
  2. 等待用户回答
  3. 评估回答：
     - 正确性 / 深度
     - 是否触及关键点
     - 是否需要追问
  4. 决策：
     ├─ 追问 → 生成追问内容，回到步骤 1
     ├─ 通过 → 生成下一题
     └─ 所有题完成 → 进入 Phase 3
  5. 可选：根据对话发展，调整后续问题或追加新问题
```

#### Phase 3: 报告生成（面试结束后）

```
输入:
  - 完整对话记录
  - 每道题的评估结果
  - 简历内容

Agent 动作:
  1. 综合评估：计算总分和各维度得分
  2. 总结优势：3-5 条具体亮点
  3. 指出不足：3-5 条待提升项
  4. 给出建议：具体可操作的提升方向
  5. 生成总结语

输出:
  - 完整 Report 对象
```

#### Phase 4: 面经提取（异步）

```
输入:
  - 面试对话记录
  - 报告内容

Agent 动作:
  1. 从对话中提取知识点（如：某个技术概念、最佳实践）
  2. 从报告中提取提升建议
  3. 按类别归类（前端基础 / 框架与工程化 / 算法 / 系统设计 / 行为面试 / 提升建议）
  4. 为每个知识点生成标题和标签
  5. 标注来源（公司名 + "面试"）

输出:
  - LibraryItem 列表，写入面经库
```

### 8.3 Agent Prompt 设计要点

- **角色设定:** 资深技术面试官，风格专业但不失亲和
- **知识检索:** 允许 Agent 在生成问题和评估时进行网络搜索
- **问题策略:** 
  - 前 2 题偏基础摸底，中间 3-4 题深入技术细节和系统设计，最后 1-2 题考察综合能力和文化匹配
  - 根据简历中的疑似薄弱点定向出题
  - 参考目标公司的真实面经风格
- **追问触发条件:**
  - 回答过于笼统，缺乏具体细节
  - 关键概念使用不准确
  - 有明显可以深入的技术点
- **评估标准:** 正确性 > 深度 > 表达 > 扩展性

### 8.4 网络检索策略

在面试准备阶段，Agent 应进行以下检索：

1. **公司面经:** `{company} {position} 面试经验 site:nowcoder.com OR site:zhihu.com`
2. **技术栈趋势:** `{company} 前端技术栈 2025 2026`
3. **岗位要求:** 基于 JD 提取关键技术词，搜索相关知识点
4. **高频面试题:** `{position} 高频面试题 {company}`

检索结果用于：
- 调整问题方向和深度
- 使面试更贴近真实场景
- 避免千篇一律的通用问题

---

## 9. 前端架构

### 9.1 技术栈迁移

| 项目 | 当前（原型） | 目标 |
|---|---|---|
| 框架 | Vanilla JS | React 18 |
| 类型 | 无 | TypeScript |
| 构建 | 无 | Vite |
| 样式 | 手写 CSS | Tailwind CSS + 保留设计令牌 |
| 状态管理 | localStorage + 全局变量 | React Context + useReducer |
| 路由 | 多页 HTML | React Router (SPA) |
| 流式 | setInterval 模拟 | EventSource (SSE) |
| 语音 | setTimeout 模拟 | Web Speech API |

### 9.2 组件树

```
App
├── AppShell
│   ├── Sidebar
│   │   ├── BrandLogo
│   │   ├── NavSection (主导航)
│   │   │   ├── NavItem (首页概览)
│   │   │   ├── NavItem (简历管理)
│   │   │   └── NavItem (创建面试)
│   │   └── NavSection (面试与复盘)
│   │       ├── NavItem (面试进行中)
│   │       ├── NavItem (面试报告)
│   │       └── NavItem (面经库)
│   └── MainContent
│       └── Routes
│           ├── DashboardPage
│           │   ├── StatsGrid / StatCard
│           │   └── InterviewTable
│           ├── ResumesPage
│           │   ├── UploadZone
│           │   └── ResumeList / ResumeItem
│           ├── CreateInterviewPage
│           │   └── InterviewForm
│           ├── InterviewSessionPage ⭐ (最复杂)
│           │   ├── ChatPanel
│           │   │   ├── ChatHeader
│           │   │   ├── MessageList / MessageBubble
│           │   │   └── ChatInputArea
│           │   │       ├── VoiceButton
│           │   │       ├── TextInput
│           │   │       └── SendButton
│           │   └── QuestionPanel
│           │       ├── QuestionList / QuestionItem
│           │       └── ProgressLabel
│           ├── ReportPage
│           │   ├── ScoreRing
│           │   ├── DimensionBars
│           │   ├── ProConList
│           │   └── SuggestionList
│           ├── LibraryPage
│           │   ├── SearchBar
│           │   ├── FilterChips
│           │   └── AccordionList / LibItem
│           └── ResumePreviewPage
│               └── FormattedResume
```

### 9.3 状态管理设计

```typescript
// 面试会话状态（核心）
interface InterviewSessionState {
  interview: Interview | null;
  questions: Question[];
  messages: Message[];
  isStreaming: boolean;
  isRecording: boolean;
  currentQuestionIndex: number;
  answeredCount: number;
}

type InterviewAction =
  | { type: 'START'; interview: Interview; firstQuestion: Question }
  | { type: 'APPEND_TOKEN'; text: string }
  | { type: 'QUESTION_COMPLETE'; questionId: number }
  | { type: 'ADD_MESSAGE'; message: Message }
  | { type: 'ADD_QUESTION'; question: Question }
  | { type: 'COMPLETE'; reportId: number }
  | { type: 'SET_STREAMING'; isStreaming: boolean }
  | { type: 'SET_RECORDING'; isRecording: boolean };
```

### 9.4 SSE 客户端设计

```typescript
// 封装 EventSource，处理面试流式通信
class InterviewStream {
  private eventSource: EventSource;

  connect(interviewId: number): void {
    this.eventSource = new EventSource(`/api/v1/interviews/${interviewId}/stream`);
    
    this.eventSource.addEventListener('token', (e) => {
      dispatch({ type: 'APPEND_TOKEN', text: JSON.parse(e.data).text });
    });
    
    this.eventSource.addEventListener('question', (e) => {
      dispatch({ type: 'QUESTION_COMPLETE', ...JSON.parse(e.data) });
    });
    
    this.eventSource.addEventListener('complete', (e) => {
      dispatch({ type: 'COMPLETE', ...JSON.parse(e.data) });
    });
  }
}
```

---

## 10. 非功能性需求

### 10.1 性能

| 指标 | 目标 |
|---|---|
| 首屏加载 (LCP) | < 2s |
| SSE 首字节延迟 | < 500ms |
| 流式输出延迟 | < 100ms per token |
| 面试报告生成 | < 30s |
| 简历解析 | < 5s |

### 10.2 安全

- 上传文件大小限制 10MB
- 上传文件类型白名单（PDF、DOCX）
- API 请求速率限制（防止滥用）
- 用户上传文件隔离存储

### 10.3 可用性

- 面试会话支持断线重连（SSE reconnect）
- 面试中断后可从历史列表继续
- 关键操作有确认提示（删除简历、结束面试）

### 10.4 可观测性

- Agent 每次 LLM 调用的 token 用量和延迟记录
- 面试会话异常中断日志
- 用户行为埋点（页面访问、功能使用频率）

---

## 11. 里程碑规划

### Milestone 1: MVP 后端骨架（2-3 周）

**目标:** 后端可以跑起来，前端保持现有原型但对接真实 API

- [ ] FastAPI 项目初始化，数据库模型定义（SQLAlchemy）
- [ ] 简历上传 + 解析接口
- [ ] 面试 CRUD 接口
- [ ] 报告接口
- [ ] 面经库接口
- [ ] 前端 `MockStore` 替换为 API 调用（最小改动）

### Milestone 2: Agent 核心 + 流式面试（3-4 周）

**目标:** 真实 AI 驱动的面试对话体验

- [ ] Claude API 集成（LLM Client）
- [ ] Agent 面试编排逻辑（Phase 1-3）
- [ ] SSE 流式输出实现
- [ ] 前端面试会话页 SSE 接入
- [ ] 网络检索集成

### Milestone 3: 语音 + 面经自动整理 + 前端重构启动（2-3 周）

**目标:** 完善交互体验，启动前端重构

- [ ] Web Speech API 语音输入
- [ ] Agent 面经自动提取（Phase 4）
- [ ] React 项目初始化（Vite + Tailwind）
- [ ] 首页、简历管理、创建面试页迁移

### Milestone 4: 前端重构完成 + 报告增强（2-3 周）

**目标:** React 前端完整替代原型

- [ ] 面试会话页迁移（含 SSE 流式 + 语音）
- [ ] 报告页、面经库页迁移
- [ ] 报告增加逐题复盘视图
- [ ] 端到端测试

### Milestone 5: 打磨与上线（1-2 周）

**目标:** 生产就绪

- [ ] 性能优化
- [ ] 错误处理完善
- [ ] 部署与运维配置
- [ ] 用户文档

---

> **附录:** 现有前端原型代码位于 `front_end/` 目录，包含完整的 UI 设计令牌、SVG 图标库和交互原型，可作为 React 重构时的参考基准。
