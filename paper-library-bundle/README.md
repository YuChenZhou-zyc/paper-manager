# 论文库 (Paper library)

将「论文管理助手」改造为 DSH 插件：一个论文工作区，两种使用方式——

- **论文库面板**：DSH 侧边栏新增「论文库」图标，点击打开中央面板。可浏览论文和精读笔记、下载 arXiv 论文、重命名/移动/删除、在资源管理器中显示、预览 PDF、搜索知识库、Git 同步、设置工作区。
- **paper_library 工具**：在任意 DSH 对话中直接指挥论文管理。典型精读流程：`list` → `read`（或 AI 自行读 PDF）→ `reading_prompt` → 生成笔记 → `save_note`。面板上的「让 AI 精读」按钮会复制一条精读指令，粘贴到对话即可。

## 工作区

沿用原应用的目录结构（默认读取 `~/.paperapp/config.json` 中的 workspace，可在面板或配置中修改）：

```
工作区/
├── PDFs/          论文（支持子文件夹）
├── summaries/     精读笔记（知识库）
├── chat_history/  原应用聊天记录（随重命名移动）
└── .cache/        原应用解析的全文 Markdown 缓存
```

- AI 精读时优先使用 `.cache` 中的全文 Markdown；没有缓存的论文由 AI 用自带能力读取 PDF。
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
agent tool share every operation. Papers live in `PDFs/` (nested folders),
reading notes in `summaries/` (the knowledge base). The agent serves cached
full-text Markdown from `.cache/` through the read action and reads PDFs
without a cache itself. Workspace defaults to the old app's choice in
`~/.paperapp/config.json`. Files are only read and written inside the
workspace; arXiv downloads fetch arxiv.org; Git sync pushes to the
workspace's configured remote.
