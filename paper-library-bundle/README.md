# 论文库 · DSH NEXT 插件

`@local/paper-library` 在 DSH 中提供一个论文阅读和调研工作区。每篇论文对应一段专属的 DSH 对话，精读笔记与领域调研产物均保存为本地 Markdown，可从面板浏览。

## 安装与首次使用

1. 将仓库克隆到运行 DSH NEXT 的电脑上。

   ```powershell
   git clone https://github.com/YuChenZhou-zyc/paper-manager.git
   ```

2. 在 DSH 的「插件」页打开「添加插件 → 安装第三方插件」，粘贴克隆后 `paper-library-bundle` 文件夹的**绝对路径**，例如 `D:\projects\paper-manager\paper-library-bundle`。安装后启用「论文库」（`@local/paper-library`）。
3. 按 `F5` 刷新 DSH，从侧栏进入「论文库」。首次使用时，在面板右上角的「… → 设置工作区」填入存放论文的文件夹。原应用已设置过工作区时，插件默认沿用原路径。
4. 把已有 PDF 放入工作区的 `PDFs/`，再点面板右上角的刷新按钮。也可以点「下载论文」，输入 arXiv 链接或编号。

PDF 管理和笔记浏览依赖本地工作区。问答、精读和调研使用 DSH 中已配置的模型。

## 日常使用

| 任务 | 怎么操作 |
| --- | --- |
| 找论文 | 在左栏「论文」里按文件名或文件夹检索。打开论文后，上方可切换「PDF」「分栏」「对话」「笔记」。分栏的宽度可以拖动，窗口较窄时自动使用单栏。 |
| 边读边问 | 点「提问」打开这篇论文的专属对话。首次打开会预填论文上下文，检查草稿后在 DSH 里发送。 |
| 生成笔记 | 点「研读 → AI 精读」使用自定义模板，或选「研读 → 深度研读」按领域、评测、方法、缺口和复现五个问题展开。检查并发送草稿，保存后在论文的「笔记」视图查看。 |
| 找已有笔记 | 在左栏「笔记」里按标题或全文搜索。点中结果即可在右侧阅读，左边保留结果列表。 |
| 整理论文 | 在「论文」里新建文件夹。从论文行或阅读区标题旁的「…」打开重命名、移动、删除和文件定位操作。 |
| 修改模板 | 从面板右上角「… → 模板管理」编辑精读模板、`paper-study` 指令和参考文档。 |

### 研究一个方向

在左栏选择「领域调研 → 新建调研」，填写方向、种子论文或希望比较的指标，例如「VLA 模型在长程操作中如何评估失败恢复」。创建后在 DSH 调研会话中检查并发送草稿。按 `paper-study` 流程，助手先给出候选论文及分级，等你确认名单后再写综述和论文页。

调研产物写入 `studies/<主题>/`。回到论文库，点击刷新，再从「领域调研」打开综述或论文页。可用「在对话中打开」回到原调研会话继续迭代。单篇精读笔记写入 `summaries/`，生成后同样可手动刷新查看。

## 工作区与数据

```text
论文工作区/
├── PDFs/                      PDF 及分类文件夹
├── summaries/                 Markdown 精读笔记
├── studies/<主题>/            调研综述 README.md 与论文页
├── deep-research/             DSH 调研会话使用的工作区
├── chat_history/              原 Python 应用的聊天记录
└── .cache/                    已解析的全文 Markdown 与论文到 DSH 会话的映射
```

- **迁移已有论文库**时，直接在 DSH 选择原工作区即可复用 PDF、笔记和全文缓存。精读模板默认从用户目录的 `~/.paperapp/config.json` 加载。
- **重命名或移动论文**时，匹配的笔记、原应用聊天记录和 DSH 会话映射会随文件更新。**删除论文**会移除 PDF 和它的 DSH 会话映射，保留精读笔记。
- **Git 同步**通过面板右上角「… → 同步」运行。它在论文工作区暂存 `PDFs/`、`summaries/`、`chat_history/` 和 `.gitignore`，配置了远端时还会推送。远端从 `~/.paperapp/config.json` 的 `git_remote` 读取。调研文件、全文缓存和 DSH 会话映射不在该操作的暂存清单中。

## 插件配置

| 配置字段 | 用途 |
| --- | --- |
| `workspace` | 论文工作区的绝对路径。留空时读取 `~/.paperapp/config.json` 的 `workspace`。 |
| `readingPrompt` | 精读模板覆盖值。留空时读取用户配置的 `summarize_prompt`。用户也未设置时使用内置模板。 |

面板的「模板管理」可编辑精读模板及 `paper-study` 文件。编辑后的精读模板保存到 `~/.paperapp/config.json` 的 `summarize_prompt`。插件行设置了 `readingPrompt` 时，该值优先。编辑 `paper-study` 文件后，助手下次加载技能时读取新内容。

## 在 DSH 对话中使用 `paper_library`

可以直接交代任务，例如「找出笔记里提到 LIBERO 的论文，列出各自使用的数据划分和评测协议」。面板与工具共用同一套工作区操作。

| 用途 | 动作 |
| --- | --- |
| 浏览与读原文 | `list`、`read` |
| 精读模板和笔记 | `reading_prompt`、`read_note`、`save_note`、`search_notes` |
| 文件管理 | `download`、`rename`、`move`、`delete`、`create_folder`、`reveal` |
| 调研文档 | `study_list`、`study_read`、`study_write` |
| 工作区和 Git | `set_workspace`、`git_status`、`git_sync` |

- `read` 按行读取 `.cache/` 中的全文 Markdown。缺少缓存时返回 PDF 路径，供 DSH 读取原文件。
- `save_note` 写入 `summaries/`，对同一篇论文执行保存会覆盖整篇旧笔记。`search_notes` 检索 `summaries/` 的正文，面板额外支持按文件名筛选。
- `study_write` 写入 `studies/<主题>/` 下的 Markdown 文档。领域调研使用 `deep-research/` 作为 DSH 会话工作区，综述入口优先使用该主题的 `README.md`。

## 研读规范与模板

[技能说明](assets/SKILL.md)涵盖单篇深度研读和系统性文献调研。深度研读按五个问题组织分析。领域调研先检索和分级，等用户确认候选名单后，再写论文页和主题综述。

- [写作规范](assets/references/writing-style.md)和[论文页模板](assets/references/page-template.md)
- [综述模板](assets/references/hub-template.md)和[检索策略](assets/references/search-playbook.md)

## 源码

| 文件 | 职责 |
| --- | --- |
| [`client.js`](client.js) | 论文库面板、PDF 阅读区和原生对话嵌入 |
| [`index.js`](index.js) | 注册 DSH 工具、宿主路由和 `paper-study` |
| [`library.js`](library.js) | 文件、笔记、arXiv 下载、会话映射及工作区同步 |
| [`cordis.patch.yml`](cordis.patch.yml) | DSH 插件注册和默认工作区配置 |
