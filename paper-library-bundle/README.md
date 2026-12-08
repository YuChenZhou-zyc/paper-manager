# 论文库 (Paper library)

将「论文管理助手」改造为 DSH 插件：一个论文工作区，两种使用方式——

- **论文库面板**：DSH 侧边栏新增「论文库」图标，点击打开中央面板。布局：左侧论文树 + PDF 阅读器，右侧 **DSH 原生对话**。
  - **每篇论文一段专属对话**：独立于当前工作区会话，记录持久保存（映射存于工作区 `.cache/paper-sessions.json`，随论文重命名/移动自动跟随）。
  - **就这篇论文提问**：在论文工作区新建专属会话并预填论文上下文（AI 会用 paper_library 工具先读全文），你在右侧对话框直接提问。
  - **AI 精读**：新建专属会话并预填精读指令（读全文 → 按你的精读模板生成笔记 → save_note 保存）；已有对话时追加精读指令。
  - 右侧可切换「对话 / 笔记」；笔记渲染为 Markdown。
  - 布局：论文列表可折叠（标题行右侧按钮，收起后留窄栏）；PDF 与对话之间的分隔线可拖拽调宽（20%–80%）。
  - 其他：下载 arXiv 论文、重命名/移动/删除（笔记与会话映射跟随）、在资源管理器中显示、知识库搜索、Git 同步、设置工作区。
- **paper_library 工具**：在任意 DSH 对话中直接指挥论文管理（list / read / reading_prompt / read_note / save_note / search_notes / download / 文件整理 / git_sync / study_list / study_read / study_write 等）。
- **paper-study skill**（Agent 自动按需加载）：批判性论文研读与系统性文献调研——五问体系（领域/评测/方法/缺口/复现）、强弱分级、中文叙事笔记规范、三类论文页模板（方法/评测/数据集）、综述 hub 模板、五路并行检索策略。论文操作栏的「深度研读」与顶部的「领域调研」按钮都会预填指令到专属对话。领域调研产出存于 `studies/<主题>/`（hub README + 论文页），面板左侧树出现「领域调研」分区，点击主题即可看到综述文档与调研对话。

## 工作区

沿用原应用的目录结构（默认读取 `~/.paperapp/config.json` 中的 workspace，可在面板或配置中修改）：

```
工作区/
├── PDFs/          论文（支持子文件夹）
├── summaries/     精读笔记（知识库）
├── chat_history/  原应用聊天记录（随重命名移动）
└── .cache/        原应用解析的全文 Markdown 缓存
```

- AI 精读/问答时优先使用 `.cache` 中的全文 Markdown；没有缓存的论文由 AI 用自带能力读取 PDF。
- 笔记是整份 Markdown 文件（含 YAML frontmatter），`save_note` 整体覆盖保存。
- 重命名/移动论文时，对应笔记与聊天记录会一并移动。
- Git 同步提交 PDFs、summaries、chat_history 并推送到已配置的远端。

## 配置

插件行的 `config` 字段：

| 字段 | 说明 |
|------|------|
| `workspace` | 工作区绝对路径；留空时沿用 `~/.paperapp/config.json` |
| `readingPrompt` | 覆盖精读模板；留空时沿用原应用配置中的 `summarize_prompt` |

## English summary

One paper workspace, two callers: a 论文库 sidebar panel and the `paper_library`
agent tool share every operation. The panel embeds the **native DSH
conversation** beside the PDF reader: "Ask about this paper" starts a session
with the paper context prefilled, and the agent reads the paper through the
tool before answering. Papers live in `PDFs/` (nested folders), reading notes
in `summaries/` (the knowledge base). The agent serves cached full-text
Markdown from `.cache/` through the read action and reads PDFs without a cache
itself. Workspace defaults to the old app's choice in
`~/.paperapp/config.json`. Files are only read and written inside the
workspace; arXiv downloads fetch arxiv.org; Git sync pushes to the
workspace's configured remote.
