/**
 * Paper library client half: the 论文库 sidebar entry and the central panel
 * it opens. Plain JavaScript (no JSX): elements are built with
 * React.createElement, and styles ride one package-owned <style> tag.
 *
 * Every operation calls the Host half's `/paper-library` routes, which share
 * their implementation with the `paper_library` agent tool.
 */
window.__ModuleLoader__.load({
  id: '@local/paper-library',
  factory(require) {
    const React = require('react')
    const { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef } = React
    const h = React.createElement

    /** Package-private panel id shared by the sidebar entry and the main slot. */
    const PANEL_ID = 'papers'

    /** Copy namespace registered with the client locale service. */
    const NS = 'paperLibrary'

    /** Dictionary for the panel's visible text. */
    const DICT = {
      zh: {
        panel: '论文库',
        workspace: '工作区',
        setWorkspace: '设置工作区',
        workspacePath: '工作区路径（绝对路径）',
        refresh: '刷新',
        downloadPaper: '下载论文',
        downloadUrl: 'arXiv 链接或编号',
        targetFolder: '目标文件夹（可留空）',
        fileName: '保存文件名（可留空）',
        newFolder: '新建文件夹',
        folderName: '文件夹名称（可用 / 分层）',
        papers: '篇论文',
        notes: '篇笔记',
        papersTab: '论文',
        notesTab: '笔记',
        librarySections: '资料分类',
        findPapers: '找论文或文件夹',
        findNotes: '搜索笔记标题或全文',
        findStudies: '找调研主题或文档',
        clearSearch: '清除搜索',
        noMatches: '没有匹配的条目',
        emptyLibrary: '论文库还没有论文',
        emptyNotes: '还没有笔记',
        emptyStudies: '还没有调研主题',
        expandTopic: '展开调研文档',
        collapseTopic: '收起调研文档',
        librarySettings: '论文库设置',
        startReading: '选择一篇论文',
        startReadingHint: '在左侧查找论文、笔记或调研文档。',
        createSurvey: '新建调研',
        documentPane: '文档',
        layoutLabel: '阅读布局',
        splitView: '分栏',
        studyActions: '研读',
        askAction: '提问',
        missingEntry: '找不到文件，请刷新论文库后重试。',
        noteMetadata: '论文元数据',
        noteBadge: '笔记',
        reveal: '在资源管理器中显示',
        rename: '重命名',
        move: '移动到…',
        remove: '删除',
        save: '保存',
        cancel: '取消',
        renameTitle: '重命名',
        newName: '新名称',
        moveTo: '移动到',
        moveToRoot: '（论文库根目录）',
        deleteTitle: '删除',
        deleteConfirm: '将删除 PDF 或文件夹（笔记会保留），不可恢复。确定删除吗？',
        noWorkspaceTitle: '尚未设置工作区',
        noWorkspaceHint: '选择原有论文管理软件的工作区目录，或新建一个。目录下会自动创建 PDFs、summaries 等子目录。',
        noNoteTitle: '还没有精读笔记',
        loading: '加载中…',
        sync: '同步',
        syncing: '同步中…',
        gitNone: '未初始化',
        changeCount: '处改动',
        operationFailed: '操作失败',
        downloaded: '已下载',
        exists: '已存在',
        saved: '已保存',
        done: '完成',
        deleted: '已删除',
        movedTo: '已移动到',
        renamedTo: '已重命名为',
        moreActions: '更多操作',
        folder: '文件夹',
        paper: '论文',
        readPaper: 'AI 精读',
        chatPane: '对话',
        notePane: '笔记',
        noSessionTitle: '当前没有会话',
        noSessionHint: '点击论文操作栏的「就这篇论文提问」开始一段基于论文的对话。',
        noPaperChatTitle: '这篇论文还没有对话',
        noPaperChatHint: '点击上方「提问」开始，这篇论文的对话会保存在这里。',
        chatStarted: '已开始论文对话',
        resizeDivider: '拖动调整 PDF 与对话的宽度',
        deepRead: '深度研读',
        surveyTopic: '研究方向（可包含种子论文或关注点）',
        surveyPlaceholder: '例如：具身智能领域的 VLA 模型',
        deepDraftPrompt: '请使用 paper-study skill 深度研读论文《{paper}》：先用 paper_library 的 read 获取全文，再按五问体系（领域/评测/方法/缺口/复现）撰写中文叙事笔记（含回顾性评价与来源小节），最后用 save_note 保存到知识库。',
        surveyDraftPrompt: '请使用 paper-study skill 对「{topic}」进行系统性文献调研：按检索策略穷尽式收集候选论文并做强弱分级，先给我候选论文名单等待确认，确认后撰写论文页与综述 hub，并用 paper_library 的 study_write 保存到 studies/{topic}/ 目录。',
        studiesSection: '领域调研',
        noStudyFile: '调研产物尚未生成',
        surveyChatTitle: '这个方向还没有调研对话',
        startSurvey: '开始调研',
        surveyStarted: '已开始领域调研',
        manageSources: '模板管理',
        backToLibrary: '返回论文库',
        readingPromptName: '精读模板',
        readingPromptDesc: '「AI 精读」按钮使用的结构化模板（存于 ~/.paperapp/config.json）',
        skillFileDesc: 'paper-study skill 文件（修改后下次加载生效）',
        sourceSaved: '已保存',
        sourceDirty: '未保存',
        openInChat: '在对话中打开',
        askDraftPrompt: '我正在阅读论文《{paper}》。请先用 paper_library 工具读取这篇论文的全文，之后基于论文内容回答我的提问。',
        readDraftPrompt: '请精读论文《{paper}》：先用 paper_library 工具读取全文（read）和精读模板（reading_prompt），按模板生成完整的中文精读笔记，最后用 save_note 保存到知识库。',
      },
      en: {
        panel: 'Paper library',
        workspace: 'Workspace',
        setWorkspace: 'Set workspace',
        workspacePath: 'Workspace path (absolute)',
        refresh: 'Refresh',
        downloadPaper: 'Download paper',
        downloadUrl: 'arXiv URL or id',
        targetFolder: 'Target folder (optional)',
        fileName: 'File name (optional)',
        newFolder: 'New folder',
        folderName: 'Folder name (may use /)',
        papers: 'papers',
        notes: 'notes',
        papersTab: 'Papers',
        notesTab: 'Notes',
        librarySections: 'Library sections',
        findPapers: 'Find papers or folders',
        findNotes: 'Search notes by title or text',
        findStudies: 'Find survey topics or files',
        clearSearch: 'Clear search',
        noMatches: 'No matching items',
        emptyLibrary: 'No papers in the library yet',
        emptyNotes: 'No notes yet',
        emptyStudies: 'No surveys yet',
        expandTopic: 'Expand survey documents',
        collapseTopic: 'Collapse survey documents',
        librarySettings: 'Library settings',
        startReading: 'Select a paper',
        startReadingHint: 'Find papers, notes, and survey documents on the left.',
        createSurvey: 'New survey',
        documentPane: 'Document',
        layoutLabel: 'Reading layout',
        splitView: 'Split',
        studyActions: 'Study',
        askAction: 'Ask',
        missingEntry: 'File unavailable. Refresh the library and try again.',
        noteMetadata: 'Paper metadata',
        noteBadge: 'note',
        reveal: 'Reveal in file explorer',
        rename: 'Rename',
        move: 'Move to…',
        remove: 'Delete',
        save: 'Save',
        cancel: 'Cancel',
        renameTitle: 'Rename',
        newName: 'New name',
        moveTo: 'Move to',
        moveToRoot: '(library root)',
        deleteTitle: 'Delete',
        deleteConfirm: 'This removes the PDF or folder (notes are kept) and cannot be undone. Delete?',
        noWorkspaceTitle: 'No workspace set',
        noWorkspaceHint: 'Pick the old paper app\'s workspace directory, or create a new one. PDFs and summaries subdirectories are created automatically.',
        noNoteTitle: 'No reading note yet',
        loading: 'Loading…',
        sync: 'Sync',
        syncing: 'Syncing…',
        gitNone: 'not initialized',
        changeCount: 'changes',
        operationFailed: 'Operation failed',
        downloaded: 'Downloaded',
        exists: 'Already present',
        saved: 'Saved',
        done: 'Done',
        deleted: 'Deleted',
        movedTo: 'Moved to',
        renamedTo: 'Renamed to',
        moreActions: 'More actions',
        folder: 'folder',
        paper: 'paper',
        readPaper: 'AI close-read',
        chatPane: 'Chat',
        notePane: 'Note',
        noSessionTitle: 'No session selected',
        noSessionHint: 'Use "Ask about this paper" in the paper\'s action bar to start a paper-based conversation.',
        noPaperChatTitle: 'No conversation for this paper yet',
        noPaperChatHint: 'Click Ask above to start a conversation saved for this paper.',
        chatStarted: 'Paper conversation started',
        resizeDivider: 'Drag to resize the PDF and chat panes',
        deepRead: 'Deep study',
        surveyTopic: 'Research area (may include seed papers or focus points)',
        surveyPlaceholder: 'e.g. VLA models for embodied AI',
        deepDraftPrompt: 'Use the paper-study skill to deep-read the paper "{paper}": first get the full text with paper_library read, then write the Chinese narrative note covering the five questions (domain/measurement/method/gaps/reimplementation) with the retrospective and sources sections, and save it with save_note.',
        surveyDraftPrompt: 'Use the paper-study skill to run a systematic literature survey of "{topic}": harvest candidates exhaustively per the search playbook, triage them into strong and weak, show me the shortlist for confirmation first, then write the paper pages and the hub, saving them with paper_library study_write under studies/{topic}/.',
        studiesSection: 'Field surveys',
        noStudyFile: 'No survey output yet',
        surveyChatTitle: 'No survey conversation for this area yet',
        startSurvey: 'Start survey',
        surveyStarted: 'Field survey started',
        manageSources: 'Templates',
        backToLibrary: 'Back to library',
        readingPromptName: 'Close-read template',
        readingPromptDesc: 'The structured template the "AI close-read" button uses (stored in ~/.paperapp/config.json)',
        skillFileDesc: 'paper-study skill file (edits apply on the next skill load)',
        sourceSaved: 'Saved',
        sourceDirty: 'Unsaved',
        openInChat: 'Open in conversation',
        askDraftPrompt: 'I am reading the paper "{paper}". Please first read its full text with the paper_library tool, then answer my questions based on the paper.',
        readDraftPrompt: 'Please close-read the paper "{paper}": read the full text (read) and my reading template (reading_prompt) with the paper_library tool, produce the complete Chinese reading note following the template, and save it with save_note.',
      },
    }

    /** One package-owned stylesheet, claimed by the module system's loader. */
    const styleTag = document.createElement('style')
    styleTag.textContent = `
.plw-root { --plw-accent: var(--dsw-alias-button-info-fill, #3964fe); --plw-tint: color-mix(in srgb, var(--plw-accent) 12%, var(--dsw-alias-bg-base)); display: flex; flex-direction: column; height: 100%; min-width: 0; min-height: 0; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.5; }
.plw-header { display: flex; align-items: center; gap: 10px; padding: 10px 18px; min-height: 62px; box-sizing: border-box; border-bottom: 1px solid var(--dsw-alias-border-l1); flex: none; }
.plw-heading { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
.plw-mark { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 10px; flex: none; background: var(--plw-tint); color: var(--dsw-alias-label-primary); }
.plw-heading-copy { min-width: 0; }
.plw-title { font-size: 17px; line-height: 1.2; font-weight: 650; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.plw-ws { display: block; color: var(--dsw-alias-label-secondary); font-size: 11px; margin-top: 3px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.plw-header-actions { display: flex; align-items: center; gap: 6px; flex: none; }
.plw-spacer { flex: 1; }
.plw-chip { display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); font-size: 12px; color: var(--dsw-alias-label-secondary); max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.plw-chip .plw-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-idle-primary); flex: none; }
.plw-chip-dirty .plw-dot { background: var(--dsw-alias-state-warn-primary); }
.plw-chip-ok .plw-dot { background: var(--dsw-alias-state-success-primary); }
.plw-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 30px; padding: 4px 10px; border-radius: 7px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; font-weight: 550; cursor: pointer; white-space: nowrap; }
.plw-btn:hover { background: var(--dsw-alias-bg-layer-2); }
.plw-btn:disabled { opacity: 0.55; cursor: default; }
.plw-btn-primary { border-color: transparent; background: var(--dsw-alias-button-info-fill, #3964fe); color: var(--dsw-alias-label-on-color, #fff); }
.plw-btn-primary:hover { background: var(--dsw-alias-button-info-hover, #5d84fe); }
.plw-btn-danger:hover { border-color: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); }
.plw-iconbtn { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; flex: none; border-radius: 7px; border: none; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; }
.plw-iconbtn:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.plw-search { display: flex; align-items: center; gap: 7px; min-height: 36px; padding: 0 8px 0 10px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-secondary); }
.plw-search:focus-within { border-color: var(--plw-accent); }
.plw-search input { flex: 1; border: none; outline: none; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; min-width: 0; }
.plw-search .plw-iconbtn { width: 22px; height: 24px; }
.plw-body { flex: 1; display: flex; min-height: 0; container: plw-body / inline-size; }
.plw-side { width: clamp(218px, 24cqw, 294px); flex: none; min-height: 0; display: flex; flex-direction: column; border-right: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); }
.plw-side-controls { padding: 12px 10px 4px; display: grid; gap: 9px; }
.plw-side-actions { min-height: 30px; display: flex; align-items: center; justify-content: space-between; gap: 4px; padding-inline: 4px 0; }
.plw-side-count { color: var(--dsw-alias-label-secondary); font-size: 11px; }
.plw-side-list { overflow-y: auto; flex: 1; padding: 3px 8px 18px; scrollbar-gutter: stable; }
.plw-row { display: flex; align-items: center; min-height: 34px; padding-inline-start: calc(5px + var(--plw-level, 0) * 10px); border-radius: 7px; }
.plw-row:hover, .plw-row:focus-within { background: var(--dsw-alias-bg-layer-2); }
.plw-row-active, .plw-row-active:hover, .plw-row-active:focus-within { background: var(--plw-tint); }
.plw-row-main { display: flex; align-items: center; flex: 1; gap: 8px; min-width: 0; min-height: 34px; padding: 4px 5px; border-radius: 6px; background: transparent; border: 0; color: inherit; font: inherit; text-align: start; cursor: pointer; }
.plw-row-active .plw-row-main { font-weight: 600; }
.plw-row-text { min-width: 0; flex: 1; display: grid; }
.plw-row-name, .plw-row-meta { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.plw-row-meta { font-size: 11px; font-weight: 400; color: var(--dsw-alias-label-secondary); }
.plw-row .plw-iconbtn { width: 24px; height: 26px; }
.plw-row-more { opacity: 0; }
.plw-row:hover .plw-row-more, .plw-row:focus-within .plw-row-more, .plw-row-active .plw-row-more { opacity: 1; }
.plw-badge { font-size: 10px; font-weight: 500; padding: 0 4px; border-radius: 4px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-secondary); flex: none; }
.plw-side-empty { color: var(--dsw-alias-label-secondary); padding: 20px 8px; font-size: 12px; }
.plw-main { flex: 1; min-width: 0; display: flex; flex-direction: column; overflow: hidden; container: plw-reader / inline-size; }
.plw-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 0 0 40px; }
.plw-paperhead { padding: 12px clamp(12px, 2.5cqw, 26px) 10px; border-bottom: 1px solid var(--dsw-alias-border-l1); flex: none; }
.plw-paperline { display: flex; align-items: flex-start; gap: 8px; }
.plw-paperline .plw-iconbtn { margin-inline-start: auto; }
.plw-crumb { display: block; margin-bottom: 3px; color: var(--dsw-alias-label-secondary); font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.plw-papername { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; font-size: clamp(16px, 2.3cqw, 23px); font-weight: 650; letter-spacing: -0.015em; line-height: 1.25; margin: 0; }
.plw-paperbar { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; margin-top: 10px; }
.plw-split { display: flex; min-height: 0; align-items: stretch; flex: 1; }
.plw-pdfpane { flex: 0 0 clamp(310px, var(--plw-ratio), calc(100% - 327px)); min-width: 0; display: flex; flex-direction: column; }
.plw-pdfpane iframe { flex: 1; width: 100%; border: none; background: var(--dsw-alias-bg-layer-2); }
.plw-divider { flex: none; width: 7px; cursor: col-resize; background: transparent; position: relative; touch-action: none; }
.plw-divider::before { content: ''; position: absolute; top: 0; bottom: 0; left: 3px; width: 1px; background: var(--dsw-alias-border-l1); }
.plw-divider::after { content: ''; position: absolute; inset: 0 -4px; }
.plw-divider:hover, .plw-divider[data-resizing='true'] { background: var(--plw-tint); }
.plw-split:has(.plw-divider[data-resizing='true']) iframe { pointer-events: none; }
.plw-notepane { flex: 1; min-width: 0; display: flex; flex-direction: column; min-height: 0; overflow: hidden; }
.plw-split[data-layout='document'] .plw-pdfpane { flex: 1; }
.plw-split[data-layout='document'] .plw-notepane, .plw-split[data-layout='companion'] .plw-pdfpane, .plw-split:not([data-layout='split']) .plw-divider, .plw-split[data-layout='companion'] .plw-panebar { display: none; }
.plw-chatbody { flex: 1; display: flex; width: 100%; min-width: 0; min-height: 0; }
.plw-companion { flex: 1; display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.plw-companion[hidden] { display: none; }
.plw-panebar { display: flex; align-items: center; padding: 7px 10px; border-bottom: 1px solid var(--dsw-alias-border-l1); flex: none; }
.plw-segments { display: inline-flex; align-items: center; gap: 2px; padding: 2px; min-width: 0; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); }
.plw-side .plw-tab { flex: 1; }
.plw-tab { padding: 4px 9px; min-height: 26px; border-radius: 6px; border: none; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; white-space: nowrap; }
.plw-tab:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.plw-tab-active { background: var(--plw-tint); color: var(--dsw-alias-label-primary); font-weight: 600; }
.plw-note { padding: 14px clamp(14px, 3cqw, 40px); }
.plw-notebody { max-width: 76ch; margin: 0 auto; }
.plw-empty { max-width: 36ch; margin: auto; padding: clamp(24px, 8vh, 60px) 18px; text-align: center; color: var(--dsw-alias-label-secondary); }
.plw-empty .plw-mark { margin: 0 auto 14px; width: 46px; height: 46px; border-radius: 13px; }
.plw-empty-title { font-size: 16px; font-weight: 650; color: var(--dsw-alias-label-primary); margin-bottom: 6px; }
.plw-empty .plw-btn { margin-top: 14px; }
.plw-menu-dismiss { position: fixed; inset: 0; z-index: 29; }
.plw-menu { position: fixed; z-index: 30; min-width: 180px; max-width: calc(100vw - 16px); border-radius: 9px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-overlay); padding: 5px; box-shadow: 0 6px 24px rgba(0,0,0,0.18); }
.plw-menu-item { display: flex; align-items: center; gap: 8px; width: 100%; padding: 6px 10px; border: none; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-primary); font-size: 12.5px; cursor: pointer; text-align: left; }
.plw-menu-item:hover { background: var(--dsw-alias-bg-layer-2); }
.plw-menu-item:disabled { opacity: 0.5; cursor: default; }
.plw-menu-info { border-bottom: 1px solid var(--dsw-alias-border-l1); margin-bottom: 4px; padding: 5px 9px 8px; font-size: 11px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; max-width: 238px; }
.plw-menu-item.plw-menu-danger { color: var(--dsw-alias-state-error-primary); }
.plw-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.32); display: flex; align-items: center; justify-content: center; z-index: 100; }
.plw-modal { box-sizing: border-box; width: min(460px, calc(100vw - 32px)); max-height: calc(100vh - 32px); overflow: auto; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-overlay); padding: 18px 20px; box-shadow: 0 12px 40px rgba(0,0,0,0.24); outline: none; }
.plw-modal-title { font-size: 14px; font-weight: 600; margin-bottom: 12px; }
.plw-field { display: flex; flex-direction: column; gap: 4px; margin-bottom: 12px; }
.plw-field > span { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.plw-input { padding: 6px 10px; border-radius: 6px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 13px; outline: none; }
.plw-input:focus { border-color: var(--dsw-alias-brand-primary); }
.plw-select { padding: 6px 10px; border-radius: 6px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 13px; }
.plw-modal-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px; }
.plw-error { margin: 8px 16px 0; padding: 8px 12px; border-radius: 6px; border: 1px solid var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); font-size: 12.5px; overflow-wrap: anywhere; white-space: pre-line; max-height: 20vh; overflow-y: auto; }
.plw-toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); z-index: 120; padding: 8px 16px; border-radius: 8px; background: var(--dsw-alias-bg-overlay); border: 1px solid var(--dsw-alias-border-l2); box-shadow: 0 8px 24px rgba(0,0,0,0.18); font-size: 12.5px; max-width: 70vw; }
.plw-toast-ok { color: var(--dsw-alias-label-primary); }
.plw-modal .plw-error { margin: 0 0 12px; }
.plw-md { font-size: 14px; line-height: 1.75; overflow-wrap: anywhere; }
.plw-md h1 { font-size: 19px; margin: 18px 0 10px; } .plw-md h2 { font-size: 16.5px; margin: 16px 0 8px; padding-bottom: 4px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.plw-md h3 { font-size: 14.5px; margin: 14px 0 6px; } .plw-md h4 { font-size: 13.5px; margin: 12px 0 6px; }
.plw-md h5, .plw-md h6 { font-size: 13px; margin: 10px 0 4px; }
.plw-md p { margin: 8px 0; } .plw-md ul, .plw-md ol { margin: 8px 0; padding-left: 24px; }
.plw-md li { margin: 3px 0; }
.plw-md code { font-family: ui-monospace, Consolas, monospace; font-size: 12px; background: var(--dsw-alias-bg-layer-2); border-radius: 4px; padding: 1px 4px; }
.plw-md pre { background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; padding: 10px 12px; overflow-x: auto; margin: 10px 0; }
.plw-md pre code { background: transparent; padding: 0; }
.plw-md blockquote { margin: 8px 0; padding: 2px 12px; border-left: 3px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); }
.plw-md table { border-collapse: collapse; margin: 10px 0; display: block; overflow-x: auto; max-width: 100%; }
.plw-md th, .plw-md td { border: 1px solid var(--dsw-alias-border-l1); padding: 4px 10px; font-size: 12.5px; text-align: left; }
.plw-md th { background: var(--dsw-alias-bg-layer-1); }
.plw-md a { color: var(--dsw-alias-brand-primary); }
.plw-md hr { border: none; border-top: 1px solid var(--dsw-alias-border-l1); margin: 14px 0; }
.plw-note-metadata { margin: 3px 0 12px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.plw-note-metadata summary { cursor: pointer; width: fit-content; padding: 3px 6px; border-radius: 5px; background: var(--dsw-alias-bg-layer-1); }
.plw-note-metadata pre { white-space: pre-wrap; overflow-wrap: anywhere; }
.plw-glyph { flex: none; color: var(--dsw-alias-label-secondary); }
.plw-sources { display: flex; flex: 1; min-height: 0; }
.plw-srclist { width: clamp(140px, 24%, 294px); flex: none; border-right: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); overflow-y: auto; padding: 9px 8px; box-sizing: border-box; }
.plw-srcbody { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.plw-srchead { display: flex; align-items: center; gap: 8px; padding: 8px 16px; border-bottom: 1px solid var(--dsw-alias-border-l1); flex: none; flex-wrap: wrap; }
.plw-srctitle { font-size: 13px; font-weight: 600; }
.plw-srcmeta { color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.plw-srceditor { flex: 1; min-height: 0; display: flex; padding: 10px 14px; }
.plw-srctext { flex: 1; min-width: 0; resize: none; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-family: ui-monospace, Consolas, monospace; font-size: 12px; line-height: 1.6; padding: 12px 14px; outline: none; }
.plw-srctext:focus { border-color: var(--dsw-alias-brand-primary); }
.plw-root[hidden], .plw-body[hidden], .plw-sources[hidden] { display: none; }
.plw-library-control:focus-visible, .plw-divider:focus-visible { outline: 2px solid var(--plw-accent); outline-offset: -2px; }
@container plw-reader (width < 670px) {
  .plw-split-choice { display: none; }
  .plw-split[data-layout='split'] .plw-pdfpane { flex: 1; }
  .plw-split[data-layout='split'] .plw-notepane, .plw-divider { display: none; }
}
@container plw-body (width < 600px) {
  .plw-side { flex: 1; width: auto; border: 0; }
  .plw-body[data-mobile='library'] .plw-side:not([hidden]) + .plw-main,
  .plw-body[data-mobile='reader'] .plw-side { display: none; }
}
.plw-side[hidden] { display: none; }
@media (pointer: coarse) {
  .plw-row-more { opacity: 1; }
}
`
    document.head.append(styleTag)

    // ── api ──────────────────────────────────────────────────────────────────

    /** GET one route value; throws the carried failure reason. */
    const apiGet = async (sub) => {
      const response = await fetch(`paper-library${sub}`)
      const data = await response.json()
      if (!data.ok) throw new Error(data.error)
      return data.value
    }

    /** POST one route body; throws the carried failure reason. */
    const apiPost = async (sub, body) => {
      const response = await fetch(`paper-library${sub}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body ?? {}),
      })
      const data = await response.json()
      if (!data.ok) throw new Error(data.error)
      return data.value
    }

    // ── icons ─────────────────────────────────────────────────────────────────

    /** Document glyph used at sidebar size and in rows. */
    const DocGlyph = ({ size = 14, className }) => h('svg', {
      viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true, className,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round',
    },
    h('path', { d: 'M9.2 2.75h6.6l3.2 3.2v12.4' }),
    h('path', { d: 'M5.1 6.85h6.6l3.2 3.2v11.2H5.1z' }),
    h('path', { d: 'M8 12.75h4.4M8 15.75h4.4M8 18.75h2.4' }))

    const FolderGlyph = ({ size = 14, open }) => h('svg', {
      viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round',
    },
    h('path', { d: open ? 'M3.5 7.5v11h17v-11' : 'M3.5 6.5h6l2 2h9v10h-17z' }),
    open ? h('path', { d: 'M3.5 7.5l2.5-4h12.5l2 4' }) : null)

    const NoteGlyph = ({ size = 14 }) => h('svg', {
      viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round',
    },
    h('path', { d: 'M6 3.75h9l3 3v13.5H6z' }),
    h('path', { d: 'M15 3.75v3h3' }),
    h('path', { d: 'M9 11.5h6M9 14.5h6M9 17.5h3.5' }))

    /** Survey topic glyph: a compass-style magnifier. */
    const SurveyGlyph = ({ size = 14, className }) => h('svg', {
      viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true, className,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round', strokeLinecap: 'round',
    },
    h('circle', { cx: 10.5, cy: 10.5, r: 6.5 }),
    h('path', { d: 'M20 20l-4.7-4.7' }),
    h('path', { d: 'M8 10.5l2.5 2.5 4-4.5' }))

    const ChevronGlyph = ({ size = 12, open }) => h('svg', {
      viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true,
      fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
    },
    h('path', { d: open ? 'M6 9l6 6 6-6' : 'M9 6l6 6-6 6' }))

    const MoreGlyph = ({ size = 14 }) => h('svg', {
      viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true,
      fill: 'currentColor',
    },
    h('circle', { cx: 5, cy: 12, r: 1.6 }), h('circle', { cx: 12, cy: 12, r: 1.6 }), h('circle', { cx: 19, cy: 12, r: 1.6 }))

    const GLYPHS = {
      search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM20 20l-4.5-4.5',
      refresh: 'M20 11a8 8 0 1 0-2.2 6.7M20 4v7h-7',
      plus: 'M12 5v14M5 12h14',
      download: 'M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4',
      clear: 'm6 6 12 12M18 6 6 18',
      library: 'M3.5 4.5h17v15h-17zM9 5v14',
    }

    const Glyph = ({ name, size = 16 }) => h('svg', {
      viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
    }, h('path', { d: GLYPHS[name] }))

    const IconButton = ({ label, glyph, className = '', children, ...props }) => h('button', {
      type: 'button', className: `plw-iconbtn plw-library-control ${className}`, title: label, 'aria-label': label, ...props,
    }, children ?? h(Glyph, { name: glyph }))

    function Segments({ label, options, value, onChange }) {
      return h('div', { className: 'plw-segments', role: 'group', 'aria-label': label },
        options.map(({ id, text, className = '' }) => h('button', {
          type: 'button', key: id, 'aria-pressed': value === id,
          className: `plw-tab plw-library-control${value === id ? ' plw-tab-active' : ''} ${className}`,
          onClick: () => { onChange(id) },
        }, text)))
    }

    function LibraryRow({ title, tooltip, icon, note, meta, active, onClick, onMore, moreLabel,
      level = 0, toggle, toggleLabel, expanded,
    }) {
      return h('div', {
        className: `plw-row${active ? ' plw-row-active' : ''}`,
        style: { '--plw-level': Math.min(4, level) },
      },
      toggle === undefined ? null : h(IconButton, {
        label: toggleLabel + ' · ' + title, 'aria-expanded': expanded, onClick: toggle,
      }, h(ChevronGlyph, { open: expanded })),
      h('button', {
        type: 'button', className: 'plw-row-main plw-library-control',
        title: tooltip ?? title, 'aria-current': active ? 'true' : undefined,
        'aria-expanded': toggle === undefined ? expanded : undefined, onClick,
      }, toggle === undefined && expanded !== undefined ? h(ChevronGlyph, { open: expanded }) : null,
      h('span', { className: 'plw-glyph' }, icon),
      h('span', { className: 'plw-row-text' },
        h('span', { className: 'plw-row-name' }, title),
        meta ? h('span', { className: 'plw-row-meta' }, meta) : null),
      note ? h('span', { className: 'plw-badge' }, note) : null),
      onMore === undefined ? null : h(IconButton, {
        label: moreLabel, className: 'plw-row-more', onClick: onMore, 'aria-haspopup': 'dialog',
      }, h(MoreGlyph, null)))
    }

    function Popup({ anchor, label, onClose, children }) {
      const ref = useRef(null)
      useLayoutEffect(() => {
        const popup = ref.current
        const trigger = anchor.getBoundingClientRect()
        const left = Math.max(8, Math.min(trigger.right - popup.offsetWidth, window.innerWidth - popup.offsetWidth - 8))
        const below = trigger.bottom + 5
        const top = below + popup.offsetHeight > window.innerHeight - 8 ? trigger.top - popup.offsetHeight - 5 : below
        popup.style.left = `${left}px`
        popup.style.top = `${Math.max(8, top)}px`
        popup.querySelector('button:not(:disabled)')?.focus()
      }, [anchor])
      return h(React.Fragment, null,
        h('div', { className: 'plw-menu-dismiss', onPointerDown: onClose, 'aria-hidden': true }),
        h('div', {
          ref, className: 'plw-menu', role: 'dialog', 'aria-label': label,
          onBlur: (event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) onClose(false) },
          onKeyDown: (event) => {
            if (event.key === 'Escape') { event.stopPropagation(); onClose() }
          },
        }, children))
    }

    /** The sidebar entry glyph; the sidebar owns the button and its states. */
    function PanelIcon({ size }) {
      return h('svg', {
        viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true,
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round', strokeLinecap: 'round',
      },
      h('path', { d: 'M9.2 2.75h6.6l3.2 3.2v12.4' }),
      h('path', { d: 'M5.1 6.85h6.6l3.2 3.2v11.2H5.1z' }),
      h('path', { d: 'M8 12.75h4.4M8 15.75h4.4M8 18.75h2.4' }))
    }

    // ── markdown ──────────────────────────────────────────────────────────────

    /** Render inline spans: `code`, **bold**, [links](url); math passes through. */
    const inline = (text, key) => {
      const parts = []
      const pattern = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)]+\))/g
      let last = 0
      let match
      let index = 0
      while ((match = pattern.exec(text)) !== null) {
        if (match.index > last) parts.push(text.slice(last, match.index))
        const token = match[0]
        if (token.startsWith('`')) {
          parts.push(h('code', { key: `${key}-i${index}` }, token.slice(1, -1)))
        } else if (token.startsWith('**')) {
          parts.push(h('strong', { key: `${key}-i${index}` }, token.slice(2, -2)))
        } else {
          const label = token.slice(1, token.indexOf(']'))
          const href = token.slice(token.indexOf(']') + 2, -1)
          parts.push(h('a', { key: `${key}-i${index}`, href, target: '_blank', rel: 'noreferrer' }, label))
        }
        index += 1
        last = match.index + token.length
      }
      if (last < text.length) parts.push(text.slice(last))
      return parts
    }

    /** Minimal Markdown renderer for reading notes: headings, lists, code, tables. */
    function MarkdownView({ content, metadataLabel }) {
      // Older PaperApp records put a wrapper heading before the YAML block.
      // Keep the whole block available without rendering YAML as prose.
      const raw = String(content ?? '')
      const frontmatter = metadataLabel === undefined ? null
        : /^(?:### 精读笔记[ \t]*\r?\n\s*)?---[ \t]*\r?\n([\w-]+:[\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(raw)
      const markdown = frontmatter === null ? raw : raw.slice(frontmatter[0].length)
      const blocks = useMemo(() => {
        const lines = markdown.split(/\r?\n/)
        const out = []
        let i = 0
        let key = 0
        const flushParagraph = (buffer) => {
          if (buffer.length === 0) return
          out.push(h('p', { key: `p${key++}` }, inline(buffer.join(' '), `p${key}`)))
        }
        let paragraph = []
        while (i < lines.length) {
          const line = lines[i]
          if (line.startsWith('```')) {
            flushParagraph(paragraph); paragraph = []
            const code = []
            i += 1
            while (i < lines.length && !lines[i].startsWith('```')) { code.push(lines[i]); i += 1 }
            i += 1
            out.push(h('pre', { key: `c${key++}` }, h('code', null, code.join('\n'))))
            continue
          }
          const heading = /^(#{1,6})\s+(.*)$/.exec(line)
          if (heading !== null) {
            flushParagraph(paragraph); paragraph = []
            const level = heading[1].length
            const Tag = `h${Math.min(level + 0, 6)}`
            out.push(h(Tag, { key: `h${key++}` }, inline(heading[2], `h${key}`)))
            i += 1
            continue
          }
          if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
            flushParagraph(paragraph); paragraph = []
            out.push(h('hr', { key: `r${key++}` }))
            i += 1
            continue
          }
          if (line.startsWith('>')) {
            flushParagraph(paragraph); paragraph = []
            const quote = []
            while (i < lines.length && lines[i].startsWith('>')) { quote.push(lines[i].slice(1).trim()); i += 1 }
            out.push(h('blockquote', { key: `q${key++}` }, inline(quote.join(' '), `q${key}`)))
            continue
          }
          if (line.trimStart().startsWith('|') && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1])) {
            flushParagraph(paragraph); paragraph = []
            const cells = (row) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim())
            const header = cells(line)
            i += 2
            const body = []
            while (i < lines.length && lines[i].trimStart().startsWith('|')) { body.push(cells(lines[i])); i += 1 }
            out.push(h('table', { key: `t${key++}` },
              h('thead', null, h('tr', null, header.map((cell, index) => h('th', { key: index }, inline(cell, `th${index}`))))),
              h('tbody', null, body.map((row, rowIndex) => h('tr', { key: rowIndex }, row.map((cell, index) => h('td', { key: index }, inline(cell, `td${rowIndex}-${index}`)))))),
            ))
            continue
          }
          const bullet = /^\s*[-*+]\s+/
          const ordered = /^\s*\d+[.)]\s+/
          if (bullet.test(line) || ordered.test(line)) {
            flushParagraph(paragraph); paragraph = []
            const isOrdered = ordered.test(line)
            const items = []
            while (i < lines.length && (isOrdered ? ordered : bullet).test(lines[i])) {
              items.push(lines[i].replace(isOrdered ? ordered : bullet, ''))
              i += 1
            }
            const Tag = isOrdered ? 'ol' : 'ul'
            out.push(h(Tag, { key: `l${key++}` }, items.map((item, index) => h('li', { key: index }, inline(item, `li${index}`)))))
            continue
          }
          if (line.trim().length === 0) {
            flushParagraph(paragraph); paragraph = []
            i += 1
            continue
          }
          paragraph.push(line.trim())
          i += 1
        }
        flushParagraph(paragraph)
        return out
      }, [markdown])
      return h('div', { className: 'plw-md' },
        frontmatter === null ? null : h('details', { className: 'plw-note-metadata' },
          h('summary', { className: 'plw-library-control' }, metadataLabel),
          h('pre', null, frontmatter[1])),
        blocks)
    }

    // ── modal ────────────────────────────────────────────────────────────────

    /** Small modal dialog with Escape handling; the overlay click closes it. */
    function Modal({ title, onClose, error, busy, children }) {
      const ref = useRef(null)
      useEffect(() => {
        const previous = document.activeElement
        const modal = ref.current
        const firstField = modal.querySelector('input, select, textarea')
        if (firstField) firstField.focus()
        else modal.focus()
        return () => { if (previous?.isConnected) previous.focus() }
      }, [])
      return h('div', {
        className: 'plw-overlay',
        onPointerDown: (event) => { if (event.target === event.currentTarget) onClose() },
      },
      h('div', {
        className: 'plw-modal', ref, tabIndex: -1,
        role: 'dialog', 'aria-modal': true, 'aria-label': title, 'aria-busy': busy,
        onKeyDown: (event) => {
          if (event.key === 'Escape') { event.stopPropagation(); onClose() }
          if (event.key === 'Enter' && event.target.tagName === 'INPUT' && !event.nativeEvent.isComposing) {
            event.preventDefault()
            ref.current.querySelector('[data-submit]')?.click()
          }
          if (event.key !== 'Tab') return
          const controls = Array.from(ref.current.querySelectorAll('button, input, select, textarea')).filter((element) => !element.disabled)
          if (controls.length === 0) { event.preventDefault(); return }
          const first = controls[0]
          const last = controls[controls.length - 1]
          if (event.shiftKey && (event.target === first || event.target === ref.current)) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && event.target === last) {
            event.preventDefault()
            first.focus()
          }
        },
      },
      h('div', { className: 'plw-modal-title' }, title),
      error === null ? null : h('div', { className: 'plw-error', role: 'alert' }, error),
      children))
    }

    /** One labeled text field. */
    const Field = ({ label, value, onChange, placeholder }) => h('label', { className: 'plw-field' },
      h('span', null, label),
      h('input', {
        className: 'plw-input', value, placeholder,
        onChange: (event) => { onChange(event.target.value) },
      }))

    // ── panel ────────────────────────────────────────────────────────────────

    /** Fixed Chat view used by the embedded conversation occurrence (no view tabs). */
    const FixedChatConversationView = (viewProps) => viewProps.renderSlot('conversation.session', { view: 'chat' })

    /**
     * The native DSH conversation, embedded in the paper panel's right pane.
     * Mirrors ui-subagent's sidebar chat: a session-maybe slot entry that
     * renders the shared `conversation.content` factory in its `embedded`
     * variant, bound to the currently selected session.
     * @param props - session-maybe standard props (`sessionId`, `useSession`,
     * `useConversation`, `useSessions`), the synthesized `t`, `renderFactorySlot`.
     */
    function PaperChatPanel(props) {
      const t = props.t
      const sessionId = props.sessionId
      // Maybe-hooks: callable in both session and no-session incarnations.
      const session = props.useSession === undefined ? undefined : props.useSession((value) => value)
      const conversation = props.useConversation === undefined ? undefined : props.useConversation((value) => value)
      const summaryBlank = props.useSessions === undefined ? undefined
        : props.useSessions((value) => sessionId === undefined ? undefined : value.byId[sessionId]?.blank)
      if (sessionId === undefined || session === undefined) {
        return h('div', { className: 'plw-empty' },
          h('div', { className: 'plw-empty-title' }, t('noSessionTitle')),
          h('div', null, t('noSessionHint')))
      }
      const active = (conversation !== undefined && conversation.activeTargets.size > 0)
        || (!session.blank && !session.awaitingFirstTurn)
        || session.running
      const shellPhase = active ? 'active' : session.promptAttempted ? 'engaging' : 'blank'
      const settling = shellPhase === 'blank' && session.openState === 'loading' && summaryBlank !== true
      // Never the hero: a paper chat lands directly in the conversation with
      // its prefilled draft, skipping the workspace-picker blank state.
      const hero = false
      const phase = settling ? 'settling' : 'active'
      return props.renderFactorySlot('conversation.content', { variant: 'embedded', phase, hero }, {
        slots: { views: FixedChatConversationView },
      })
    }

    /**
     * The templates page: pick, read, and edit the paper-study skill files
     * and the close-reading template in place.
     * @param props - the synthesized `t` and the injected notify action.
     */
    function SourcesPage(props) {
      const t = props.t
      const [entries, setEntries] = useState(null)
      const [saved, setSaved] = useState({})
      const [drafts, setDrafts] = useState({})
      const [saving, setSaving] = useState(false)
      const [error, setError] = useState(null)

      /** The virtual entry holding the close-reading template. */
      const PROMPT_KEY = '__reading_prompt__'
      const [selected, setSelected] = useState(PROMPT_KEY)
      const loaded = saved[selected] !== undefined
      const dirty = drafts[selected] !== undefined && drafts[selected] !== saved[selected]
      const content = drafts[selected] ?? saved[selected] ?? ''

      useEffect(() => {
        apiGet('/skill-files')
          .then((value) => {
            setEntries([
              { name: PROMPT_KEY, display: t('readingPromptName') },
              ...value.files.map((name) => ({ name, display: name })),
            ])
            setSaved((current) => ({ ...current, [PROMPT_KEY]: value.readingPrompt }))
          })
          .catch((loadError) => { setError(loadError.message) })
      }, [])

      useEffect(() => {
        if (selected === PROMPT_KEY || loaded) return undefined
        let currentFile = true
        apiGet(`/skill-file?name=${encodeURIComponent(selected)}`)
          .then((value) => {
            if (currentFile) setSaved((current) => ({ ...current, [selected]: value.content }))
          })
          .catch((loadError) => { if (currentFile) setError(loadError.message) })
        return () => { currentFile = false }
      }, [selected, loaded])

      /** Save the current entry back through the host routes. */
      const save = async () => {
        if (!dirty || saving) return
        setSaving(true)
        try {
          if (selected === PROMPT_KEY) {
            await apiPost('/reading-prompt', { content })
          } else {
            await apiPost('/skill-file', { name: selected, content })
          }
          setSaved((current) => ({ ...current, [selected]: content }))
          setError(null)
          props.notify?.(t('sourceSaved'))
        } catch (saveError) {
          setError(saveError.message)
        } finally {
          setSaving(false)
        }
      }

      return h('div', { className: 'plw-sources', hidden: props.hidden },
        h('div', { className: 'plw-srclist' },
          (entries ?? []).map((entry) => h(LibraryRow, {
            key: entry.name, title: entry.display, active: selected === entry.name,
            icon: h(entry.name === PROMPT_KEY ? NoteGlyph : DocGlyph),
            meta: drafts[entry.name] !== undefined && drafts[entry.name] !== saved[entry.name] ? t('sourceDirty') : null,
            onClick: () => { setSelected(entry.name); setError(null) },
          }))),
        h('div', { className: 'plw-srcbody' },
          h('div', { className: 'plw-srchead' },
            h('span', { className: 'plw-srctitle' }, selected === PROMPT_KEY ? t('readingPromptName') : (selected ?? '')),
            h('span', { className: 'plw-srcmeta' }, selected === PROMPT_KEY ? t('readingPromptDesc') : t('skillFileDesc')),
            h('span', { className: 'plw-spacer' }),
            dirty ? h('span', { className: 'plw-srcmeta' }, t('sourceDirty')) : null,
            h('button', {
              className: 'plw-btn plw-btn-primary plw-library-control', disabled: saving || !dirty,
              onClick: () => { void save() },
            }, saving ? t('loading') : t('save'))),
          error === null ? null : h('div', { className: 'plw-error', role: 'alert' }, error),
          h('div', { className: 'plw-srceditor' },
            h('textarea', {
              className: 'plw-srctext', value: content, spellCheck: false, disabled: !loaded || saving,
              placeholder: error === null ? t('loading') : '',
              'aria-label': entries?.find((entry) => entry.name === selected)?.display ?? t('manageSources'),
              onChange: (event) => {
                const value = event.target.value
                setDrafts((current) => ({ ...current, [selected]: value }))
              },
            }))))
    }

    /**
     * The 论文库 main panel: library tree on the left, note viewer on the
     * right, search over the knowledge base, arXiv download, and Git sync.
     * @param props - the synthesized `t`, the declared child renderer, and the
     * injected paper-chat action.
     */
    const EMPTY_LIST = []
    const fileTitle = (name) => name.split('/').pop().replace(/\.(pdf|md)$/i, '')
    const pathParts = (name) => name.split('/').slice(0, -1)
    const SPLIT_MIN = 670
    const splitBounds = (width) => ({
      min: Math.max(0.2, 310 / width),
      max: Math.min(0.8, (width - 327) / width),
    })

    function PaperPanel(props) {
      const t = props.t
      const [state, setState] = useState(null)
      const [note, setNote] = useState(null)
      const [selected, setSelected] = useState(null)
      const [section, setSection] = useState('papers')
      const [query, setQuery] = useState('')
      const [results, setResults] = useState(undefined)
      const [collapsed, setCollapsed] = useState({})
      const [error, setError] = useState(null)
      const [toast, setToast] = useState(null)
      const [busy, setBusy] = useState(false)
      const [syncing, setSyncing] = useState(false)
      const [pane, setPane] = useState('chat')
      const [retained, setRetained] = useState(null)
      const [study, setStudy] = useState(null)
      const [treeCollapsed, setTreeCollapsed] = useState(false)
      const [mobileView, setMobileView] = useState('library')
      const [layout, setLayout] = useState('split')
      const [pdfRatio, setPdfRatio] = useState(0.56)
      const [readerWidth, setReaderWidth] = useState(null)
      const [showSources, setShowSources] = useState(null)
      const [chatBusy, setChatBusy] = useState(false)
      const chatLock = useRef(false)
      const mutationLock = useRef(false)
      const splitRef = useRef(null)
      const readerRef = useRef(null)
      const bodyRef = useRef(null)
      const librarySearchRef = useRef(null)
      const [dialog, setDialog] = useState(null)
      const [menu, setMenu] = useState(null)

      useLayoutEffect(() => {
        const reader = readerRef.current
        const observer = new ResizeObserver(() => { setReaderWidth(reader.clientWidth) })
        observer.observe(reader)
        return () => { observer.disconnect() }
      }, [])

      const canSplit = readerWidth === null || readerWidth >= SPLIT_MIN
      const shownLayout = !canSplit && layout === 'split' ? 'document' : layout
      const { min: minRatio, max: maxRatio } = splitBounds(Math.max(SPLIT_MIN, readerWidth ?? SPLIT_MIN))
      const dividerRatio = Math.min(maxRatio, Math.max(minRatio, pdfRatio))

      /**
       * Drag the PDF/chat divider: pointer capture keeps the drag alive over
       * the PDF iframe, and the ratio clamps to a readable 20–80% band.
       */
      const startResize = (event) => {
        const container = splitRef.current
        if (container === null || event.button !== 0) return
        event.preventDefault()
        const handle = event.currentTarget
        const pointerId = event.pointerId
        handle.dataset.resizing = 'true'
        try { handle.setPointerCapture(pointerId) } catch { /* capture is best-effort */ }
        const onMove = (moveEvent) => {
          if (moveEvent.pointerId !== pointerId) return
          const rect = container.getBoundingClientRect()
          if (rect.width === 0) return
          const ratio = (moveEvent.clientX - rect.left) / rect.width
          const { min, max } = splitBounds(rect.width)
          setPdfRatio(Math.min(max, Math.max(min, ratio)))
        }
        const onUp = (upEvent) => {
          if (upEvent.pointerId !== pointerId) return
          delete handle.dataset.resizing
          handle.removeEventListener('pointermove', onMove)
          for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) handle.removeEventListener(type, onUp)
        }
        handle.addEventListener('pointermove', onMove)
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) handle.addEventListener(type, onUp)
      }

      /** Load the library snapshot. */
      const refresh = useCallback(async () => {
        try {
          const next = await apiGet('/state')
          setState(next)
          setError(null)
        } catch (loadError) {
          setError(loadError.message)
        }
      }, [])

      useEffect(() => { void refresh() }, [refresh])

      useEffect(() => {
        if (toast === null) return undefined
        const timer = setTimeout(() => { setToast(null) }, 3200)
        return () => { clearTimeout(timer) }
      }, [toast])

      const workspace = state?.workspace
      const searchTerm = query.trim().toLowerCase()
      useEffect(() => {
        if (section !== 'notes' || !searchTerm || !workspace) return undefined
        let currentSearch = true
        const timer = setTimeout(() => {
          apiGet(`/search?q=${encodeURIComponent(searchTerm)}`)
            .then((value) => { if (currentSearch) setResults({ term: searchTerm, workspace, items: value.results }) })
            .catch(() => { if (currentSearch) setResults({ term: searchTerm, workspace, items: [], failed: true }) })
        }, 280)
        return () => { currentSearch = false; clearTimeout(timer) }
      }, [searchTerm, section, workspace, state])

      // The selected paper's dedicated chat session: retain a reference while
      // the paper stays selected, so the embedded conversation binds exactly
      // that session (and the sidebar's current selection never changes it).
      const selectedPaper = selected?.kind === 'paper' ? selected.name : null
      const selectedTopic = selected?.kind === 'study' ? selected.topic : null
      // One chat binding per surface: a paper's dedicated session, or a
      // survey topic's session under the "survey:<topic>" mapping key.
      const chatKey = selectedPaper !== null
        ? selectedPaper
        : selectedTopic !== null ? `survey:${selectedTopic}` : null
      const chatSessionId = chatKey === null ? null : (state?.chatSessions?.[chatKey] ?? null)
      const sessionRef = retained?.id === chatSessionId ? retained.reference : undefined
      useEffect(() => {
        if (chatSessionId === null || props.sessions === undefined) {
          setRetained(null)
          return undefined
        }
        let alive = true
        let reference
        try {
          reference = props.sessions.retain(chatSessionId, { source: 'paperChat' })
        } catch {
          setRetained(null)
          return undefined
        }
        setRetained({ id: chatSessionId, reference })
        // A session the Host no longer has (archived-away or deleted) drops
        // back to the "no conversation yet" placeholder.
        void reference.ready.then(
          () => {},
          () => { if (alive) setRetained(null) },
        )
        return () => {
          alive = false
          reference.release()
        }
      }, [chatSessionId, props.sessions])

      // The study view's markdown: the selected file, else the topic's hub
      // (README), else the topic's first file, else a pending placeholder.
      const studiesFiles = state?.studies ?? EMPTY_LIST
      const studyFile = selectedTopic === null ? null : selected.file
        ?? studiesFiles.find((entry) => entry.name === `${selectedTopic}/README.md`)?.name
        ?? studiesFiles.find((entry) => entry.name.startsWith(`${selectedTopic}/`))?.name
        ?? null
      useEffect(() => {
        if (studyFile === null) return undefined
        let alive = true
        apiGet(`/study?path=${encodeURIComponent(studyFile)}`)
          .then((value) => { if (alive) setStudy({ target: studyFile, workspace, content: value.content }) })
          .catch(() => { if (alive) setStudy({ target: studyFile, workspace, failed: true }) })
        return () => { alive = false }
      }, [studyFile, studiesFiles, workspace])

      const showChat = useCallback(() => {
        setMobileView('reader')
        setPane('chat')
        setLayout((current) => current === 'split' && (readerRef.current?.clientWidth ?? 0) >= SPLIT_MIN
          ? 'split' : 'companion')
      }, [])

      /**
       * Start (or continue) this paper's dedicated conversation: create a
       * session in the paper-library workspace when none exists, prefill its
       * draft, persist the mapping, and let the retention effect bind the
       * chat. The library path is registered as one DSH workspace (the create
       * call is idempotent), so the agent's sandbox covers every paper, note,
       * and cached extraction.
       * @param kind - 'ask' (question invitation), 'read' (close-read note),
       *   or 'deep' (paper-study narrative note).
       */
      const startPaperChat = useCallback(async (kind) => {
        if (selectedPaper === null || props.sessions === undefined || state === null || chatLock.current) return
        showChat()
        chatLock.current = true
        setChatBusy(true)
        const paper = selectedPaper
        const existing = state.chatSessions?.[paper]
        const promptKey = kind === 'read' ? 'readDraftPrompt' : kind === 'deep' ? 'deepDraftPrompt' : 'askDraftPrompt'
        try {
          if (existing === undefined) {
            let workspaceId
            if (props.workspaces !== undefined) {
              const workspace = await props.workspaces.create({ path: state.workspace })
              workspaceId = workspace.workspaceId
            }
            const sessionId = await props.sessions.create(
              workspaceId === undefined ? { cwd: state.workspace } : { workspaceId },
            )
            if (props.conversation !== undefined) {
              await props.sessions.using(sessionId, { source: 'paperChat' }, (reference) => {
                props.conversation.input.requestDraftInitialization(reference.binding, {
                  prompt: t(promptKey).replace('{paper}', paper),
                })
                return Promise.resolve()
              })
            }
            const saved = await apiPost('/chat-session', { paper, sessionId })
            setState((current) => ({
              ...current,
              chatSessions: { ...(current?.chatSessions ?? {}), [paper]: saved.sessionId },
            }))
            setToast(t('chatStarted'))
          } else if ((kind === 'read' || kind === 'deep') && props.conversation !== undefined) {
            // An existing conversation: append the instruction as new draft
            // paragraphs, never replacing typed text.
            await props.sessions.using(existing, { source: 'paperChat' }, (reference) => {
              props.conversation.input.requestDraftInitialization(reference.binding, {
                prompt: t(promptKey).replace('{paper}', paper),
                whenDraftExists: 'append',
              })
              return Promise.resolve()
            })
          }
          setError(null)
        } catch (chatError) {
          setError(`${t('operationFailed')}: ${chatError.message}`)
        } finally {
          chatLock.current = false
          setChatBusy(false)
        }
      }, [selectedPaper, state, props.sessions, props.conversation, props.workspaces, showChat, t])

      /**
       * Start a field-survey conversation for one topic: a dedicated session
       * in the separate deep-research workspace (one folder under the paper
       * library holding every survey conversation, apart from paper chats),
       * mapped under "survey:<topic>" and prefilled with the survey
       * instruction; the study view binds it and shows the hub once output
       * appears.
       * @param topic - survey topic; also the studies/ directory name.
       */
      const startSurvey = useCallback(async (topic) => {
        const name = String(topic ?? '').trim().replace(/[<>:"/\\|?*]+/g, ' ').trim()
        if (name.length === 0 || props.sessions === undefined || state === null || chatLock.current) return
        const key = `survey:${name}`
        chatLock.current = true
        setChatBusy(true)
        setPane('chat')
        setLayout('split')
        setMobileView('reader')
        setSection('studies')
        setQuery('')
        setCollapsed((current) => ({ ...current, [`st:${name}`]: false }))
        setSelected({ kind: 'study', topic: name, file: null })
        try {
          const existing = state.chatSessions?.[key]
          if (existing === undefined) {
            let workspaceId
            if (props.workspaces !== undefined) {
              // Survey conversations live together in their own workspace
              // directory, so the sidebar groups them apart from paper chats.
              const researchWorkspace = await props.workspaces.create({ path: `${state.workspace}/deep-research` })
              workspaceId = researchWorkspace.workspaceId
            }
            const sessionId = await props.sessions.create(
              workspaceId === undefined ? { cwd: `${state.workspace}/deep-research` } : { workspaceId },
            )
            if (props.conversation !== undefined) {
              await props.sessions.using(sessionId, { source: 'paperChat' }, (reference) => {
                props.conversation.input.requestDraftInitialization(reference.binding, {
                  prompt: t('surveyDraftPrompt').replaceAll('{topic}', name),
                })
                return Promise.resolve()
              })
            }
            const saved = await apiPost('/chat-session', { paper: key, sessionId })
            setState((current) => ({
              ...current,
              chatSessions: { ...(current?.chatSessions ?? {}), [key]: saved.sessionId },
            }))
            setToast(t('surveyStarted'))
            // Jump into the survey conversation: the sidebar then groups it
            // under the deep-research workspace, where sessions are switchable.
            props.uiWorkspace?.openSession(sessionId)
          } else {
            props.uiWorkspace?.openSession(existing)
          }
          setError(null)
        } catch (surveyError) {
          setError(`${t('operationFailed')}: ${surveyError.message}`)
        } finally {
          chatLock.current = false
          setChatBusy(false)
        }
      }, [state, props.sessions, props.conversation, props.workspaces, props.uiWorkspace, t])

      /** Run one mutating operation, toast its outcome, refresh. */
      const run = useCallback(async (label, task, { reload = true } = {}) => {
        if (mutationLock.current) return undefined
        mutationLock.current = true
        setBusy(true)
        setError(null)
        try {
          const value = await task()
          setToast(typeof label === 'function' ? label(value) : label)
          setError(null)
          if (reload) await refresh()
          return value
        } catch (taskError) {
          setError(`${t('operationFailed')}: ${taskError.message}`)
          return undefined
        } finally {
          mutationLock.current = false
          setBusy(false)
        }
      }, [refresh, t])

      const open = (entry) => {
        setSelected(entry)
        setMobileView('reader')
      }

      const papers = state?.papers ?? EMPTY_LIST
      const notes = state?.notes ?? EMPTY_LIST
      const folders = state?.folders ?? EMPTY_LIST
      const paper = selectedPaper === null ? null : papers.find((entry) => entry.name === selectedPaper)
      const noteTarget = selected?.kind === 'note' ? selected.name : paper?.hasNote ? paper.name : null
      useEffect(() => {
        if (noteTarget === null) return undefined
        let alive = true
        apiGet(`/note?name=${encodeURIComponent(noteTarget)}`)
          .then((value) => { if (alive) setNote({ target: noteTarget, workspace, content: value.content }) })
          .catch(() => { if (alive) setNote({ target: noteTarget, workspace, failed: true }) })
        return () => { alive = false }
      }, [noteTarget, papers, notes, workspace])
      const byFolder = useMemo(() => {
        const map = new Map()
        for (const paper of papers) {
          const list = map.get(paper.folder) ?? []
          list.push(paper)
          map.set(paper.folder, list)
        }
        return map
      }, [papers])

      /** Child folders of one folder path. */
      const childFolders = useCallback((folder) => {
        const depth = folder === '' ? 0 : folder.split('/').length
        const prefix = folder === '' ? '' : `${folder}/`
        return folders.filter((name) => name.startsWith(prefix) && name.split('/').length === depth + 1)
      }, [folders])

      const toggle = (key) => {
        setCollapsed((current) => ({ ...current, [key]: !(current[key] ?? true) }))
      }

      const openDialog = (next) => {
        setError(null)
        setDialog(next)
      }

      const triggerMenu = (event, kind, name) => {
        setMenu({ anchor: event.currentTarget, kind, name })
      }

      const menuActions = () => {
        if (menu === null) return null
        const { anchor, kind, name } = menu
        const close = (restore = true) => {
          setMenu(null)
          if (restore && anchor.isConnected) anchor.focus()
        }
        const item = (label, action, { disabled = false, danger = false } = {}) =>
          h('button', {
            key: label, type: 'button', disabled,
            className: 'plw-menu-item plw-library-control' + (danger ? ' plw-menu-danger' : ''),
            onClick: () => { close(); action() },
          }, label)
        let label = t('moreActions')
        let actions
        if (kind === 'library') {
          label = t('librarySettings')
          actions = [
            gitStatus(),
            item(syncing ? t('syncing') : t('sync'), syncLibrary, { disabled: busy || syncing || chatBusy || !workspace }),
            item(t('manageSources'), () => { setShowSources(true) }),
            item(t('setWorkspace'), () => { openDialog({ type: 'workspace', value: workspace ?? '' }) }, { disabled: busy || chatBusy }),
          ]
        } else if (kind === 'study-actions') {
          label = t('studyActions')
          actions = [
            item(t('readPaper'), () => { void startPaperChat('read') }),
            item(t('deepRead'), () => { void startPaperChat('deep') }),
          ]
        } else {
          const displayName = kind === 'paper' ? fileTitle(name) : name.split('/').pop()
          actions = [
            item(t('reveal'), () => { void run(t('done'), () => apiPost('/reveal', { target: name }), { reload: false }) }, { disabled: busy }),
            item(t('rename'), () => { openDialog({ type: 'rename', kind, from: name, value: displayName }) }, { disabled: busy || chatBusy }),
            kind === 'paper'
              ? item(t('move'), () => { openDialog({ type: 'move', paper: name, folder: pathParts(name).join('/') }) }, { disabled: busy || chatBusy })
              : null,
            item(t('remove'), () => { openDialog({ type: 'delete', target: name, label: displayName }) }, { danger: true, disabled: busy || chatBusy }),
          ]
        }
        return h(Popup, { anchor, label, onClose: close }, actions)
      }

      const matches = (name) => name.toLowerCase().includes(searchTerm)

      const paperRow = (entry, level = 0, showPath = false) => h(LibraryRow, {
        key: entry.name, title: fileTitle(entry.name), tooltip: entry.name, level, icon: h(DocGlyph),
        meta: showPath ? pathParts(entry.name).join(' / ') : null,
        active: selectedPaper === entry.name, note: entry.hasNote ? t('noteBadge') : null,
        onClick: () => { open({ kind: 'paper', name: entry.name }) },
        onMore: (event) => { triggerMenu(event, 'paper', entry.name) }, moreLabel: t('moreActions'),
      })

      const folderRow = (folder, level, expands = false) => h(LibraryRow, {
        title: folder.split('/').pop(), tooltip: folder, level,
        icon: h(FolderGlyph, { open: expands }),
        expanded: !searchTerm ? expands : undefined,
        onClick: () => {
          if (!searchTerm) { toggle(folder); return }
          setCollapsed((current) => {
            const next = { ...current }
            const parts = folder.split('/')
            for (let index = 1; index <= parts.length; index += 1) {
              next[parts.slice(0, index).join('/')] = false
            }
            return next
          })
          setQuery('')
        },
        onMore: (event) => { triggerMenu(event, 'folder', folder) }, moreLabel: t('moreActions'),
      })

      const folderRows = (folder, level = 0) => {
        const expanded = !(collapsed[folder] ?? true)
        return h('div', { key: 'f:' + folder },
          folderRow(folder, level, expanded),
          expanded ? h(React.Fragment, null,
            childFolders(folder).map((name) => folderRows(name, level + 1)),
            (byFolder.get(folder) ?? EMPTY_LIST).map((entry) => paperRow(entry, level + 1))) : null)
      }

      const topicFiles = useMemo(() => {
        const topics = new Map()
        for (const entry of studiesFiles) {
          const [topic] = entry.name.split('/')
          if (!topics.has(topic)) topics.set(topic, [])
          topics.get(topic).push(entry)
        }
        for (const key of Object.keys(state?.chatSessions ?? {})) {
          if (!key.startsWith('survey:')) continue
          const topic = key.slice('survey:'.length)
          if (!topics.has(topic)) topics.set(topic, [])
        }
        return topics
      }, [studiesFiles, state?.chatSessions])
      const surveyTopics = [...topicFiles.keys()].sort((a, b) => a.localeCompare(b, 'en'))

      const noteRow = (entry) => h(LibraryRow, {
        key: entry.name, title: fileTitle(entry.name), tooltip: entry.name, icon: h(NoteGlyph),
        meta: entry.snippet ?? pathParts(entry.name).join(' / '),
        active: selected?.kind === 'note' && selected.name === entry.name,
        onClick: () => { open({ kind: 'note', name: entry.name }) },
      })

      const surveyRows = (topic) => {
        const files = topicFiles.get(topic)
        const matching = searchTerm ? files.filter((entry) => matches(entry.name)) : files
        if (searchTerm && !matches(topic) && matching.length === 0) return null
        const key = 'st:' + topic
        const expanded = Boolean(searchTerm) || !(collapsed[key] ?? true)
        const entries = matching.filter((entry) => entry.name !== topic + '/README.md')
        return h('div', { key },
          h(LibraryRow, {
            title: topic, tooltip: 'studies/' + topic, icon: h(SurveyGlyph),
            active: selectedTopic === topic && selected.file === null,
            expanded: entries.length && !searchTerm ? expanded : undefined,
            toggle: entries.length === 0 || searchTerm ? undefined : () => { toggle(key) },
            toggleLabel: t(expanded ? 'collapseTopic' : 'expandTopic'),
            onClick: () => { open({ kind: 'study', topic, file: null }) },
          }),
          expanded ? entries.map((entry) => h(LibraryRow, {
            key: entry.name, title: fileTitle(entry.name), tooltip: entry.name, icon: h(NoteGlyph), level: 1,
            active: selected?.file === entry.name,
            onClick: () => { open({ kind: 'study', topic, file: entry.name }) },
          })) : null)
      }

      const sidebarList = () => {
        const label = (value, key = value) => h('div', { className: 'plw-side-empty', role: 'status', key }, t(value))
        if (state === null) return label(error ? 'operationFailed' : 'loading')
        if (!workspace) return null
        if (section === 'papers') {
          if (!searchTerm) return papers.length || folders.length
            ? [...childFolders('').map((name) => folderRows(name)), ...(byFolder.get('') ?? EMPTY_LIST).map((entry) => paperRow(entry))]
            : label('emptyLibrary')
          const rows = [
            ...folders.filter(matches).map((folder) => h('div', { key: folder }, folderRow(folder, 0))),
            ...papers.filter((entry) => matches(entry.name)).map((entry) => paperRow(entry, 0, true)),
          ]
          return rows.length ? rows : label('noMatches')
        }
        if (section === 'notes') {
          if (!searchTerm) return notes.length ? notes.map(noteRow) : label('emptyNotes')
          const result = results?.term === searchTerm && results.workspace === workspace ? results : undefined
          const matchesByName = new Map(notes.filter((entry) => matches(entry.name)).map((entry) => [entry.name, entry]))
          for (const entry of result?.items ?? EMPTY_LIST) matchesByName.set(entry.name, entry)
          const rows = [...matchesByName.values()].map(noteRow)
          if (!result) rows.push(label('loading'))
          else if (result.failed) rows.push(label('operationFailed'))
          else if (rows.length === 0) rows.push(label('noMatches'))
          return rows
        }
        const rows = surveyTopics.map(surveyRows).filter(Boolean)
        return rows.length ? rows : label(searchTerm ? 'noMatches' : 'emptyStudies')
      }

      const button = (label, onClick, { primary = false, disabled = false, glyph, popup = false } = {}) =>
        h('button', {
          type: 'button', className: 'plw-btn plw-library-control' + (primary ? ' plw-btn-primary' : ''),
          onClick, disabled, 'aria-haspopup': popup ? 'dialog' : undefined,
        }, glyph ? h(Glyph, { name: glyph, size: 14 }) : null, label,
        popup ? h('span', { 'aria-hidden': true, className: 'plw-down' }, h(ChevronGlyph, { open: true })) : null)

      const empty = (title, hint, action, icon) => h('div', { className: 'plw-empty', role: action ? undefined : 'status' },
        icon ? h('span', { className: 'plw-mark' }, h(icon, { size: 23 })) : null,
        h('div', { className: 'plw-empty-title' }, t(title)),
        hint ? h('div', null, t(hint)) : null,
        action ?? null)

      const markdown = (content, metadataLabel) => h('div', { className: 'plw-note' },
        h('div', { className: 'plw-notebody' }, h(MarkdownView, { content, metadataLabel })))

      const fileView = (load, target, noteMetadata) => {
        if (load?.target !== target || load.workspace !== workspace) return empty('loading')
        if (load.failed) return empty('missingEntry')
        return markdown(load.content, noteMetadata ? t('noteMetadata') : undefined)
      }

      const readerHeader = (title, breadcrumb, controls, more) => h('header', { className: 'plw-paperhead' },
        h('div', { className: 'plw-crumb', title: breadcrumb }, breadcrumb),
        h('div', { className: 'plw-paperline' },
          h('h2', { className: 'plw-papername', title }, title), more ?? null),
        controls ? h('div', { className: 'plw-paperbar' }, controls) : null)

      const ask = () => { void startPaperChat('ask') }
      const newSurvey = () => { openDialog({ type: 'survey', value: '' }) }
      const openWorkspace = () => { openDialog({ type: 'workspace', value: workspace ?? '' }) }

      const viewer = () => {
        if (state === null) return empty(error ? 'operationFailed' : 'loading')
        if (!workspace) return empty('noWorkspaceTitle', 'noWorkspaceHint', button(t('setWorkspace'), openWorkspace, { primary: true }), PanelIcon)
        if (selected === null) return empty('startReading', 'startReadingHint', null, PanelIcon)
        if (selected.kind === 'note') {
          return h(React.Fragment, null,
            readerHeader(fileTitle(selected.name), [t('notesTab'), ...pathParts(selected.name)].join(' / ')),
            h('div', { className: 'plw-scroll', key: selected.name }, fileView(note, noteTarget, true)))
        }

        const isStudy = selected.kind === 'study'
        const title = isStudy ? (selected.file === null ? selected.topic : fileTitle(selected.file)) : fileTitle(selected.name)
        const breadcrumb = (isStudy
          ? [t('studiesSection'), ...(selected.file === null ? [] : pathParts(selected.file))]
          : [t('papersTab'), ...pathParts(selected.name)]).join(' / ')
        const hasPaper = isStudy || Boolean(paper)
        const startTopic = () => { void startSurvey(selected.topic) }
        const chatAction = isStudy
          ? button(chatSessionId === null ? t('startSurvey') : t('openInChat'),
            chatSessionId === null ? startTopic : () => { props.uiWorkspace?.openSession(chatSessionId) },
            { disabled: chatBusy, primary: true })
          : button(t('askAction'), ask, { disabled: chatBusy || !hasPaper, primary: true })
        const viewOptions = [
          { id: 'document', text: isStudy ? t('documentPane') : 'PDF' },
          { id: 'split', text: t('splitView'), className: 'plw-split-choice' },
          { id: 'chat', text: t('chatPane') },
          ...(isStudy ? [] : [{ id: 'note', text: t('notePane') }]),
        ]
        const activePane = isStudy ? 'chat' : pane
        const changeView = (next) => {
          if (next === 'note' || next === 'chat') {
            setPane(next)
            setLayout('companion')
          } else {
            setLayout(next)
          }
        }
        const controls = [
          h(Segments, { key: 'layout', label: t('layoutLabel'), options: viewOptions,
            value: shownLayout === 'companion' ? activePane : shownLayout, onChange: changeView }),
          h('span', { key: 'space', className: 'plw-spacer' }),
          h(React.Fragment, { key: 'chat' }, chatAction),
          isStudy ? null : h(React.Fragment, { key: 'study' },
            button(t('studyActions'), (event) => { triggerMenu(event, 'study-actions') }, { popup: true, disabled: chatBusy || !hasPaper })),
        ]
        const splitStyle = { '--plw-ratio': (dividerRatio * 100) + '%' }
        const chatBody = sessionRef !== undefined
          ? h('div', { className: 'plw-chatbody' },
            h(props.SessionProvider, { session: sessionRef, key: chatSessionId }, props.renderSlot('paper.chat', {})))
          : h('div', { className: 'plw-scroll' }, isStudy
            ? empty('surveyChatTitle')
            : empty('noPaperChatTitle', 'noPaperChatHint'))
        const noteBody = noteTarget === null
          ? empty('noNoteTitle', null, button(t('readPaper'), () => { void startPaperChat('read') }, { disabled: chatBusy }))
          : fileView(note, noteTarget, true)
        return h(React.Fragment, null,
          readerHeader(title, breadcrumb, hasPaper ? controls : null, isStudy || !hasPaper ? null
            : h(IconButton, { label: t('moreActions'), 'aria-haspopup': 'dialog',
              onClick: (event) => { triggerMenu(event, 'paper', selected.name) },
            }, h(MoreGlyph, null))),
          hasPaper ? h('div', { className: 'plw-split', 'data-layout': shownLayout, style: splitStyle, ref: splitRef },
            h('section', { className: 'plw-pdfpane', 'aria-label': isStudy ? t('documentPane') : 'PDF' },
              isStudy ? h('div', { className: 'plw-scroll', key: studyFile ?? selectedTopic },
                studyFile === null ? empty('noStudyFile') : fileView(study, studyFile))
                : h('iframe', { key: selectedPaper, src: 'paper-library/pdf?name=' + encodeURIComponent(selectedPaper), title: selected.name })),
            h('div', {
              className: 'plw-divider', role: 'separator', tabIndex: 0, 'aria-orientation': 'vertical',
              'aria-label': t('resizeDivider'), 'aria-valuemin': Math.round(minRatio * 100),
              'aria-valuemax': Math.round(maxRatio * 100), 'aria-valuenow': Math.round(dividerRatio * 100),
              onPointerDown: startResize, onDoubleClick: () => { setPdfRatio(0.56) },
              onKeyDown: (event) => {
                if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
                event.preventDefault()
                const next = dividerRatio + (event.key === 'ArrowLeft' ? -0.04 : 0.04)
                setPdfRatio(Math.min(maxRatio, Math.max(minRatio, next)))
              },
            }),
            h('section', { className: 'plw-notepane', 'aria-label': isStudy ? t('chatPane') : t('layoutLabel') },
              h('div', { className: 'plw-panebar' }, isStudy ? t('chatPane') :
                h(Segments, { label: t('chatPane') + ' / ' + t('notePane'), options: viewOptions.slice(2), value: activePane, onChange: setPane })),
              h('div', { className: 'plw-companion', hidden: activePane !== 'chat' }, chatBody),
              isStudy ? null : h('div', { className: 'plw-companion', hidden: activePane !== 'note' },
                h('div', { className: 'plw-scroll', key: selectedPaper }, noteBody))))
            : empty('missingEntry'))
      }

      const updatePath = (from, to, prefix = false) => {
        setSelected((current) => {
          if (current?.kind !== 'paper') return current
          if (current.name === from) return to === null ? null : { ...current, name: to }
          if (!prefix || !current.name.startsWith(from + '/')) return current
          return to === null ? null : { ...current, name: to + current.name.slice(from.length) }
        })
        if (to !== null) {
          const parts = pathParts(to)
          setCollapsed((current) => {
            const next = { ...current }
            for (let index = 1; index <= parts.length; index += 1) next[parts.slice(0, index).join('/')] = false
            if (prefix) next[to] = current[from] ?? true
            return next
          })
        }
      }

      const dialogView = () => {
        if (dialog === null) return null
        const close = () => { if (!mutationLock.current) setDialog(null) }
        const complete = async (label, route, data, onSuccess) => {
          const value = await run(label, () => apiPost(route, data))
          if (value === undefined) return
          onSuccess?.(value)
          setDialog(null)
        }
        const field = (key, label, placeholder) => h(Field, {
          label: t(label), value: dialog[key] ?? '', placeholder,
          onChange: (value) => { setDialog({ ...dialog, [key]: value }) },
        })
        const modal = (title, fields, label, submit, valid = true, danger = false) =>
          h(Modal, { title, onClose: close, error, busy }, fields,
            h('div', { className: 'plw-modal-actions' },
              button(t('cancel'), close, { disabled: busy }),
              h('button', {
                type: 'button', className: 'plw-btn plw-library-control ' + (danger ? 'plw-btn-danger' : 'plw-btn-primary'),
                disabled: busy || chatBusy || !valid, 'data-submit': true, onClick: submit,
              }, busy ? t('loading') : label)))

        const value = dialog.value?.trim()
        switch (dialog.type) {
          case 'rename': {
            const to = dialog.kind === 'paper' && value && !/\.pdf$/i.test(value) ? value + '.pdf' : value
            return modal(t('renameTitle'), field('value', 'newName'), t('save'),
              () => { void complete((result) => t('renamedTo') + ' ' + result.name, '/rename', { from: dialog.from, to },
                (result) => { updatePath(dialog.from, result.name, dialog.kind === 'folder') }) }, Boolean(value))
          }
          case 'move':
            return modal(t('moveTo'),
              h('label', { className: 'plw-field' }, h('span', null, t('targetFolder')),
                h('select', {
                  className: 'plw-select', value: dialog.folder,
                  onChange: (event) => { setDialog({ ...dialog, folder: event.target.value }) },
                }, ['', ...folders].map((folder) => h('option', { key: folder, value: folder }, folder || t('moveToRoot'))))),
              t('moveTo'), () => {
                void complete((result) => t('movedTo') + ' ' + result.name, '/move', { paper: dialog.paper, folder: dialog.folder },
                  (result) => { updatePath(dialog.paper, result.name) })
              }, dialog.folder !== pathParts(dialog.paper).join('/'))
          case 'delete':
            return modal(t('deleteTitle') + ' · ' + dialog.label, h('p', null, t('deleteConfirm')), t('remove'),
              () => { void complete(t('deleted'), '/delete', { target: dialog.target }, () => { updatePath(dialog.target, null, true) }) },
              true, true)
          case 'survey':
            return modal(t('createSurvey'), h('label', { className: 'plw-field' },
              h('span', null, t('surveyTopic')),
              h('textarea', {
                className: 'plw-input', rows: 3, value: dialog.value ?? '', placeholder: t('surveyPlaceholder'),
                onChange: (event) => { setDialog({ ...dialog, value: event.target.value }) },
              })), t('startSurvey'),
              () => { close(); void startSurvey(value) }, Boolean(value?.replace(/[<>:"/\\|?*]/g, '').trim()))
          case 'folder':
            return modal(t('newFolder'), field('value', 'folderName'), t('save'),
              () => { void complete(t('done'), '/create-folder', { folder: value }) }, Boolean(value))
          case 'download': {
            const url = dialog.url?.trim()
            return modal(t('downloadPaper'), h(React.Fragment, null,
              field('url', 'downloadUrl', 'https://arxiv.org/abs/2401.12345'),
              field('folder', 'targetFolder'),
              field('filename', 'fileName')), t('downloadPaper'),
              () => { void complete((result) => t(result.status === 'exists' ? 'exists' : 'downloaded') + ' · ' + result.name,
                '/download', { url, folder: dialog.folder ?? '', filename: dialog.filename ?? '' }) }, Boolean(url))
          }
          case 'workspace':
            return modal(t('setWorkspace'), h(React.Fragment, null,
              field('value', 'workspacePath'),
              h('p', { className: 'plw-side-count' }, t('noWorkspaceHint'))), t('save'),
              () => { void complete(t('saved'), '/set-workspace', { path: value }, () => {
                setSelected(null); setQuery(''); setCollapsed({}); setMobileView('library'); setSection('papers')
              }) }, Boolean(value))
          default:
            return null
        }
      }

      const gitStatus = () => {
        const git = state?.git
        if (!workspace || !git) return null
        return h('div', { className: 'plw-menu-info', key: 'git' },
          h('div', { className: 'plw-chip' + (git.dirty ? ' plw-chip-dirty' : git.initialized ? ' plw-chip-ok' : ''),
            title: git.initialized ? [git.branch, git.lastCommit, git.remote].join('\n') : t('gitNone'),
          }, h('span', { className: 'plw-dot' }), git.initialized
            ? (git.branch || '-') + (git.dirty ? ' · ' + git.changes + ' ' + t('changeCount') : '') : t('gitNone')))
      }

      const syncLibrary = () => {
        setSyncing(true)
        void run(t('done'), async () => {
          const result = await apiPost('/git-sync', {})
          if (!result.ok) {
            const failures = result.logs?.filter((log) => !log.ok).map((log) => log.err || log.out || log.cmd)
            throw new Error(failures?.join('\n') || t('sync'))
          }
          return result
        }).finally(() => { setSyncing(false) })
      }

      const sectionOptions = [
        { id: 'papers', text: t('papersTab') },
        { id: 'notes', text: t('notesTab') },
        { id: 'studies', text: t('studiesSection') },
      ]
      const workspaceName = workspace?.split(/[\\/]/).filter(Boolean).pop()
      const searchLabel = t(section === 'notes' ? 'findNotes' : section === 'studies' ? 'findStudies' : 'findPapers')
      const toggleLibrary = () => {
        if ((bodyRef.current?.clientWidth ?? 0) < 600) {
          setTreeCollapsed(false)
          setMobileView((current) => current === 'library' && !treeCollapsed ? 'reader' : 'library')
        } else {
          setTreeCollapsed(!treeCollapsed)
        }
      }

      return h('div', { className: 'plw-root' },
        h('header', { className: 'plw-header' },
          showSources ? null : h(IconButton, { label: t('librarySections'), glyph: 'library', onClick: toggleLibrary }),
          h('div', { className: 'plw-heading' },
            h('span', { className: 'plw-mark' }, h(showSources ? NoteGlyph : PanelIcon, { size: 20 })),
            h('div', { className: 'plw-heading-copy' },
              h('h1', { className: 'plw-title' }, t(showSources ? 'manageSources' : 'panel')),
              workspaceName ? h('span', { className: 'plw-ws', title: workspace }, workspaceName) : null)),
          h('div', { className: 'plw-header-actions' }, showSources
            ? button(t('backToLibrary'), () => { setShowSources(false) })
            : h(React.Fragment, null,
              button(t('downloadPaper'), () => { openDialog({ type: 'download' }) }, { primary: true, disabled: busy || !workspace, glyph: 'download' }),
              h(IconButton, { label: t('refresh'), glyph: 'refresh', disabled: busy || chatBusy, onClick: () => { void refresh() } }),
              h(IconButton, { label: t('librarySettings'), onClick: (event) => { triggerMenu(event, 'library') },
                'aria-haspopup': 'dialog' }, h(MoreGlyph, { size: 17 }))))),
        error === null || dialog !== null ? null : h('div', { className: 'plw-error', role: 'alert' }, error),
        showSources === null ? null : h(SourcesPage, { t, hidden: !showSources, notify: setToast }),
        h('div', { className: 'plw-body', hidden: Boolean(showSources), ref: bodyRef, 'data-mobile': mobileView },
          h('aside', { className: 'plw-side', 'aria-label': t('librarySections'), hidden: treeCollapsed },
            h('div', { className: 'plw-side-controls' },
              h(Segments, { label: t('librarySections'), options: sectionOptions, value: section,
                onChange: (next) => { if (next !== section) { setSection(next); setQuery('') } } }),
              h('div', { className: 'plw-search' },
                h(Glyph, { name: 'search', size: 14 }),
                h('input', { ref: librarySearchRef, value: query, 'aria-label': searchLabel, placeholder: searchLabel,
                  onChange: (event) => { setQuery(event.target.value) },
                  onKeyDown: (event) => {
                    if (event.key === 'Escape' && !event.nativeEvent.isComposing && query) { event.stopPropagation(); setQuery('') }
                  },
                }),
                query ? h(IconButton, { label: t('clearSearch'), glyph: 'clear',
                  onClick: () => { setQuery(''); librarySearchRef.current?.focus() },
                }) : null),
              h('div', { className: 'plw-side-actions' },
                h('span', { className: 'plw-side-count' },
                  section === 'papers' ? papers.length + ' ' + t('papers')
                    : section === 'notes' ? notes.length + ' ' + t('notes') : surveyTopics.length + ' · ' + t('studiesSection')),
                section === 'papers'
                  ? button(t('newFolder'), () => { openDialog({ type: 'folder', value: '' }) }, { disabled: busy || !workspace, glyph: 'plus' })
                  : section === 'studies'
                    ? button(t('createSurvey'), newSurvey, { disabled: busy || chatBusy || !workspace, glyph: 'plus' })
                    : null)),
            h('div', { className: 'plw-side-list', key: section }, sidebarList())),
          h('main', { className: 'plw-main', ref: readerRef }, viewer())),
        menuActions(),
        dialogView(),
        toast === null ? null : h('div', { className: 'plw-toast plw-toast-ok', role: 'status' }, toast))
    }

    // ── plugin body ──────────────────────────────────────────────────────────

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, DICT), 'paper-library: dictionaries')

        ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
          children: { 'paper.chat': { kind: 'single', scope: 'session' } },
          inject: () => ({
            sessions: ctx.get('sessions'),
            conversation: ctx.get('conversation'),
            workspaces: ctx.get('workspaces'),
            uiWorkspace: ctx.get('uiWorkspace'),
          }),
        }, PaperPanel)), 'paper-library: main panel')
        ctx.effect(() => ctx.slots.inject('paper.chat', () => ctx.slots.register({
          name: 'paper.chat',
          locale: NS,
        }, PaperChatPanel)), 'paper-library: embedded chat')
        ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 45,
          label: () => t('panel'),
          locale: NS,
        }, PanelIcon)), 'paper-library: sidebar entry')
      },
    }
  },
})
