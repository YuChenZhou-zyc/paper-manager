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
    const { useState, useEffect, useMemo, useCallback, useRef } = React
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
        searchPlaceholder: '搜索知识库…',
        downloadPaper: '下载论文',
        downloadUrl: 'arXiv 链接或编号',
        targetFolder: '目标文件夹（可留空）',
        fileName: '保存文件名（可留空）',
        newFolder: '新建文件夹',
        folderName: '文件夹名称（可用 / 分层）',
        rootFolder: '论文库',
        papers: '篇论文',
        notes: '篇笔记',
        noteBadge: '笔记',
        cacheBadge: '已解析',
        preview: '预览 PDF',
        reveal: '在资源管理器中显示',
        rename: '重命名',
        move: '移动到…',
        remove: '删除',
        save: '保存',
        cancel: '取消',
        confirm: '确定',
        ok: '确定',
        renameTitle: '重命名',
        newName: '新名称',
        moveTo: '移动到',
        moveToRoot: '（论文库根目录）',
        deleteTitle: '删除',
        deleteConfirm: '将删除 PDF 或文件夹（笔记会保留），不可恢复。确定删除吗？',
        noWorkspaceTitle: '尚未设置工作区',
        noWorkspaceHint: '选择原有论文管理软件的工作区目录，或新建一个。目录下会自动创建 PDFs、summaries 等子目录。',
        noNoteTitle: '还没有精读笔记',
        noNoteHint: '在 DSH 对话中让 AI 精读这篇论文（AI 会使用 paper_library 工具），笔记将保存到这里。',
        noPaperSelected: '选择左侧的论文查看精读笔记',
        emptyFolder: '空文件夹',
        loading: '加载中…',
        sync: '同步',
        syncing: '同步中…',
        gitNone: '未初始化',
        changeCount: '处改动',
        searchResults: '搜索结果',
        searchEmpty: '没有匹配的笔记',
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
        noteView: '精读笔记',
        showAll: '全部',
        copyPrompt: '让 AI 精读',
        copyPromptDone: '已复制精读指令，粘贴到 DSH 对话即可',
        askAiPrompt: '请精读论文 {paper}：通读全文后，按照我的精读模板生成笔记，并用 paper_library 工具保存。',
        askPaper: '就这篇论文提问',
        readPaper: 'AI 精读',
        chatPane: '对话',
        notePane: '笔记',
        noSessionTitle: '当前没有会话',
        noSessionHint: '点击论文操作栏的「就这篇论文提问」开始一段基于论文的对话。',
        noPaperChatTitle: '这篇论文还没有对话',
        noPaperChatHint: '每篇论文都有专属的独立对话记录：点击下方按钮开始，之后随时在这里继续。',
        chatStarted: '已开始论文对话',
        collapseTree: '折叠论文列表',
        expandTree: '展开论文列表',
        resizeDivider: '拖动调整 PDF 与对话的宽度',
        deepRead: '深度研读',
        newSurvey: '领域调研',
        surveyTopic: '研究方向（可包含种子论文或关注点）',
        surveyPlaceholder: '例如：具身智能领域的 VLA 模型',
        deepDraftPrompt: '请使用 paper-study skill 深度研读论文《{paper}》：先用 paper_library 的 read 获取全文，再按五问体系（领域/评测/方法/缺口/复现）撰写中文叙事笔记（含回顾性评价与来源小节），最后用 save_note 保存到知识库。',
        surveyDraftPrompt: '请使用 paper-study skill 对「{topic}」进行系统性文献调研：按检索策略穷尽式收集候选论文并做强弱分级，先给我候选论文名单等待确认，确认后撰写论文页与综述 hub，并用 paper_library 的 study_write 保存到 studies/{topic}/ 目录。',
        studiesSection: '领域调研',
        studyRunning: '调研进行中',
        noStudyFile: '调研产物尚未生成',
        noStudyFileHint: '调研完成后，综述与论文页会出现在 studies/{topic}/，此处自动展示。',
        surveyChatTitle: '这个方向还没有调研对话',
        surveyChatHint: '点击下方按钮开始（或继续）这个方向的系统性调研。',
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
        inputRequired: '请填写完整',
      },
      en: {
        panel: 'Paper library',
        workspace: 'Workspace',
        setWorkspace: 'Set workspace',
        workspacePath: 'Workspace path (absolute)',
        refresh: 'Refresh',
        searchPlaceholder: 'Search knowledge base…',
        downloadPaper: 'Download paper',
        downloadUrl: 'arXiv URL or id',
        targetFolder: 'Target folder (optional)',
        fileName: 'File name (optional)',
        newFolder: 'New folder',
        folderName: 'Folder name (may use /)',
        rootFolder: 'Library',
        papers: 'papers',
        notes: 'notes',
        noteBadge: 'note',
        cacheBadge: 'parsed',
        preview: 'Preview PDF',
        reveal: 'Reveal in file explorer',
        rename: 'Rename',
        move: 'Move to…',
        remove: 'Delete',
        save: 'Save',
        cancel: 'Cancel',
        confirm: 'Confirm',
        ok: 'OK',
        renameTitle: 'Rename',
        newName: 'New name',
        moveTo: 'Move to',
        moveToRoot: '(library root)',
        deleteTitle: 'Delete',
        deleteConfirm: 'This removes the PDF or folder (notes are kept) and cannot be undone. Delete?',
        noWorkspaceTitle: 'No workspace set',
        noWorkspaceHint: 'Pick the old paper app\'s workspace directory, or create a new one. PDFs and summaries subdirectories are created automatically.',
        noNoteTitle: 'No reading note yet',
        noNoteHint: 'Ask the DSH agent to close-read this paper (it uses the paper_library tool); the note will be saved here.',
        noPaperSelected: 'Select a paper to read its note',
        emptyFolder: 'empty',
        loading: 'Loading…',
        sync: 'Sync',
        syncing: 'Syncing…',
        gitNone: 'not initialized',
        changeCount: 'changes',
        searchResults: 'Search results',
        searchEmpty: 'No matching notes',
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
        noteView: 'Reading note',
        showAll: 'All',
        copyPrompt: 'Ask AI to read',
        copyPromptDone: 'Close-reading request copied; paste it into a DSH conversation',
        askAiPrompt: 'Please close-read the paper {paper}: read the full text, produce a note following my reading template, and save it with the paper_library tool.',
        askPaper: 'Ask about this paper',
        readPaper: 'AI close-read',
        chatPane: 'Chat',
        notePane: 'Note',
        noSessionTitle: 'No session selected',
        noSessionHint: 'Use "Ask about this paper" in the paper\'s action bar to start a paper-based conversation.',
        noPaperChatTitle: 'No conversation for this paper yet',
        noPaperChatHint: 'Each paper keeps its own dedicated conversation: start one below and continue it here anytime.',
        chatStarted: 'Paper conversation started',
        collapseTree: 'Collapse the paper list',
        expandTree: 'Expand the paper list',
        resizeDivider: 'Drag to resize the PDF and chat panes',
        deepRead: 'Deep study',
        newSurvey: 'Field survey',
        surveyTopic: 'Research area (may include seed papers or focus points)',
        surveyPlaceholder: 'e.g. VLA models for embodied AI',
        deepDraftPrompt: 'Use the paper-study skill to deep-read the paper "{paper}": first get the full text with paper_library read, then write the Chinese narrative note covering the five questions (domain/measurement/method/gaps/reimplementation) with the retrospective and sources sections, and save it with save_note.',
        surveyDraftPrompt: 'Use the paper-study skill to run a systematic literature survey of "{topic}": harvest candidates exhaustively per the search playbook, triage them into strong and weak, show me the shortlist for confirmation first, then write the paper pages and the hub, saving them with paper_library study_write under studies/{topic}/.',
        studiesSection: 'Field surveys',
        studyRunning: 'Survey in progress',
        noStudyFile: 'No survey output yet',
        noStudyFileHint: 'Once the survey finishes, the hub and paper pages appear under studies/{topic}/ and show up here.',
        surveyChatTitle: 'No survey conversation for this area yet',
        surveyChatHint: 'Use the button below to start (or continue) a systematic survey of this area.',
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
        inputRequired: 'Please fill in the fields',
      },
    }

    /** One package-owned stylesheet, claimed by the module system's loader. */
    const styleTag = document.createElement('style')
    styleTag.textContent = `
.plw-root { display: flex; flex-direction: column; height: 100%; min-width: 0; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.5; }
.plw-header { display: flex; align-items: center; gap: 10px; padding: 12px 16px; border-bottom: 1px solid var(--dsw-alias-border-l1); flex: none; flex-wrap: wrap; }
.plw-title { font-size: 15px; font-weight: 600; }
.plw-ws { color: var(--dsw-alias-label-secondary); font-size: 12px; max-width: 340px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.plw-spacer { flex: 1; }
.plw-chip { display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); font-size: 12px; color: var(--dsw-alias-label-secondary); max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.plw-chip .plw-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-idle-primary); flex: none; }
.plw-chip-dirty .plw-dot { background: var(--dsw-alias-state-warn-primary); }
.plw-chip-ok .plw-dot { background: var(--dsw-alias-state-success-primary); }
.plw-btn { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 6px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 12.5px; cursor: pointer; white-space: nowrap; }
.plw-btn:hover { background: var(--dsw-alias-bg-layer-2); }
.plw-btn:disabled { opacity: 0.55; cursor: default; }
.plw-btn-primary { border-color: transparent; background: var(--dsw-alias-button-info-fill, #3964fe); color: var(--dsw-alias-label-on-color, #fff); }
.plw-btn-primary:hover { background: var(--dsw-alias-button-info-hover, #5d84fe); }
.plw-btn-danger:hover { border-color: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); }
.plw-btn-ghost { border-color: transparent; background: transparent; }
.plw-btn-ghost:hover { background: var(--dsw-alias-bg-layer-2); }
.plw-iconbtn { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; border-radius: 6px; border: none; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; }
.plw-iconbtn:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.plw-toolbar { display: flex; align-items: center; gap: 8px; padding: 8px 16px; border-bottom: 1px solid var(--dsw-alias-border-l1); flex: none; }
.plw-search { flex: 1; min-width: 120px; display: flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 6px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); }
.plw-search input { flex: 1; border: none; outline: none; background: transparent; color: var(--dsw-alias-label-primary); font-size: 12.5px; min-width: 0; }
.plw-body { flex: 1; display: flex; min-height: 0; }
.plw-side { width: 330px; flex: none; overflow-y: auto; border-right: 1px solid var(--dsw-alias-border-l1); padding: 6px 0 20px; }
.plw-side-head { display: flex; align-items: center; justify-content: space-between; gap: 4px; padding: 6px 8px 4px 16px; color: var(--dsw-alias-label-secondary); font-size: 12px; flex: none; }
.plw-side-rail { width: 26px; flex: none; border-right: 1px solid var(--dsw-alias-border-l1); padding-top: 6px; display: flex; justify-content: center; align-items: flex-start; }
.plw-side-count { padding: 8px 16px 4px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.plw-row { display: flex; align-items: center; gap: 6px; padding: 4px 10px 4px 8px; cursor: pointer; min-height: 28px; }
.plw-row:hover { background: var(--dsw-alias-bg-layer-1); }
.plw-row-active { background: var(--dsw-alias-bg-layer-2); }
.plw-row-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.plw-row-pad { display: flex; align-items: center; gap: 3px; color: var(--dsw-alias-label-secondary); flex: none; }
.plw-row-actions { display: none; align-items: center; flex: none; }
.plw-row:hover .plw-row-actions, .plw-row-active .plw-row-actions { display: inline-flex; }
.plw-badge { font-size: 10.5px; padding: 0 5px; border-radius: 4px; border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); flex: none; }
.plw-badge-note { border-color: transparent; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent); color: var(--dsw-alias-brand-primary); }
.plw-main { flex: 1; min-width: 0; display: flex; flex-direction: column; overflow: hidden; }
.plw-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 0 0 40px; }
.plw-paperhead { padding: 14px 20px 10px; border-bottom: 1px solid var(--dsw-alias-border-l1); flex: none; }
.plw-papername { font-size: 14px; font-weight: 600; word-break: break-all; margin-bottom: 6px; }
.plw-paperbar { display: flex; gap: 8px; flex-wrap: wrap; }
.plw-split { display: flex; min-height: 0; align-items: stretch; flex: 1; }
.plw-pdfpane { flex: none; min-width: 220px; display: flex; flex-direction: column; }
.plw-pdfpane iframe { flex: 1; width: 100%; border: none; background: var(--dsw-alias-bg-layer-2); }
.plw-pdfbar { display: flex; align-items: center; gap: 8px; padding: 4px 10px; border-bottom: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); font-size: 11.5px; flex: none; }
.plw-divider { flex: none; width: 7px; cursor: col-resize; background: transparent; position: relative; touch-action: none; }
.plw-divider::before { content: ''; position: absolute; top: 0; bottom: 0; left: 3px; width: 1px; background: var(--dsw-alias-border-l1); }
.plw-divider::after { content: ''; position: absolute; inset: 0 -4px; }
.plw-divider:hover, .plw-divider[data-resizing='true'] { background: var(--dsw-alias-interactive-bg-hover); }
.plw-notepane { flex: 1.2; min-width: 320px; display: flex; flex-direction: column; min-height: 0; overflow: hidden; }
.plw-chatpane { flex: 1; display: flex; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden; }
.plw-chatbody { flex: 1; display: flex; width: 100%; min-width: 0; min-height: 0; }
.plw-panebar { display: flex; align-items: center; gap: 6px; padding: 4px 10px; border-bottom: 1px solid var(--dsw-alias-border-l1); flex: none; }
.plw-tab { padding: 3px 10px; border-radius: 6px; border: none; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 12px; cursor: pointer; }
.plw-tab:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.plw-tab-active { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-weight: 600; }
.plw-note { padding: 14px 24px; }
.plw-notebody { max-width: 860px; margin: 0 auto; }
.plw-empty { padding: 60px 24px; text-align: center; color: var(--dsw-alias-label-secondary); }
.plw-empty-title { font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary); margin-bottom: 8px; }
.plw-menu { position: absolute; z-index: 30; min-width: 180px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-overlay); padding: 4px; box-shadow: 0 6px 24px rgba(0,0,0,0.18); }
.plw-menu-item { display: flex; align-items: center; gap: 8px; width: 100%; padding: 6px 10px; border: none; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-primary); font-size: 12.5px; cursor: pointer; text-align: left; }
.plw-menu-item:hover { background: var(--dsw-alias-bg-layer-2); }
.plw-menu-item.plw-menu-danger { color: var(--dsw-alias-state-error-primary); }
.plw-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.32); display: flex; align-items: center; justify-content: center; z-index: 100; }
.plw-modal { width: min(440px, calc(100vw - 48px)); border-radius: 10px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-overlay); padding: 18px 20px; box-shadow: 0 12px 40px rgba(0,0,0,0.24); outline: none; }
.plw-modal-title { font-size: 14px; font-weight: 600; margin-bottom: 12px; }
.plw-field { display: flex; flex-direction: column; gap: 4px; margin-bottom: 12px; }
.plw-field label { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.plw-input { padding: 6px 10px; border-radius: 6px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 13px; outline: none; }
.plw-input:focus { border-color: var(--dsw-alias-brand-primary); }
.plw-select { appearance: none; padding: 6px 10px; border-radius: 6px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 13px; }
.plw-modal-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px; }
.plw-error { margin: 8px 16px 0; padding: 8px 12px; border-radius: 6px; border: 1px solid var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); font-size: 12.5px; word-break: break-all; }
.plw-toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); z-index: 120; padding: 8px 16px; border-radius: 8px; background: var(--dsw-alias-bg-overlay); border: 1px solid var(--dsw-alias-border-l2); box-shadow: 0 8px 24px rgba(0,0,0,0.18); font-size: 12.5px; max-width: 70vw; }
.plw-toast-ok { color: var(--dsw-alias-label-primary); }
.plw-snippet { color: var(--dsw-alias-label-secondary); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.plw-result { display: block; width: 100%; text-align: left; padding: 8px 16px; border: none; background: transparent; color: var(--dsw-alias-label-primary); cursor: pointer; }
.plw-result:hover { background: var(--dsw-alias-bg-layer-1); }
.plw-result-name { font-size: 12.5px; word-break: break-all; }
.plw-md { line-height: 1.65; word-break: break-word; }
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
.plw-glyph { flex: none; color: var(--dsw-alias-label-secondary); }
.plw-glyph-active { color: var(--dsw-alias-brand-primary); }
.plw-sources { display: flex; flex: 1; min-height: 0; }
.plw-srclist { width: 250px; flex: none; border-right: 1px solid var(--dsw-alias-border-l1); overflow-y: auto; padding: 6px 0 20px; }
.plw-srclist .plw-side-count { padding: 8px 16px 4px; }
.plw-srcrow { display: flex; align-items: center; gap: 6px; padding: 5px 14px; cursor: pointer; }
.plw-srcrow:hover { background: var(--dsw-alias-bg-layer-1); }
.plw-srcrow-active { background: var(--dsw-alias-bg-layer-2); }
.plw-srcname { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12.5px; }
.plw-srcbody { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.plw-srchead { display: flex; align-items: center; gap: 8px; padding: 8px 16px; border-bottom: 1px solid var(--dsw-alias-border-l1); flex: none; flex-wrap: wrap; }
.plw-srctitle { font-size: 13px; font-weight: 600; }
.plw-srcmeta { color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.plw-srceditor { flex: 1; min-height: 0; display: flex; padding: 10px 14px; }
.plw-srctext { flex: 1; min-width: 0; resize: none; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-family: ui-monospace, Consolas, monospace; font-size: 12px; line-height: 1.6; padding: 12px 14px; outline: none; }
.plw-srctext:focus { border-color: var(--dsw-alias-brand-primary); }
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

    /** Left/right chevron for the paper-list collapse toggle. */
    const PanelToggleGlyph = ({ size = 14, collapsed }) => h('svg', {
      viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true,
      fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
    },
    h('path', { d: collapsed ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6' }))

    const MoreGlyph = ({ size = 14 }) => h('svg', {
      viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true,
      fill: 'currentColor',
    },
    h('circle', { cx: 5, cy: 12, r: 1.6 }), h('circle', { cx: 12, cy: 12, r: 1.6 }), h('circle', { cx: 19, cy: 12, r: 1.6 }))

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
    function MarkdownView({ content }) {
      const blocks = useMemo(() => {
        const lines = String(content ?? '').split(/\r?\n/)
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
      }, [content])
      return h('div', { className: 'plw-md' }, blocks)
    }

    // ── modal ────────────────────────────────────────────────────────────────

    /** Small modal dialog with Escape handling; the overlay click closes it. */
    function Modal({ title, onClose, children }) {
      const ref = useRef(null)
      useEffect(() => {
        ref.current?.focus()
      }, [])
      return h('div', {
        className: 'plw-overlay',
        onPointerDown: (event) => { if (event.target === event.currentTarget) onClose() },
      },
      h('div', {
        className: 'plw-modal', ref, tabIndex: -1,
        role: 'dialog', 'aria-label': title,
        onKeyDown: (event) => { if (event.key === 'Escape') { event.stopPropagation(); onClose() } },
      },
      h('div', { className: 'plw-modal-title' }, title),
      children))
    }

    /** One labeled text field. */
    const Field = ({ label, value, onChange, placeholder }) => h('div', { className: 'plw-field' },
      h('label', null, label),
      h('input', {
        className: 'plw-input', value, placeholder,
        onChange: (event) => { onChange(event.target.value) },
        onKeyDown: (event) => { if (event.key === 'Enter') event.currentTarget.form?.requestSubmit?.() },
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
      const [selected, setSelected] = useState(null)
      const [content, setContent] = useState('')
      const [dirty, setDirty] = useState(false)
      const [saving, setSaving] = useState(false)
      const [error, setError] = useState(null)

      /** The virtual entry holding the close-reading template. */
      const PROMPT_KEY = '__reading_prompt__'

      useEffect(() => {
        apiGet('/skill-files')
          .then((value) => {
            setEntries([
              { name: PROMPT_KEY, display: t('readingPromptName'), meta: t('readingPromptDesc'), content: value.readingPrompt },
              ...value.files.map((name) => ({ name, display: name, meta: t('skillFileDesc'), content: null })),
            ])
            setSelected(PROMPT_KEY)
            setContent(value.readingPrompt)
          })
          .catch((loadError) => { setError(loadError.message) })
      }, [])

      /** Select one entry, loading its content on demand. */
      const pick = (entry) => {
        setSelected(entry.name)
        setDirty(false)
        if (entry.name === PROMPT_KEY || entry.content !== null) {
          setContent(entry.content ?? '')
          return
        }
        setContent('')
        apiGet(`/skill-file?name=${encodeURIComponent(entry.name)}`)
          .then((value) => {
            if (selected === entry.name) setContent(value.content)
            entry.content = value.content
          })
          .catch((loadError) => { setError(loadError.message) })
      }

      /** Save the current entry back through the host routes. */
      const save = async () => {
        if (selected === null) return
        setSaving(true)
        try {
          if (selected === PROMPT_KEY) {
            await apiPost('/reading-prompt', { content })
          } else {
            await apiPost('/skill-file', { name: selected, content })
          }
          setDirty(false)
          setError(null)
          props.notify?.(t('sourceSaved'))
        } catch (saveError) {
          setError(saveError.message)
        } finally {
          setSaving(false)
        }
      }

      return h('div', { className: 'plw-sources' },
        h('div', { className: 'plw-srclist' },
          h('div', { className: 'plw-side-count' }, t('manageSources')),
          (entries ?? []).map((entry) => h('div', {
            key: entry.name,
            className: `plw-srcrow${selected === entry.name ? ' plw-srcrow-active' : ''}`,
            onClick: () => { pick(entry) },
          },
          h(entry.name === PROMPT_KEY ? NoteGlyph : DocGlyph, { size: 13 }),
          h('span', { className: 'plw-srcname', title: entry.display }, entry.display)))),
        h('div', { className: 'plw-srcbody' },
          h('div', { className: 'plw-srchead' },
            h('span', { className: 'plw-srctitle' }, selected === PROMPT_KEY ? t('readingPromptName') : (selected ?? '')),
            h('span', { className: 'plw-srcmeta' }, selected === PROMPT_KEY ? t('readingPromptDesc') : t('skillFileDesc')),
            h('span', { className: 'plw-spacer' }),
            dirty ? h('span', { className: 'plw-srcmeta' }, t('sourceDirty')) : null,
            h('button', {
              className: 'plw-btn plw-btn-primary', disabled: saving || selected === null,
              onClick: () => { void save() },
            }, saving ? t('loading') : t('save'))),
          error === null ? null : h('div', { className: 'plw-error' }, error),
          h('div', { className: 'plw-srceditor' },
            h('textarea', {
              className: 'plw-srctext', value: content, spellCheck: false,
              onChange: (event) => { setContent(event.target.value); setDirty(true) },
            }))))
    }

    /**
     * The 论文库 main panel: library tree on the left, note viewer on the
     * right, search over the knowledge base, arXiv download, and Git sync.
     * @param props - the synthesized `t`, the declared child renderer, and the
     * injected paper-chat action.
     */
    function PaperPanel(props) {
      const t = props.t
      const [state, setState] = useState(null)
      const [note, setNote] = useState(null)
      const [selected, setSelected] = useState(null)
      const [query, setQuery] = useState('')
      const [results, setResults] = useState(undefined)
      const [collapsed, setCollapsed] = useState({})
      const [error, setError] = useState(null)
      const [toast, setToast] = useState(null)
      const [busy, setBusy] = useState(false)
      const [syncing, setSyncing] = useState(false)
      const [pane, setPane] = useState('chat')
      const [sessionRef, setSessionRef] = useState(undefined)
      const [study, setStudy] = useState(null)
      const [treeCollapsed, setTreeCollapsed] = useState(false)
      const [pdfRatio, setPdfRatio] = useState(0.55)
      const [showSources, setShowSources] = useState(false)
      const splitRef = useRef(null)
      const [dialog, setDialog] = useState(null)
      const [menu, setMenu] = useState(null)

      /**
       * Drag the PDF/chat divider: pointer capture keeps the drag alive over
       * the PDF iframe, and the ratio clamps to a readable 20–80% band.
       */
      const startResize = (event) => {
        const container = splitRef.current
        if (container === null || event.button !== 0) return
        event.preventDefault()
        const handle = event.currentTarget
        handle.dataset.resizing = 'true'
        try { handle.setPointerCapture(event.pointerId) } catch { /* capture is best-effort */ }
        const onMove = (moveEvent) => {
          const rect = container.getBoundingClientRect()
          if (rect.width === 0) return
          const ratio = (moveEvent.clientX - rect.left) / rect.width
          setPdfRatio(Math.min(0.8, Math.max(0.2, ratio)))
        }
        const onUp = (upEvent) => {
          delete handle.dataset.resizing
          try { handle.releasePointerCapture(upEvent.pointerId) } catch { /* already released */ }
          handle.removeEventListener('pointermove', onMove)
          handle.removeEventListener('pointerup', onUp)
          handle.removeEventListener('pointercancel', onUp)
        }
        handle.addEventListener('pointermove', onMove)
        handle.addEventListener('pointerup', onUp)
        handle.addEventListener('pointercancel', onUp)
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

      useEffect(() => {
        if (query.trim().length === 0) { setResults(undefined); return undefined }
        const timer = setTimeout(() => {
          apiGet(`/search?q=${encodeURIComponent(query.trim())}`)
            .then((value) => { setResults(value.results) })
            .catch(() => { setResults([]) })
        }, 280)
        return () => { clearTimeout(timer) }
      }, [query])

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
      useEffect(() => {
        if (chatSessionId === null || props.sessions === undefined) {
          setSessionRef(undefined)
          return undefined
        }
        let alive = true
        let released = false
        let reference
        try {
          reference = props.sessions.retain(chatSessionId, { source: 'paperChat' })
        } catch {
          setSessionRef(undefined)
          return undefined
        }
        setSessionRef(reference)
        // A session the Host no longer has (archived-away or deleted) drops
        // back to the "no conversation yet" placeholder.
        void reference.ready.then(
          () => {},
          () => { if (alive) setSessionRef(undefined) },
        )
        return () => {
          alive = false
          if (!released) {
            released = true
            reference.release()
          }
          setSessionRef(undefined)
        }
      }, [chatSessionId, props.sessions])

      // The study view's markdown: the selected file, else the topic's hub
      // (README), else the topic's first file, else a pending placeholder.
      const studiesFiles = state?.studies ?? []
      useEffect(() => {
        if (selected?.kind !== 'study') { setStudy(null); return undefined }
        const file = selected.file !== null && selected.file !== undefined
          ? selected.file
          : studiesFiles.find((entry) => entry.name === `${selected.topic}/README.md`)?.name
            ?? studiesFiles.find((entry) => entry.name.startsWith(`${selected.topic}/`))?.name
            ?? null
        if (file === null) { setStudy(null); return undefined }
        let alive = true
        apiGet(`/study?path=${encodeURIComponent(file)}`)
          .then((value) => { if (alive) setStudy({ name: value.name, content: value.content }) })
          .catch(() => { if (alive) setStudy(null) })
        return () => { alive = false }
      }, [selected, studiesFiles])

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
        if (selectedPaper === null || props.sessions === undefined || state === null) return
        setPane('chat')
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
        }
      }, [selectedPaper, state, props.sessions, props.conversation, props.workspaces, t])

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
        if (name.length === 0 || props.sessions === undefined || state === null) return
        const key = `survey:${name}`
        setPane('chat')
        setSelected({ kind: 'study', topic: name, file: null })
        setStudy(null)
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
          }
          setError(null)
        } catch (surveyError) {
          setError(`${t('operationFailed')}: ${surveyError.message}`)
        }
      }, [state, props.sessions, props.conversation, props.workspaces, props.uiWorkspace, t])

      /** Run one mutating operation, toast its outcome, refresh. */
      const run = useCallback(async (label, task) => {
        setBusy(true)
        try {
          const value = await task()
          setToast(typeof label === 'function' ? label(value) : label)
          setError(null)
          await refresh()
          return value
        } catch (taskError) {
          setError(`${t('operationFailed')}: ${taskError.message}`)
          return undefined
        } finally {
          setBusy(false)
        }
      }, [refresh, t])

      /** Open one paper's or note's content in the viewer. */
      const open = useCallback(async (kind, name) => {
        setSelected({ kind, name })
        setNote(null)
        try {
          const value = await apiGet(`/note?name=${encodeURIComponent(name)}`)
          setNote(value)
        } catch {
          setNote(null)
        }
      }, [])

      const papers = state?.papers ?? []
      const notes = state?.notes ?? []
      const folders = state?.folders ?? []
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

      const toggle = (folder) => {
        setCollapsed((current) => ({ ...current, [folder]: !current[folder] }))
      }

      /** The action menu of one paper or folder row. */
      const rowMenu = (event, kind, name) => {
        event.stopPropagation()
        const rect = event.currentTarget.getBoundingClientRect()
        setMenu({ kind, name, x: Math.min(rect.left, window.innerWidth - 200), y: Math.min(rect.bottom + 4, window.innerHeight - 220) })
      }

      const menuActions = () => {
        if (menu === null) return null
        const close = () => { setMenu(null) }
        const { kind, name } = menu
        const displayName = name.split('/').pop()
        return h('div', {
          className: 'plw-menu', style: { position: 'fixed', left: menu.x, top: menu.y },
          onPointerDown: (event) => { event.stopPropagation() },
        },
        h('button', {
          className: 'plw-menu-item', onClick: () => { close(); void run(t('done'), () => apiPost('/reveal', { target: name })) },
        }, h(FolderGlyph, { size: 13 }), t('reveal')),
        h('button', {
          className: 'plw-menu-item', onClick: () => {
            close()
            setDialog({ type: 'rename', kind, from: name, value: displayName })
          },
        }, t('rename')),
        h('button', {
          className: 'plw-menu-item', onClick: () => {
            close()
            setDialog({ type: 'move', paper: name, folder: '' })
          },
        }, t('move')),
        h('button', {
          className: 'plw-menu-item plw-menu-danger', onClick: () => {
            close()
            setDialog({ type: 'delete', target: name, label: displayName })
          },
        }, t('remove')))
      }

      /** One paper row. */
      const paperRow = (paper) => {
        const active = selected?.name === paper.name
        return h('div', {
          key: paper.name,
          className: `plw-row${active ? ' plw-row-active' : ''}`,
          onClick: () => { void open('paper', paper.name) },
        },
        h(DocGlyph, { size: 14, className: active ? 'plw-glyph-active' : 'plw-glyph' }),
        h('span', { className: 'plw-row-name', title: paper.display }, paper.display),
        paper.hasNote ? h('span', { className: 'plw-badge plw-badge-note' }, t('noteBadge')) : null,
        h('span', { className: 'plw-row-actions' },
          h('button', {
            className: 'plw-iconbtn', title: t('moreActions'),
            onClick: (event) => { rowMenu(event, 'paper', paper.name) },
          }, h(MoreGlyph, null))))
      }

      /** One folder row with its subtree. */
      const folderRows = (folder) => {
        const isCollapsed = collapsed[folder] ?? false
        const childPapers = byFolder.get(folder) ?? []
        return h('div', { key: `f:${folder}` },
          h('div', {
            className: 'plw-row',
            onClick: () => { toggle(folder) },
            role: 'button', 'aria-expanded': !isCollapsed,
          },
          h('span', { className: 'plw-row-pad' }, h(ChevronGlyph, { open: !isCollapsed })),
          h(FolderGlyph, { size: 14, open: !isCollapsed, className: 'plw-glyph' }),
          h('span', { className: 'plw-row-name', title: folder }, folder.split('/').pop()),
          h('span', { className: 'plw-row-actions' },
            h('button', {
              className: 'plw-iconbtn', title: t('moreActions'),
              onClick: (event) => { rowMenu(event, 'folder', folder) },
            }, h(MoreGlyph, null)))),
          isCollapsed ? null : h(React.Fragment, null,
            childFolders(folder).map((name) => folderRows(name)),
            childPapers.map((paper) => paperRow(paper))))
      }

      // Survey topics: those with study files, plus those with a mapped
      // survey conversation that has not produced files yet.
      const surveyTopics = useMemo(() => {
        const topics = new Set()
        for (const entry of studiesFiles) {
          const topic = entry.name.split('/')[0]
          if (topic !== undefined && topic !== '') topics.add(topic)
        }
        for (const key of Object.keys(state?.chatSessions ?? {})) {
          if (key.startsWith('survey:')) topics.add(key.slice('survey:'.length))
        }
        return [...topics].sort((a, b) => a.localeCompare(b, 'en'))
      }, [studiesFiles, state?.chatSessions])

      // The tree renders root papers, folders, the notes index, and surveys.
      const tree = state === null
        ? h('div', { className: 'plw-empty' }, t('loading'))
        : h(React.Fragment, null,
          (byFolder.get('') ?? []).map((paper) => paperRow(paper)),
          childFolders('').map((name) => folderRows(name)),
          h('div', { key: 'notes-divider', className: 'plw-side-count' },
            `${t('notes')} · ${notes.length}`),
          notes.map((entry) => h('div', {
            key: `n:${entry.name}`,
            className: `plw-row${selected?.name === entry.name ? ' plw-row-active' : ''}`,
            onClick: () => { void open('note', entry.name) },
          },
          h(NoteGlyph, { size: 13 }),
          h('span', { className: 'plw-row-name', title: entry.name }, entry.name.replace(/\.md$/i, '')))),
          h('div', { key: 'studies-divider', className: 'plw-side-count' },
            `${t('studiesSection')} · ${surveyTopics.length}`),
          surveyTopics.map((topic) => {
            const topicFiles = studiesFiles.filter((entry) => entry.name.startsWith(`${topic}/`))
            const isCollapsed = collapsed[`st:${topic}`] ?? false
            const hasSession = state?.chatSessions?.[`survey:${topic}`] !== undefined
            return h('div', { key: `st:${topic}` },
              h('div', {
                className: `plw-row${selected?.topic === topic ? ' plw-row-active' : ''}`,
                onClick: () => {
                  setSelected({ kind: 'study', topic, file: null })
                  setPane('chat')
                },
              },
              h('span', { className: 'plw-row-pad' },
                h('span', {
                  role: 'button', 'aria-expanded': !isCollapsed,
                  onClick: (event) => { event.stopPropagation(); toggle(`st:${topic}`) },
                  style: { display: 'inline-flex', cursor: 'pointer' },
                }, h(ChevronGlyph, { open: !isCollapsed }))),
              h(SurveyGlyph, { size: 14, className: selected?.topic === topic ? 'plw-glyph-active' : 'plw-glyph' }),
              h('span', { className: 'plw-row-name', title: `studies/${topic}` }, topic),
              hasSession ? h('span', { className: 'plw-badge' }, t('studyRunning')) : null),
              isCollapsed ? null : topicFiles.map((file) => h('div', {
                key: `stf:${file.name}`,
                className: `plw-row${selected?.file === file.name ? ' plw-row-active' : ''}`,
                onClick: () => {
                  setSelected({ kind: 'study', topic, file: file.name })
                  setPane('chat')
                },
              },
              h(NoteGlyph, { size: 13 }),
              h('span', { className: 'plw-row-name', title: file.name }, file.name.slice(topic.length + 1).replace(/\.md$/i, '')))))
          }))

      /** The right pane: search results, a KB note, or one paper as PDF + note. */
      const viewer = () => {
        if (results !== undefined) {
          return h(React.Fragment, null,
            h('div', { className: 'plw-paperhead' },
              h('div', { className: 'plw-papername' }, `${t('searchResults')} · ${results.length}`)),
            h('div', { className: 'plw-scroll' },
              results.length === 0
                ? h('div', { className: 'plw-empty' }, t('searchEmpty'))
                : results.map((entry) => h('button', {
                    key: entry.name, className: 'plw-result',
                    onClick: () => { void open('note', entry.name) },
                  },
                  h('div', { className: 'plw-result-name' }, entry.name),
                  h('div', { className: 'plw-snippet' }, entry.snippet)))))
        }
        if (selected === null) {
          return h('div', { className: 'plw-scroll' },
            h('div', { className: 'plw-empty' },
              h('div', { className: 'plw-empty-title' }, state?.workspace ? t('noPaperSelected') : t('noWorkspaceTitle')),
              state?.workspace ? null : h('div', { style: { marginTop: 10 } },
                h('button', { className: 'plw-btn plw-btn-primary', onClick: () => { setDialog({ type: 'workspace', value: state?.workspace ?? '' }) } }, t('setWorkspace')))))
        }
        if (selected.kind === 'study') {
          const topic = selected.topic
          const survey = () => { void startSurvey(topic) }
          const openInChat = () => { if (chatSessionId !== null) props.uiWorkspace?.openSession(chatSessionId) }
          return h(React.Fragment, null,
            h('div', { className: 'plw-paperhead' },
              h('div', { className: 'plw-papername', title: `studies/${topic}` }, `${t('studiesSection')} · ${topic}`),
              h('div', { className: 'plw-paperbar' },
                h('button', { className: 'plw-btn plw-btn-primary', onClick: survey }, t('startSurvey')),
                chatSessionId === null ? null : h('button', { className: 'plw-btn', onClick: openInChat }, t('openInChat')))),
            h('div', { className: 'plw-split', ref: splitRef },
              h('div', { className: 'plw-pdfpane', style: { width: `${Math.round(pdfRatio * 100)}%` } },
                h('div', { className: 'plw-pdfbar' }, study === null ? `studies/${topic}` : `studies/${study.name}`),
                study === null
                  ? h('div', { className: 'plw-scroll' },
                      h('div', { className: 'plw-empty' },
                        h('div', { className: 'plw-empty-title' }, t('noStudyFile')),
                        h('div', null, t('noStudyFileHint').replace('{topic}', topic))))
                  : h('div', { className: 'plw-scroll' },
                      h('div', { className: 'plw-note' },
                        h('div', { className: 'plw-notebody' }, h(MarkdownView, { content: study.content }))))),
              h('div', {
                className: 'plw-divider', role: 'separator', 'aria-orientation': 'vertical',
                'aria-label': t('resizeDivider'),
                onPointerDown: startResize,
              }),
              h('div', { className: 'plw-notepane' },
                h('div', { className: 'plw-panebar' },
                  h('span', { style: { color: 'var(--dsw-alias-label-secondary)', fontSize: 11.5, padding: '0 4px' } }, t('chatPane'))),
                sessionRef === undefined
                  ? h('div', { className: 'plw-scroll' },
                      h('div', { className: 'plw-empty' },
                        h('div', { className: 'plw-empty-title' }, t('surveyChatTitle')),
                        h('div', { style: { marginBottom: 12 } }, t('surveyChatHint')),
                        h('button', { className: 'plw-btn plw-btn-primary', onClick: survey }, t('startSurvey'))))
                  : h('div', { className: 'plw-chatbody' },
                      h(props.SessionProvider, { session: sessionRef }, props.renderSlot('paper.chat', {}))))))
        }
        const isPaper = selected.kind === 'paper'
        const displayName = selected.name.split('/').pop().replace(/\.md$/i, '')
        const askPaper = () => { void startPaperChat('ask') }
        const readPaper = () => { void startPaperChat('read') }
        const deepRead = () => { void startPaperChat('deep') }
        if (!isPaper) {
          return h(React.Fragment, null,
            h('div', { className: 'plw-paperhead' },
              h('div', { className: 'plw-papername', title: selected.name }, selected.name.replace(/\.md$/i, ''))),
            h('div', { className: 'plw-scroll' },
              note === null
                ? h('div', { className: 'plw-empty' }, t('loading'))
                : h('div', { className: 'plw-note' },
                  h('div', { className: 'plw-notebody' }, h(MarkdownView, { content: note.content })))))
        }
        return h(React.Fragment, null,
          h('div', { className: 'plw-paperhead' },
            h('div', { className: 'plw-papername', title: selected.name }, selected.name),
            h('div', { className: 'plw-paperbar' },
              h('button', { className: 'plw-btn plw-btn-primary', onClick: askPaper }, t('askPaper')),
              h('button', { className: 'plw-btn', onClick: readPaper }, t('readPaper')),
              h('button', { className: 'plw-btn', onClick: deepRead }, t('deepRead')),
              h('button', {
                className: 'plw-btn',
                onClick: () => { void run(t('done'), () => apiPost('/reveal', { target: selected.name })) },
              }, t('reveal')),
              h('button', {
                className: 'plw-btn',
                onClick: () => { setDialog({ type: 'rename', kind: 'paper', from: selected.name, value: displayName }) },
              }, t('rename')),
              h('button', {
                className: 'plw-btn',
                onClick: () => { setDialog({ type: 'move', paper: selected.name, folder: selected.folder ?? '' }) },
              }, t('move')),
              h('button', {
                className: 'plw-btn plw-btn-danger',
                onClick: () => { setDialog({ type: 'delete', target: selected.name, label: displayName }) },
              }, t('remove')))),
          h('div', { className: 'plw-split', ref: splitRef },
            h('div', { className: 'plw-pdfpane', style: { width: `${Math.round(pdfRatio * 100)}%` } },
              h('div', { className: 'plw-pdfbar' }, `${displayName} · PDF`),
              h('iframe', {
                src: `paper-library/pdf?name=${encodeURIComponent(selected.name)}`,
                title: selected.name,
              })),
            h('div', {
              className: 'plw-divider', role: 'separator', 'aria-orientation': 'vertical',
              'aria-label': t('resizeDivider'),
              onPointerDown: startResize,
            }),
            h('div', { className: 'plw-notepane' },
              h('div', { className: 'plw-panebar' },
                h('button', {
                  className: `plw-tab${pane === 'chat' ? ' plw-tab-active' : ''}`,
                  onClick: () => { setPane('chat') },
                }, t('chatPane')),
                h('button', {
                  className: `plw-tab${pane === 'note' ? ' plw-tab-active' : ''}`,
                  onClick: () => { setPane('note') },
                }, t('notePane'))),
              pane === 'chat'
                ? (sessionRef === undefined
                    ? h('div', { className: 'plw-scroll' },
                        h('div', { className: 'plw-empty' },
                          h('div', { className: 'plw-empty-title' }, t('noPaperChatTitle')),
                          h('div', { style: { marginBottom: 12 } }, t('noPaperChatHint')),
                          h('div', { className: 'plw-paperbar', style: { justifyContent: 'center' } },
                            h('button', { className: 'plw-btn plw-btn-primary', onClick: askPaper }, t('askPaper')),
                            h('button', { className: 'plw-btn', onClick: readPaper }, t('readPaper')))))
                    : h('div', { className: 'plw-chatbody' },
                        h(props.SessionProvider, { session: sessionRef }, props.renderSlot('paper.chat', {}))))
                : h('div', { className: 'plw-scroll' },
                  note === null
                    ? h('div', { className: 'plw-empty' },
                        h('div', { className: 'plw-empty-title' }, t('noNoteTitle')),
                        h('div', { style: { marginBottom: 12 } }, t('noNoteHint')),
                        h('button', { className: 'plw-btn plw-btn-primary', onClick: readPaper }, t('readPaper')))
                    : h('div', { className: 'plw-note' },
                      h('div', { className: 'plw-notebody' }, h(MarkdownView, { content: note.content })))))))
      }

      /** The dialog area, by open dialog type. */
      const dialogView = () => {
        if (dialog === null) return null
        const close = () => { setDialog(null) }
        switch (dialog.type) {
          case 'rename':
            return h(Modal, { title: t('renameTitle'), onClose: close },
              h(Field, {
                label: t('newName'), value: dialog.value,
                onChange: (value) => { setDialog({ ...dialog, value }) },
              }),
              h('div', { className: 'plw-modal-actions' },
                h('button', { className: 'plw-btn', onClick: close }, t('cancel')),
                h('button', {
                  className: 'plw-btn plw-btn-primary',
                  onClick: () => {
                    const to = dialog.value.trim()
                    if (to.length === 0) return
                    void run((value) => `${t('renamedTo')} ${value.name}`, () => apiPost('/rename', { from: dialog.from, to }))
                      .then(() => { close() })
                  },
                }, t('ok'))))
          case 'move': {
            const options = ['', ...folders]
            return h(Modal, { title: t('moveTo'), onClose: close },
              h('div', { className: 'plw-field' },
                h('label', null, t('targetFolder')),
                h('select', {
                  className: 'plw-select', value: dialog.folder,
                  onChange: (event) => { setDialog({ ...dialog, folder: event.target.value }) },
                }, options.map((folder) => h('option', {
                  key: folder, value: folder,
                }, folder === '' ? t('moveToRoot') : folder)))),
              h('div', { className: 'plw-modal-actions' },
                h('button', { className: 'plw-btn', onClick: close }, t('cancel')),
                h('button', {
                  className: 'plw-btn plw-btn-primary',
                  onClick: () => {
                    void run((value) => `${t('movedTo')} ${value.name}`, () => apiPost('/move', { paper: dialog.paper, folder: dialog.folder }))
                      .then(() => { close() })
                  },
                }, t('ok'))))
          }
          case 'delete':
            return h(Modal, { title: `${t('deleteTitle')} · ${dialog.label}`, onClose: close },
              h('p', null, t('deleteConfirm')),
              h('div', { className: 'plw-modal-actions' },
                h('button', { className: 'plw-btn', onClick: close }, t('cancel')),
                h('button', {
                  className: 'plw-btn plw-btn-danger',
                  onClick: () => {
                    void run(t('deleted'), () => apiPost('/delete', { target: dialog.target }))
                      .then(() => { close(); if (selected?.name === dialog.target) { setSelected(null); setNote(null) } })
                  },
                }, t('deleteTitle'))))
          case 'survey':
            return h(Modal, { title: t('newSurvey'), onClose: close },
              h('div', { className: 'plw-field' },
                h('label', null, t('surveyTopic')),
                h('textarea', {
                  className: 'plw-input', rows: 3, value: dialog.value ?? '',
                  placeholder: t('surveyPlaceholder'),
                  onChange: (event) => { setDialog({ ...dialog, value: event.target.value }) },
                })),
              h('div', { className: 'plw-modal-actions' },
                h('button', { className: 'plw-btn', onClick: close }, t('cancel')),
                h('button', {
                  className: 'plw-btn plw-btn-primary',
                  onClick: () => {
                    const topic = (dialog.value ?? '').trim()
                    if (topic.length === 0) return
                    close()
                    void startSurvey(topic)
                  },
                }, t('newSurvey'))))
          case 'folder':
            return h(Modal, { title: t('newFolder'), onClose: close },
              h(Field, {
                label: t('folderName'), value: dialog.value,
                onChange: (value) => { setDialog({ ...dialog, value }) },
              }),
              h('div', { className: 'plw-modal-actions' },
                h('button', { className: 'plw-btn', onClick: close }, t('cancel')),
                h('button', {
                  className: 'plw-btn plw-btn-primary',
                  onClick: () => {
                    const folder = dialog.value.trim()
                    if (folder.length === 0) return
                    void run(t('done'), () => apiPost('/create-folder', { folder }))
                      .then(() => { close() })
                  },
                }, t('ok'))))
          case 'download':
            return h(Modal, { title: t('downloadPaper'), onClose: close },
              h(Field, {
                label: t('downloadUrl'), value: dialog.url ?? '',
                placeholder: 'https://arxiv.org/abs/2401.12345',
                onChange: (value) => { setDialog({ ...dialog, url: value }) },
              }),
              h(Field, {
                label: t('targetFolder'), value: dialog.folder ?? '',
                onChange: (value) => { setDialog({ ...dialog, folder: value }) },
              }),
              h(Field, {
                label: t('fileName'), value: dialog.filename ?? '',
                onChange: (value) => { setDialog({ ...dialog, filename: value }) },
              }),
              h('div', { className: 'plw-modal-actions' },
                h('button', { className: 'plw-btn', onClick: close }, t('cancel')),
                h('button', {
                  className: 'plw-btn plw-btn-primary', disabled: busy,
                  onClick: () => {
                    const url = (dialog.url ?? '').trim()
                    if (url.length === 0) return
                    void run(
                      (value) => `${t('downloaded')}: ${value.name}`,
                      () => apiPost('/download', { url, folder: dialog.folder ?? '', filename: dialog.filename ?? '' }),
                    ).then(() => { close() })
                  },
                }, busy ? t('loading') : t('downloadPaper'))))
          case 'workspace':
            return h(Modal, { title: t('setWorkspace'), onClose: close },
              h(Field, {
                label: t('workspacePath'), value: dialog.value,
                placeholder: 'F:\\论文下载\\论文整理',
                onChange: (value) => { setDialog({ ...dialog, value }) },
              }),
              h('p', { style: { color: 'var(--dsw-alias-label-secondary)', fontSize: 12 } }, t('noWorkspaceHint')),
              h('div', { className: 'plw-modal-actions' },
                h('button', { className: 'plw-btn', onClick: close }, t('cancel')),
                h('button', {
                  className: 'plw-btn plw-btn-primary',
                  onClick: () => {
                    const target = dialog.value.trim()
                    if (target.length === 0) return
                    void run(t('saved'), () => apiPost('/set-workspace', { path: target }))
                      .then(() => { close() })
                  },
                }, t('save'))))
          default:
            return null
        }
      }

      const git = state?.git
      const gitChip = git === undefined ? null : h('span', {
        className: `plw-chip${git.dirty ? ' plw-chip-dirty' : git.initialized ? ' plw-chip-ok' : ''}`,
        title: git.initialized ? `${git.branch}\n${git.lastCommit}\n${git.remote}` : t('gitNone'),
      },
      h('span', { className: 'plw-dot' }),
      git.initialized
        ? `${git.branch || '-'}${git.dirty ? ` · ${git.changes} ${t('changeCount')}` : ''}`
        : t('gitNone'))

      return h('div', { className: 'plw-root' },
        h('div', { className: 'plw-header' },
          h('span', { className: 'plw-title' }, t('panel')),
          h('span', { className: 'plw-ws', title: state?.workspace ?? '' }, state?.workspace ?? t('noWorkspaceTitle')),
          gitChip,
          h('span', { className: 'plw-spacer' }),
          h('button', {
            className: 'plw-btn', disabled: busy || syncing || !state?.workspace,
            onClick: () => {
              setSyncing(true)
              void run((value) => (value.ok ? t('done') : `${t('operationFailed')}`), () => apiPost('/git-sync', {}))
                .finally(() => { setSyncing(false) })
            },
          }, syncing ? t('syncing') : t('sync')),
          h('button', { className: 'plw-btn', disabled: busy, onClick: () => { setDialog({ type: 'download' }) } }, t('downloadPaper')),
          h('button', { className: 'plw-btn', disabled: !state?.workspace, onClick: () => { setDialog({ type: 'survey', value: '' }) } }, t('newSurvey')),
          h('button', { className: 'plw-btn', onClick: () => { setShowSources((current) => !current) } }, t('manageSources')),
          h('button', { className: 'plw-btn', onClick: () => { setDialog({ type: 'folder', value: '' }) } }, t('newFolder')),
          h('button', { className: 'plw-btn plw-btn-ghost', onClick: () => { setDialog({ type: 'workspace', value: state?.workspace ?? '' }) } }, t('setWorkspace')),
          h('button', { className: 'plw-btn plw-btn-ghost', onClick: () => { void refresh() } }, t('refresh'))),
        h('div', { className: 'plw-toolbar' },
          h('span', { className: 'plw-search' },
            h('svg', { viewBox: '0 0 24 24', width: 13, height: 13, 'aria-hidden': true, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' },
              h('path', { d: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM20 20l-4.5-4.5' })),
            h('input', {
              value: query, placeholder: t('searchPlaceholder'),
              onChange: (event) => { setQuery(event.target.value) },
            })),
          h('span', { style: { color: 'var(--dsw-alias-label-secondary)', fontSize: 12 } },
            `${papers.length} ${t('papers')} · ${notes.length} ${t('notes')}`)),
        error === null ? null : h('div', { className: 'plw-error' }, error),
        showSources
          ? h(SourcesPage, { t, notify: (message) => { setToast(message) } })
          : h('div', { className: 'plw-body' },
            treeCollapsed
              ? h('div', { className: 'plw-side-rail' },
                  h('button', {
                    className: 'plw-iconbtn', title: t('expandTree'), 'aria-label': t('expandTree'),
                    onClick: () => { setTreeCollapsed(false) },
                  }, h(PanelToggleGlyph, { size: 14, collapsed: true })))
              : h('div', { className: 'plw-side' },
                  h('div', { className: 'plw-side-head' },
                    h('span', null, t('rootFolder')),
                    h('button', {
                      className: 'plw-iconbtn', title: t('collapseTree'), 'aria-label': t('collapseTree'),
                      onClick: () => { setTreeCollapsed(true) },
                    }, h(PanelToggleGlyph, { size: 14, collapsed: false }))),
                  tree),
            h('div', { className: 'plw-main' }, viewer())),
        menuActions(),
        dialogView(),
        toast === null ? null : h('div', { className: 'plw-toast plw-toast-ok' }, toast))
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
