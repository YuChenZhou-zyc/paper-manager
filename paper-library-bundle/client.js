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
.plw-btn-primary { border-color: transparent; background: var(--dsw-alias-brand-primary); color: #fff; }
.plw-btn-primary:hover { filter: brightness(1.08); background: var(--dsw-alias-brand-primary); }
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
.plw-split { display: flex; min-height: 0; align-items: stretch; }
.plw-pdfpane { flex: 1.25; min-width: 0; border-right: 1px solid var(--dsw-alias-border-l1); display: flex; flex-direction: column; }
.plw-pdfpane iframe { flex: 1; width: 100%; border: none; background: var(--dsw-alias-bg-layer-2); }
.plw-pdfbar { display: flex; align-items: center; gap: 8px; padding: 4px 10px; border-bottom: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); font-size: 11.5px; flex: none; }
.plw-notepane { flex: 1; min-width: 0; overflow-y: auto; }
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

    /**
     * The 论文库 main panel: library tree on the left, note viewer on the
     * right, search over the knowledge base, arXiv download, and Git sync.
     * @param props - the synthesized `t` and the injected face.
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
      const [dialog, setDialog] = useState(null)
      const [menu, setMenu] = useState(null)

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

      // The tree renders root papers, folders, then the notes index below.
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
          h('span', { className: 'plw-row-name', title: entry.name }, entry.name.replace(/\.md$/i, '')))))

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
        const isPaper = selected.kind === 'paper'
        const displayName = selected.name.split('/').pop().replace(/\.md$/i, '')
        const askAi = () => {
          const text = t('askAiPrompt').replace('{paper}', selected.name)
          void navigator.clipboard?.writeText(text).then(
            () => { setToast(t('copyPromptDone')) },
            () => { setToast(text) },
          )
        }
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
              h('button', { className: 'plw-btn plw-btn-primary', onClick: askAi }, t('copyPrompt')),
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
          h('div', { className: 'plw-split' },
            h('div', { className: 'plw-pdfpane' },
              h('div', { className: 'plw-pdfbar' }, `${displayName} · PDF`),
              h('iframe', {
                src: `paper-library/pdf?name=${encodeURIComponent(selected.name)}`,
                title: selected.name,
              })),
            h('div', { className: 'plw-notepane' },
              note === null
                ? h('div', { className: 'plw-empty' },
                    h('div', { className: 'plw-empty-title' }, t('noNoteTitle')),
                    h('div', { style: { marginBottom: 12 } }, t('noNoteHint')),
                    h('button', { className: 'plw-btn plw-btn-primary', onClick: askAi }, t('copyPrompt')))
                : h('div', { className: 'plw-note' },
                  h('div', { className: 'plw-notebody' }, h(MarkdownView, { content: note.content }))))))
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
          h('button', { className: 'plw-btn', onClick: () => { setDialog({ type: 'download' }) } }, t('downloadPaper')),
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
        h('div', { className: 'plw-body' },
          h('div', { className: 'plw-side' },
            h('div', { className: 'plw-side-count' }, t('rootFolder')),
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
        }, PaperPanel)), 'paper-library: main panel')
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
