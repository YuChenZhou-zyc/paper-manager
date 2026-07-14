# 论文管理助手

基于 AI 的学术论文阅读与管理工具。整合 PDF 查看、AI 对话精读、摘要存档、知识库检索于一体。

![界面截图](screenshot.png)

## 功能

- **PDF 管理**：支持文件夹分类，右键重命名/移动/删除，arXiv 链接一键下载
- **AI 精读**：一键生成结构化精读笔记（含 YAML frontmatter、方法、实验、复现要点）
- **多轮对话**：引用 PDF 选中内容提问，流式逐字输出，支持 Markdown + LaTeX 渲染
- **知识库**：将对话记录保存为 Markdown，支持全文检索和基于知识库的 AI 问答
- **双模式问答**：右侧面板可切换「论文模式」和「知识库模式」
- **兼容任意 OpenAI 接口**：可对接 OpenAI、DeepSeek、本地 Ollama 等

## 快速开始

**环境要求**：Python 3.10+

```bash 
conda create -n paperapp python=3.11 -y
conda activate paperapp
pip install -r requirements.txt
python main.py
```

首次启动会弹出工作区选择对话框，选择一个本地文件夹后自动创建子目录：

```
工作区/
├── PDFs/       ← 将论文放在这里（支持子文件夹）
├── summaries/  ← 保存的精读笔记
└── .cache/     ← PDF 解析缓存
```

## 配置

点击右上角 ⚙ 图标进行设置：

| 项目 | 说明 |
|------|------|
| API Base URL | 接口地址，默认 `https://api.openai.com/v1` |
| API Key | 你的 API 密钥 |
| 模型名 | 如 `gpt-4o`、`deepseek-chat` |
| 精读 Prompt | 可自定义，支持恢复默认 |

配置保存在 `~/.paperapp/config.json`，不在项目目录内，上传代码库不会泄露。

## 项目结构

```
├── main.py          # 入口（Flask + PyWebView）
├── server.py        # 后端 API 路由
├── config.py        # 配置读写
├── pdf_utils.py     # PDF 解析与缓存
├── requirements.txt
└── frontend/
    ├── index.html
    ├── style.css
    ├── app.js       # 全局状态、论文列表、面板布局
    ├── chat.js      # 对话面板（论文/知识库双模式）
    ├── pdf_viewer.js
    └── kb.js        # 知识库浏览与检索
```

## 依赖

- [Flask](https://flask.palletsprojects.com/) — 本地 HTTP 服务
- [PyWebView](https://pywebview.flowrl.com/) — 桌面窗口
- [openai](https://github.com/openai/openai-python) — AI 接口
- [opendataloader-pdf](https://pypi.org/project/opendataloader-pdf/) — PDF 转 Markdown
- [marked.js](https://marked.js.org/) + [KaTeX](https://katex.org/) — Markdown 与公式渲染
