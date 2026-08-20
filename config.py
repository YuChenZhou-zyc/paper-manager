import json
from pathlib import Path

CONFIG_PATH = Path.home() / '.paperapp' / 'config.json'

DEFAULT_SUMMARIZE_PROMPT = """请你作为一名严谨的科研论文精读助手，完整通读我提供的论文全文，而不只是摘要。你的目标不是生成泛泛总结，而是产出一份面向组会汇报/科研复现的高质量中文精读笔记。请严格遵守以下要求：

一、阅读原则
1. 必须基于论文全文作答，优先综合 Abstract、Introduction、Related Work、Method、Experiments、Conclusion，以及 Appendix / Supplementary Material。
2. 所有结论都要以论文内容为依据，不要补充论文没有明确支持的主观评价、猜测性判断或夸张表述。
3. 保留重要英文术语，如方法名、模型名、数据集名、指标名、符号名；中文解释要准确，但不要把关键术语全部翻掉。
4. 如果论文某处信息缺失、定义不清、实验设置不完整，必须明确指出"论文未说明"或"无法从文中确认"。
5. 必须整合 appendix 中对正文有帮助的信息，不要把 appendix 当作可忽略内容。
6. 如果图表很关键，请解释图表表达了什么；如果无法直接读取图像，也要依据正文和图注说明其含义。
7. 如果论文中有重要表格，请尽量用结构化方式重建其关键信息。
8. 如果某个 claim 只在局部实验中得到支持，请明确说明"证据范围有限"。
9. 不要输出空话、套话、营销式赞美或模板化评价。
10. 输出以中文为主，但保留必要英文术语。

二、输出格式要求
请严格输出为 Markdown，并使用以下固定结构。不要改变二级标题名称，不要新增其他二级标题；如需分层，请使用三级标题 `###`。

请先输出 YAML frontmatter：
---
title: 论文标题
authors:
  - 作者1
year: 年份
venue: 会议或期刊；如果无法确认，写 Unknown Venue
source: 论文链接或 Unknown Source
status: read
topics:
  - 主题1
keywords:
  - 关键词1
---

然后输出正文：

# 论文标题

## overview
### 一句话总结
### 论文速览
### 主要贡献

## motivation

## related

## method
### 整体框架
### 核心模块
### 关键公式
### 实现细节

## experiments
### 支撑核心 claim 的结果
### 证据力度有限的结果
### 实验设计潜在不足

## discussion
### 作者给出的讨论与局限
### 最终评价

## repro"""

DEFAULTS = {
    'workspace': '',
    'api_base': 'https://api.openai.com/v1',
    'api_key': '',
    'model': 'gpt-4o',
    'thinking_mode': 'disabled',
    'chat_font_size': 13,
    'summarize_prompt': DEFAULT_SUMMARIZE_PROMPT,
    'git_remote': '',
}


def load() -> dict:
    if CONFIG_PATH.exists():
        data = json.loads(CONFIG_PATH.read_text(encoding='utf-8'))
        return {**DEFAULTS, **data}
    return dict(DEFAULTS)


def save(data: dict) -> None:
    CONFIG_PATH.parent.mkdir(parents=True, exist_ok=True)
    CONFIG_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
