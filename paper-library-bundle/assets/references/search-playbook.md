# 检索策略

以五个并行子代理执行检索。每个代理返回紧凑的排序候选清单（无需表格），字段：名称、机构、首发日期、链接、一句话描述、带协议的头部结果、相关性（高/中/低）、必要时标"未核实"。

在 DSH 中，用 `web_fetch` 直接调用下列 JSON API，用 `web_search` 做关键词与网页检索，用 `paper_library` 的 `download` 把选中的 arXiv 论文存入论文库。

## 代理 A：引文网络

- 读种子论文的 related work 与 baseline。
- 拉取种子与领域每个中心枢纽（主要 benchmark、被引最多的数据集与系统）的前向引用，按被引数排序。OpenAlex 一次请求完成：`https://api.openalex.org/works?filter=cites:<openalex id>,from_publication_date:<YYYY-MM-DD>&sort=cited_by_count:desc&per-page=200&cursor=*`，把每页响应的 `meta.next_cursor` 作为 `cursor` 继续传，直到为 null（OpenAlex id 用 `https://api.openalex.org/works?search=<标题>` 查）。Semantic Scholar 作为备选：`https://api.semanticscholar.org/graph/v1/paper/arXiv:<id>/citations?fields=title,year,externalIds,abstract&limit=100&offset=0`，翻完所有页并在 HTTP 429 时退避。绝不止步于第一页。
- 为候选名单批量拉摘要（Semantic Scholar 的 `/paper/batch` 是 POST，body 为 `{"ids": [...]}`，最多 500 个；用 `?ids=` 会报错）。

## 代理 B：关键词清扫

- 用 10 到 15 种领域词汇表述在 arXiv 与网页上检索，同时覆盖领域新术语与旧术语。
- 限定最近约 18 个月，并补上更新的工作所依赖的更早奠基性工作。

## 代理 C：榜单、清单与业界

- **公开榜单**：每个非平凡条目都找到其论文、仓库或适配器。页面渲染失败时，benchmark 适配器仓库常列有条目。
- **人工清单**：逐条过 awesome-list，用已有综述交叉核对覆盖面。
- **公司与实验室博客**：只收录描述了具体系统的文章。

## 代理 D：实验室、机构与枢纽清扫

- 列出领域内 20-30 个活跃实验室与公司。逐个检查博客、GitHub 组织、Hugging Face 组织与近期模型发布页（发布页现在常带机器人与 agent 的 benchmark 数字）。
- 按 downloads 与 likes 排序清扫 Hugging Face 数据集与模型，翻数页深；清扫 GitHub 与 PyPI 找框架。下载量与 star 数作为采纳证据记录。
- 用媒体coverage 恢复 X 上的公告（X 本身通常抓不到）。

## 代理 E：隐藏成果与母项目

- 过领域内主要模型与方法论文，记录它们附带发布的任何数据集、benchmark、harness 或数据引擎，即使标题没提。
- 每个属于更大项目的候选，查它的母项目与兄弟发布。
- 列出任务简报没点名的相邻类别，逐个建议纳入或排除，避免因疏漏掉出范围。

## 合并

- 跨代理去重，注意同一团队以不同名字发布的情况。
- 排序候选，按 SKILL.md 的强弱规则分级。
- **写页之前把排序后的候选清单给用户确认**，每行一条（名称、日期、头部结果、强弱判定），由用户决定哪些写完整页。

## 核验

- 信任摘要数字之前先打开全文。
- 记录每个数字的协议：官方评测、子集、自评、特权状态、演示、预算。
- 从作者名推测的机构归属标记为未核实。
