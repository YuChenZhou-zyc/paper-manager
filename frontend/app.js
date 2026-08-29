// Global state
const state = {
  currentPaper: null,
  chatHistories: {},
  chatSessions: {},
  currentChatSessionId: null,
  activeChatSessionByPaper: {},
  kbHistory: [],
  config: {},
  chatMode: 'paper',
  chatBusy: { paper: {}, kb: false },
};

// ── Context menu ────────────────────────────────────────────────────────────

let _ctx = null;
let _saveModalRecords = [];

function currentFolderOf(path) {
  const parts = String(path || '').split('/');
  parts.pop();
  return parts.join('/');
}

function normalizeFolderName(name) {
  return String(name || '')
    .replace(/\\/g, '/')
    .split('/')
    .map(part => part.replace(/[<>:"|?*]+/g, '_').trim())
    .join('/')
    .replace(/^\/+|\/+$/g, '');
}

function getMoveFolders() {
  return [...new Set([...document.querySelectorAll('.folder-header')].map(h => h.dataset.path).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
}

function openMoveModal() {
  if (!_ctx || _ctx.type !== 'file') return;
  const select = document.getElementById('move-folder-select');
  const input = document.getElementById('move-folder-new');
  const currentFolder = currentFolderOf(_ctx.path);
  select.innerHTML = '';
  const rootOpt = document.createElement('option');
  rootOpt.value = '';
  rootOpt.textContent = '根目录';
  select.appendChild(rootOpt);
  getMoveFolders().forEach(folder => {
    const opt = document.createElement('option');
    opt.value = folder;
    opt.textContent = folder;
    select.appendChild(opt);
  });
  select.value = currentFolder;
  input.value = '';
  document.getElementById('modal-move').style.display = 'flex';
  setTimeout(() => input.focus(), 0);
}

async function confirmMoveFile() {
  if (!_ctx || _ctx.type !== 'file') return;
  const select = document.getElementById('move-folder-select');
  const input = document.getElementById('move-folder-new');
  const src = _ctx.path;
  const destFolder = normalizeFolderName(input.value) || normalizeFolderName(select.value);
  if (destFolder && destFolder.split('/').some(part => !part || part === '.' || part === '..')) {
    alert('文件夹名称无效');
    return;
  }
  if (destFolder === currentFolderOf(src)) {
    document.getElementById('modal-move').style.display = 'none';
    return;
  }
  await fetch('/api/file/move', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({src, folder: destFolder}),
  });
  document.getElementById('modal-move').style.display = 'none';
  const movedPath = destFolder ? `${destFolder}/${src.split('/').pop()}` : src.split('/').pop();
  const wasOpen = state.currentPaper === src;
  if (wasOpen) state.currentPaper = null;
  await loadPapers();
  if (wasOpen) await selectPaper(movedPath);
}

function initCtxMenu() {
  const menu = document.getElementById('ctx-menu');

  document.getElementById('paper-list').addEventListener('contextmenu', e => {
    e.preventDefault();
    const paper = e.target.closest('.paper-item');
    const folder = e.target.closest('.folder-header');
    if (paper) {
      _ctx = { type: 'file', path: paper.dataset.name };
      document.getElementById('ctx-move').style.display = '';
    } else if (folder) {
      _ctx = { type: 'folder', path: folder.dataset.path };
      document.getElementById('ctx-move').style.display = 'none';
    } else return;
    menu.style.left = e.clientX + 'px';
    menu.style.top = e.clientY + 'px';
    menu.style.display = 'block';
  });

  document.addEventListener('click', () => { menu.style.display = 'none'; });

  document.getElementById('ctx-rename').addEventListener('click', async () => {
    if (!_ctx) return;
    const oldName = _ctx.path.split('/').pop();
    const baseName = _ctx.type === 'file' ? oldName.replace(/\.pdf$/i, '') : oldName;
    const newBase = prompt('新名称：', baseName);
    if (!newBase || newBase === baseName) return;
    const newName = _ctx.type === 'file' ? newBase + '.pdf' : newBase;
    await fetch('/api/file/rename', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({old: _ctx.path, new: newName}) });
    const wasOpen = _ctx.type === 'file' && state.currentPaper === _ctx.path;
    if (wasOpen) {
      const parts = _ctx.path.split('/');
      parts[parts.length - 1] = newName;
      const newPath = parts.join('/');
      if (state.chatHistories[_ctx.path]) {
        state.chatHistories[newPath] = state.chatHistories[_ctx.path];
        delete state.chatHistories[_ctx.path];
      }
      state.currentPaper = null;
      await loadPapers();
      selectPaper(newPath);
    } else {
      if (state.currentPaper === _ctx.path) state.currentPaper = null;
      await loadPapers();
    }
  });

  document.getElementById('ctx-delete').addEventListener('click', async () => {
    if (!_ctx) return;
    if (!confirm(`删除 "${_ctx.path.split('/').pop()}"？`)) return;
    await fetch('/api/file/delete', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({path: _ctx.path}) });
    if (state.currentPaper?.startsWith(_ctx.path)) state.currentPaper = null;
    await loadPapers();
  });

  document.getElementById('ctx-move').addEventListener('click', async () => {
    if (!_ctx || _ctx.type !== 'file') return;
    openMoveModal();
    return;
    const folders = [...document.querySelectorAll('.folder-header')].map(h => h.dataset.path);
    const dest = prompt('移动到文件夹（留空为根目录）：\n可选：' + (folders.join(', ') || '（无文件夹）'));
    if (dest === null) return;
    await fetch('/api/file/move', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({src: _ctx.path, folder: dest.trim()}) });
    if (state.currentPaper === _ctx.path) state.currentPaper = null;
    await loadPapers();
  });
}

// ── Init ────────────────────────────────────────────────────────────────────

async function init() {
  initCtxMenu();
  state.config = await fetch('/api/config/full').then(r => r.json());
  applyChatFontSize(state.config.chat_font_size);
  if (!state.config.workspace) {
    document.getElementById('modal-setup').style.display = 'flex';
  } else {
    await loadPapers();
  }
  bindUI();
}

async function loadPapers() {
  const items = await fetch('/api/papers').then(r => r.json());
  const list = document.getElementById('paper-list');
  list.innerHTML = '';

  const folderMap = {}; // folderPath -> {display, papers[]}
  items.filter(i => i.is_folder && !i.folder).forEach(f => {
    if (!folderMap[f.name]) folderMap[f.name] = { display: f.display, papers: [] };
  });
  items.filter(i => !i.is_folder && i.folder).forEach(p => {
    const top = p.folder.split('/')[0];
    if (!folderMap[top]) folderMap[top] = { display: top, papers: [] };
    if (p.folder === top) folderMap[top].papers.push(p);
  });

  const papers = items.filter(i => !i.is_folder);
  if (!papers.length && !Object.keys(folderMap).length) {
    list.innerHTML = '<li style="color:#aaa;font-style:italic;padding:12px">将 PDF 放入工作区的 PDFs/ 文件夹</li>';
    return;
  }

  papers.filter(p => !p.folder).forEach(p => list.appendChild(makePaperLi(p)));

  Object.entries(folderMap).sort(([a], [b]) => a.localeCompare(b)).forEach(([key, {display, papers: fps}]) => {
    const li = document.createElement('li');
    li.className = 'folder-item open';
    const hdr = document.createElement('div');
    hdr.className = 'folder-header';
    hdr.dataset.path = key;
    hdr.innerHTML = `<span class="folder-icon">▾</span>${display}`;
    const ul = document.createElement('ul');
    ul.className = 'folder-papers';
    if (fps.length) {
      fps.forEach(p => ul.appendChild(makePaperLi(p)));
    } else {
      const empty = document.createElement('li');
      empty.style.cssText = 'padding:4px 10px;font-size:12px;color:#aaa;font-style:italic';
      empty.textContent = '空文件夹';
      ul.appendChild(empty);
    }
    hdr.addEventListener('click', () => {
      li.classList.toggle('open');
      hdr.querySelector('.folder-icon').textContent = li.classList.contains('open') ? '▾' : '▸';
    });
    li.append(hdr, ul);
    list.appendChild(li);
  });

  // Update arxiv folder select
  const sel = document.getElementById('arxiv-folder');
  sel.innerHTML = '<option value="">根目录</option>';
  Object.keys(folderMap).sort().forEach(f => {
    sel.innerHTML += `<option value="${f}">${f}</option>`;
  });
}

function makePaperLi(paper) {
  const li = document.createElement('li');
  li.className = 'paper-item';
  li.dataset.name = paper.name;
  li.textContent = paper.display;
  li.title = paper.name;
  li.addEventListener('click', () => selectPaper(paper.name));
  return li;
}

function extractArxivId(value) {
  const match = String(value || '').trim().match(/(\d{4}\.\d{4,5}(?:v\d+)?)/);
  return match ? match[1] : '';
}

function arxivPdfUrl(arxivId) {
  return `https://arxiv.org/pdf/${arxivId}`;
}

function normalizeArxivInput() {
  const input = document.getElementById('arxiv-input');
  const arxivId = extractArxivId(input.value);
  if (arxivId) input.value = arxivPdfUrl(arxivId);
  return arxivId;
}

function normalizePdfFilename(name, fallback) {
  let filename = String(name || '').trim();
  if (!filename) filename = fallback;
  filename = filename.replace(/[<>:"/\\|?*]+/g, '_').replace(/\s+/g, ' ').trim();
  if (!filename.toLowerCase().endsWith('.pdf')) filename += '.pdf';
  return filename;
}

async function selectPaper(name) {
  state.currentPaper = name;
  document.querySelectorAll('#paper-list .paper-item').forEach(li => {
    li.classList.toggle('active', li.dataset.name === name);
  });
  document.getElementById('chat-paper-name').textContent = name.split('/').pop();
  document.getElementById('btn-summarize').disabled = false;
  document.getElementById('btn-save').disabled = false;
  document.getElementById('btn-send').disabled = false;
  document.getElementById('chat-input').disabled = false;
  await window.chatModule?.loadPaperChatSessions?.(name);
  renderChatHistory();
  window.chatModule?.refreshChatBusyUI?.();
  window.pdfViewer.loadPaper(name);
}

// ── Tab switching ───────────────────────────────────────────────────────────

function bindUI() {
  document.querySelectorAll('#center-tabs .tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
      document.getElementById('panel-' + btn.dataset.tab).classList.add('active');
      if (btn.dataset.tab === 'kb') window.kbModule.loadList();
    });
  });

  document.getElementById('btn-refresh').addEventListener('click', loadPapers);

  document.querySelectorAll('.mode-tab').forEach(btn => {
    btn.addEventListener('click', () => switchChatMode(btn.dataset.mode));
  });

  // Sidebar collapse
  document.getElementById('btn-toggle-sidebar').addEventListener('click', () => {
    const sidebar = document.getElementById('sidebar');
    const collapsed = sidebar.classList.toggle('collapsed');
    document.documentElement.style.setProperty('--sidebar-w', collapsed ? '0px' : '220px');
  });

  // New folder
  document.getElementById('btn-new-folder').addEventListener('click', async () => {
    const name = prompt('文件夹名称：');
    if (!name?.trim()) return;
    await fetch('/api/folder/create', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({name: name.trim()}) });
    await loadPapers();
  });

  // ArXiv download
  document.getElementById('btn-arxiv-dl').addEventListener('click', async () => {
    const input = document.getElementById('arxiv-input');
    const arxivId = normalizeArxivInput();
    const url = input.value.trim();
    let folder = document.getElementById('arxiv-folder').value;
    if (!url) return;
    if (!arxivId) { alert('无效的 arXiv ID 或链接'); return; }
    const filenameInput = prompt('保存文件名：', `${arxivId}.pdf`);
    if (filenameInput === null) return;
    const filename = normalizePdfFilename(filenameInput, `${arxivId}.pdf`);
    folder = JSON.stringify({folder, filename});
    const btn = document.getElementById('btn-arxiv-dl');
    btn.disabled = true; btn.classList.add('btn-loading');
    const res = await fetch('/api/arxiv/download', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({url, folder}) }).then(r => r.json()).catch(() => ({error: '网络错误'}));
    btn.disabled = false; btn.classList.remove('btn-loading'); btn.textContent = '↓';
    if (res.error) { alert(res.error); return; }
    document.getElementById('arxiv-input').value = '';
    await loadPapers();
    if (res.name) selectPaper(res.name);
  });
  document.getElementById('arxiv-input').addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('btn-arxiv-dl').click(); });
  document.getElementById('arxiv-input').addEventListener('blur', normalizeArxivInput);

  // Panel resize
  let _drag = null;
  document.querySelectorAll('.resize-handle').forEach(h => {
    h.addEventListener('mousedown', e => {
      _drag = h.id;
      e.preventDefault();
      const frame = document.querySelector('#pdf-container iframe');
      if (frame) frame.style.pointerEvents = 'none';
    });
  });
  document.addEventListener('mousemove', e => {
    if (!_drag) return;
    const root = document.documentElement;
    if (_drag === 'handle-l') {
      root.style.setProperty('--sidebar-w', Math.max(100, Math.min(400, e.clientX)) + 'px');
    } else {
      root.style.setProperty('--chat-w', Math.max(200, window.innerWidth - e.clientX) + 'px');
    }
  });
  document.addEventListener('mouseup', () => {
    if (_drag) {
      _drag = null;
      const frame = document.querySelector('#pdf-container iframe');
      if (frame) frame.style.pointerEvents = '';
    }
  });

  // Settings
  document.getElementById('btn-settings').addEventListener('click', openSettings);
  document.getElementById('btn-settings-cancel').addEventListener('click', () => {
    document.getElementById('modal-settings').style.display = 'none';
  });
  document.getElementById('btn-settings-save').addEventListener('click', saveSettings);
  document.getElementById('btn-sync-refresh').addEventListener('click', refreshSyncStatus);
  document.getElementById('btn-sync-init').addEventListener('click', initSyncRepo);
  document.getElementById('btn-sync-save-remote').addEventListener('click', saveSyncRemote);
  document.getElementById('btn-sync-run').addEventListener('click', runSync);
  document.getElementById('btn-pick-workspace').addEventListener('click', async () => {
    const path = await window.pywebview?.api?.pick_folder?.() || prompt('工作区路径：');
    if (path) document.getElementById('cfg-workspace').value = typeof path === 'string' ? path : path[0];
  });
  document.getElementById('btn-reset-prompt').addEventListener('click', async () => {
    const cfg = await fetch('/api/config/full').then(r => r.json());
    document.getElementById('cfg-prompt').value = cfg.summarize_prompt;
  });

  // Setup modal
  document.getElementById('btn-setup-workspace').addEventListener('click', async () => {
    const path = await window.pywebview?.api?.pick_folder?.() || prompt('工作区路径：');
    if (!path) return;
    const p = typeof path === 'string' ? path : path[0];
    await fetch('/api/workspace/set', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({path: p}) });
    state.config = await fetch('/api/config/full').then(r => r.json());
    document.getElementById('modal-setup').style.display = 'none';
    await loadPapers();
  });

  document.getElementById('btn-save').addEventListener('click', openSaveModal);
  document.getElementById('btn-save-cancel').addEventListener('click', () => {
    document.getElementById('modal-save').style.display = 'none';
  });
  document.getElementById('btn-save-confirm').addEventListener('click', confirmSave);
  document.getElementById('btn-move-cancel').addEventListener('click', () => {
    document.getElementById('modal-move').style.display = 'none';
  });
  document.getElementById('btn-move-confirm').addEventListener('click', confirmMoveFile);
  document.getElementById('move-folder-new').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      confirmMoveFile();
    }
  });
}

// ── Settings ────────────────────────────────────────────────────────────────

async function openSettings() {
  const cfg = await fetch('/api/config/full').then(r => r.json());
  ensureThinkingModeControl();
  ensureChatFontSizeControl();
  document.getElementById('cfg-workspace').value = cfg.workspace || '';
  document.getElementById('cfg-git-remote').value = cfg.git_remote || '';
  document.getElementById('cfg-api-base').value = cfg.api_base || '';
  document.getElementById('cfg-api-key').value = cfg.api_key || '';
  document.getElementById('cfg-model').value = cfg.model || '';
  document.getElementById('cfg-thinking-mode').value = cfg.thinking_mode || 'disabled';
  document.getElementById('cfg-chat-font-size').value = String(normalizeChatFontSize(cfg.chat_font_size));
  document.getElementById('cfg-prompt').value = cfg.summarize_prompt || '';
  document.getElementById('modal-settings').style.display = 'flex';
  refreshSyncStatus();
}

function normalizeChatFontSize(value) {
  const size = Number.parseInt(value, 10);
  return Number.isFinite(size) ? Math.min(18, Math.max(12, size)) : 13;
}

function applyChatFontSize(value) {
  const size = normalizeChatFontSize(value);
  document.documentElement.style.setProperty('--chat-font-size', `${size}px`);
  return size;
}

function ensureChatFontSizeControl() {
  if (document.getElementById('cfg-chat-font-size')) return;
  const modelInput = document.getElementById('cfg-model');
  const modelLabel = modelInput?.closest('label');
  const promptInput = document.getElementById('cfg-prompt');
  const promptLabel = promptInput?.closest('label');
  if (!modelLabel || !promptLabel) return;

  const label = document.createElement('label');
  label.textContent = '聊天字号';
  const select = document.createElement('select');
  select.id = 'cfg-chat-font-size';
  for (let size = 12; size <= 18; size++) {
    const option = document.createElement('option');
    option.value = String(size);
    option.textContent = `${size}px`;
    select.appendChild(option);
  }
  select.addEventListener('change', () => applyChatFontSize(select.value));
  label.appendChild(select);
  promptLabel.parentNode.insertBefore(label, promptLabel);
}

function ensureThinkingModeControl() {
  if (document.getElementById('cfg-thinking-mode')) return;
  const modelInput = document.getElementById('cfg-model');
  const modelLabel = modelInput?.closest('label');
  const promptInput = document.getElementById('cfg-prompt');
  const promptLabel = promptInput?.closest('label');
  if (!modelLabel || !promptLabel) return;

  const label = document.createElement('label');
  label.textContent = '思考模式';
  const select = document.createElement('select');
  select.id = 'cfg-thinking-mode';
  [
    ['disabled', '关闭'],
    ['high', '开启（high）'],
    ['max', '开启（max）'],
  ].forEach(([value, text]) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = text;
    select.appendChild(option);
  });
  label.appendChild(select);
  promptLabel.parentNode.insertBefore(label, promptLabel);
}

function renderSyncStatus(data, logs = []) {
  const box = document.getElementById('sync-status');
  if (!box) return;
  if (!data?.ok) {
    box.textContent = data?.error || '无法读取同步状态';
    return;
  }
  const lines = [
    `工作区: ${data.workspace || '-'}`,
    `Git 仓库: ${data.initialized ? '已初始化' : '未初始化'}`,
    `分支: ${data.branch || '-'}`,
    `远程: ${data.remote || '-'}`,
    `本地变更: ${data.dirty ? `${data.changes.length} 项` : '无'}`,
    `最近提交: ${data.last_commit || '-'}`,
  ];
  if (logs.length) {
    lines.push('', '操作日志:');
    logs.forEach(log => {
      lines.push(`$ ${log.cmd}`);
      if (log.out) lines.push(log.out);
      if (log.err) lines.push(log.err);
    });
  }
  box.textContent = lines.join('\n');
}

async function refreshSyncStatus() {
  const data = await fetch('/api/sync/status').then(r => r.json()).catch(err => ({ok: false, error: String(err)}));
  renderSyncStatus(data);
}

async function initSyncRepo() {
  const remote = document.getElementById('cfg-git-remote').value.trim();
  const data = await fetch('/api/sync/init', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({remote}),
  }).then(r => r.json()).catch(err => ({ok: false, error: String(err)}));
  renderSyncStatus(data.status || data, data.logs || []);
}

async function saveSyncRemote() {
  const remote = document.getElementById('cfg-git-remote').value.trim();
  const data = await fetch('/api/sync/remote', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({remote}),
  }).then(r => r.json()).catch(err => ({ok: false, error: String(err)}));
  renderSyncStatus(data.status || data, data.logs || []);
}

async function runSync() {
  const btn = document.getElementById('btn-sync-run');
  const remote = document.getElementById('cfg-git-remote').value.trim();
  btn.disabled = true;
  btn.classList.add('btn-loading');
  const data = await fetch('/api/sync/run', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({remote}),
  }).then(r => r.json()).catch(err => ({ok: false, error: String(err)}));
  btn.disabled = false;
  btn.classList.remove('btn-loading');
  renderSyncStatus(data.status || data, data.logs || []);
}

async function saveSettings() {
  const ws = document.getElementById('cfg-workspace').value.trim();
  if (ws && ws !== state.config.workspace) {
    await fetch('/api/workspace/set', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({path: ws}) });
  }
  await fetch('/api/config', {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      api_base: document.getElementById('cfg-api-base').value.trim(),
      api_key: document.getElementById('cfg-api-key').value.trim(),
      model: document.getElementById('cfg-model').value.trim(),
      thinking_mode: document.getElementById('cfg-thinking-mode')?.value || 'disabled',
      chat_font_size: applyChatFontSize(document.getElementById('cfg-chat-font-size')?.value),
      git_remote: document.getElementById('cfg-git-remote').value.trim(),
      summarize_prompt: document.getElementById('cfg-prompt').value,
    }),
  });
  state.config = await fetch('/api/config/full').then(r => r.json());
  document.getElementById('modal-settings').style.display = 'none';
  if (ws && ws !== state.config.workspace) await loadPapers();
}

// ── Save dialog ──────────────────────────────────────────────────────────────

function getSaveRecordRoleLabel(msg) {
  if (msg.legacy) return '旧版保存内容';
  if (msg.role === 'user') return '用户问';
  return msg.is_summary ? '精读笔记' : 'AI 回答';
}

function makeSaveMsgItem(msg) {
  const div = document.createElement('div');
  div.className = 'save-msg-item' + (msg.is_summary ? ' summary-item' : '') + (msg.saved ? ' saved-item' : '');
  div.dataset.id = msg.id;
  const preview = (msg.content || '').slice(0, 160).replace(/\n/g, ' ');
  const statusLabel = msg.saved ? '已保存' : '待保存';
  div.innerHTML = `<input type="checkbox" ${msg.checked ? 'checked' : ''}><div><div class="msg-role">${getSaveRecordRoleLabel(msg)} · ${statusLabel}</div><div class="msg-preview">${preview}</div></div>`;
  div.querySelector('input').addEventListener('change', e => e.stopPropagation());
  div.addEventListener('click', e => { if (e.target.tagName !== 'INPUT') div.querySelector('input').click(); });
  return div;
}

async function openSaveModal() {
  if (!state.currentPaper) return;
  const msgs = state.chatHistories[state.currentPaper] || [];
  const list = document.getElementById('save-msg-list');
  list.innerHTML = '<div class="save-msg-empty">正在读取已保存记录...</div>';
  document.getElementById('modal-save').style.display = 'flex';
  const saved = await fetch(`/api/summary/records?paper_name=${encodeURIComponent(state.currentPaper)}`)
    .then(r => r.json())
    .then(data => data.records || [])
    .catch(() => []);
  const savedIds = new Set(saved.map(m => m.id));
  const current = [...msgs.filter(m => m.is_summary), ...msgs.filter(m => !m.is_summary)]
    .filter(m => m.content && !savedIds.has(m.id))
    .map(m => ({...m, saved: false, checked: Boolean(m.is_summary || m.role === 'user')}));
  _saveModalRecords = [
    ...saved.map(m => ({...m, saved: true, checked: true})),
    ...current,
  ];
  list.innerHTML = '';
  if (!_saveModalRecords.length) {
    list.innerHTML = '<div class="save-msg-empty">当前没有可保存的聊天记录</div>';
    return;
  }
  _saveModalRecords.forEach(msg => list.appendChild(makeSaveMsgItem(msg)));
  return;
  list.innerHTML = '';
  [...msgs.filter(m => m.is_summary), ...msgs.filter(m => !m.is_summary)].forEach(msg => {
    const div = document.createElement('div');
    div.className = 'save-msg-item' + (msg.is_summary ? ' summary-item' : '');
    div.dataset.id = msg.id;
    const preview = msg.content.slice(0, 120).replace(/\n/g, ' ');
    const roleLabel = msg.role === 'user' ? '用户问' : (msg.is_summary ? '精读笔记' : 'AI 回答');
    div.innerHTML = `<input type="checkbox" ${msg.is_summary || msg.role === 'user' ? 'checked' : ''}><div><div class="msg-role">${roleLabel}</div><div class="msg-preview">${preview}</div></div>`;
    div.querySelector('input').addEventListener('change', e => e.stopPropagation());
    div.addEventListener('click', e => { if (e.target.tagName !== 'INPUT') div.querySelector('input').click(); });
    list.appendChild(div);
  });
  document.getElementById('modal-save').style.display = 'flex';
}

async function confirmSave() {
  const checked = [...document.querySelectorAll('#save-msg-list .save-msg-item')]
    .filter(d => d.querySelector('input').checked).map(d => d.dataset.id);
  const selectedRecords = _saveModalRecords.filter(m => checked.includes(m.id));
  await fetch('/api/summary/save', {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({paper_name: state.currentPaper, messages: selectedRecords}),
  });
  document.getElementById('modal-save').style.display = 'none';
  if (document.querySelector('.tab.active[data-tab=kb]')) window.kbModule.loadList();
  return;
  if (!checked.length) return;
  const msgs = state.chatHistories[state.currentPaper] || [];
  const toSave = [...msgs.filter(m => m.is_summary && checked.includes(m.id)),
                  ...msgs.filter(m => !m.is_summary && checked.includes(m.id))];
  await fetch('/api/summary/save', {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({paper_name: state.currentPaper, messages: toSave}),
  });
  document.getElementById('modal-save').style.display = 'none';
  if (document.querySelector('.tab.active[data-tab=kb]')) window.kbModule.loadList();
}

// ── Chat history rendering ───────────────────────────────────────────────────

function renderChatHistory() {
  const msgs = state.chatHistories[state.currentPaper] || [];
  const container = document.getElementById('messages');
  container.innerHTML = '';
  msgs.forEach(m => appendMessageDOM(m.role, m.content, {
    isSummary: m.is_summary,
    id: m.id,
    onRegenerate: m.role === 'assistant' ? () => window.chatModule?.regeneratePaperMessage?.(m.id) : null,
    isPending: m.is_pending,
    autoScroll: false,
  }));
  scrollMessagesToBottom();
}

function scrollMessagesToBottom() {
  const container = document.getElementById('messages');
  container.scrollTop = container.scrollHeight;
}

const mathDelimiters = [
  {left:'$$',right:'$$',display:true},
  {left:'$',right:'$',display:false},
  {left:'\\(',right:'\\)',display:false},
  {left:'\\[',right:'\\]',display:true},
];

function looksLikeLatex(text) {
  return /\\[a-zA-Z]+|[_^{}=<>]/.test(text);
}

function stripMathTextBlocks(text) {
  return String(text || '').replace(/\\text\{[^{}]*\}/g, '');
}

function isInvalidMathCapture(formula, display) {
  const text = String(formula || '');
  const withoutTextBlocks = stripMathTextBlocks(text);
  if (!text.trim() || !looksLikeLatex(text)) return true;
  if (!display && /[\r\n]/.test(text)) return true;
  if (text.length > 1200) return true;
  if (/(^|\n)\s{0,3}#{1,6}\s|(^|\n)\s*[-*+]\s+\S|\*\*/.test(text)) return true;
  if (/[\u4e00-\u9fff]{6,}/.test(withoutTextBlocks)) return true;
  return false;
}

function normalizeParenthesizedMath(content) {
  let output = '';
  let i = 0;
  while (i < content.length) {
    if (content[i] !== '(' || (i > 0 && content[i - 1] === '\\')) {
      output += content[i++];
      continue;
    }

    let depth = 1;
    let j = i + 1;
    while (j < content.length && depth > 0) {
      if (content[j] === '(' && content[j - 1] !== '\\') depth++;
      else if (content[j] === ')' && content[j - 1] !== '\\') depth--;
      j++;
    }
    if (depth !== 0) {
      output += content[i++];
      continue;
    }

    const body = content.slice(i + 1, j - 1).trim();
    const before = i === 0 ? '' : content[i - 1];
    const after = j >= content.length ? '' : content[j];
    const boundaryBefore = !before || /[\s\uFF0C\u3002\uFF1B\uFF1A\u3001,.!?;:\[{\n]/.test(before);
    const boundaryAfter = !after || /[\s\uFF0C\u3002\uFF1B\uFF1A\u3001,.!?;:\]}\n]/.test(after);
    const shouldConvert = body && body.length <= 500 && boundaryBefore && boundaryAfter && looksLikeLatex(body);

    output += shouldConvert ? `$${body}$` : content.slice(i, j);
    i = j;
  }
  return output;
}

function normalizeMixedMathLines(content) {
  return String(content || '').split('\n').map(line => {
    const indentMatch = line.match(/^(\s*)/);
    const indent = indentMatch ? indentMatch[1] : '';
    const body = line.slice(indent.length).trim();
    if (!body || body.startsWith('|') || body.startsWith('```')) return line;

    const dollarPositions = [];
    for (let i = 0; i < body.length; i++) {
      if (body[i] === '$' && !isEscaped(body, i)) dollarPositions.push(i);
    }
    if (dollarPositions.length !== 2) return line;

    const first = dollarPositions[0];
    const second = dollarPositions[1];
    const before = body.slice(0, first).trim();
    const inside = body.slice(first + 1, second).trim();
    const after = body.slice(second + 1).trim();
    const formulaHeadMatch = before.match(/^(.*?)([A-Za-z\\][A-Za-z0-9\\{}\^_\s=+\-*/(),.]*=\s*)$/);
    const leadText = (formulaHeadMatch?.[1] || '').trimEnd();
    const formulaHead = (formulaHeadMatch?.[2] || before).trim();
    const trailingMath = after && looksLikeLatex(after) && /^[\\A-Za-z0-9_^{},+\-*/=<>()[\]\s.]+$/.test(after);
    const merged = `${formulaHead} ${inside} ${after}`.trim().replace(/\s+/g, ' ');
    const formulaLikeLine = formulaHead && inside && trailingMath && looksLikeLatex(merged);

    if (!formulaLikeLine || !trailingMath) return line;
    const formulaBlock = `${indent}$$\n${merged}\n${indent}$$`;
    return leadText ? `${indent}${leadText}\n${formulaBlock}` : formulaBlock;
  }).join('\n');
}

function normalizeMarkdownMath(content) {
  if (!content) return '';
  return normalizeMixedMathLines(normalizeParenthesizedMath(content))
    .replace(/(^|\n)([ \t]*)\[\s*([\s\S]*?\\[a-zA-Z]+[\s\S]*?)\s*\](?=\s*(?:\n|$))/g, (match, prefix, indent, body) => {
      const formula = body.trim();
      return looksLikeLatex(formula) ? `${prefix}${indent}$$\n${formula}\n$$` : match;
    })
    .replace(/(^|[^!\\])\[\s*([^\[\]\n]*\\[a-zA-Z]+[^\[\]\n]*)\s*\]/g, (match, prefix, body) => {
      const formula = body.trim();
      return looksLikeLatex(formula) ? `${prefix}$${formula}$` : match;
    });
}

const markdownRenderer = window.markdownit({
  html: false,
  linkify: true,
  typographer: false,
  breaks: false,
});

function isEscaped(text, index) {
  let slashCount = 0;
  let i = index - 1;
  while (i >= 0 && text[i] === '\\') {
    slashCount++;
    i--;
  }
  return slashCount % 2 === 1;
}

function findClosingDelimiter(text, start, delimiter) {
  let i = start;
  while (i < text.length) {
    if (text.startsWith(delimiter, i) && !isEscaped(text, i)) return i;
    i++;
  }
  return -1;
}

function findClosingInlineDollar(text, start) {
  let i = start;
  while (i < text.length) {
    if (text[i] === '\n' || text[i] === '\r') return -1;
    if (text[i] === '$' && !isEscaped(text, i)) return i;
    i++;
  }
  return -1;
}

function stripUnescapedDollars(text) {
  let output = '';
  for (let i = 0; i < String(text || '').length; i++) {
    if (text[i] === '$' && !isEscaped(text, i)) continue;
    output += text[i];
  }
  return output;
}

function normalizeLatexFormula(formula) {
  return stripUnescapedDollars(String(formula || ''))
    .trim()
    // Models sometimes omit the delimiter after \left/\right, e.g. \left\sum ... \right =.
    .replace(/\\left\s*(\\(?:sum|prod|int|gamma|epsilon|varepsilon|mathbb|mathbf|mathrm|text|operatorname|hat|tilde|bar|overline|underline|frac)\b)/g,
      (_, command) => `\\left[ ${command}`)
    .replace(/\\right\s*(?=[=,.;:!?]|$)/g, '\\right]')
    .replace(/\\hat\{([^{}]+)\}([A-Za-z])\b/g, '\\hat{$1}_$2')
    .replace(/\\text\{([^{}]+)\}\s*\{\s*\\text\{([^{}]+)\}\s*\}/g, '\\text{$1}_{\\text{$2}}')
    .replace(/\\mathrm\{([^{}]+)\}\s*\{\s*\\mathrm\{([^{}]+)\}\s*\}/g, '\\mathrm{$1}_{\\mathrm{$2}}');
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function extractMathSegments(markdown) {
  const segments = [];
  let output = '';
  let i = 0;
  while (i < markdown.length) {
    const token = `@@PAPERAPP_MATH_${segments.length}@@`;

    if (markdown.startsWith('$$', i) && !isEscaped(markdown, i)) {
      const end = findClosingDelimiter(markdown, i + 2, '$$');
      if (end >= 0) {
        const formula = normalizeLatexFormula(markdown.slice(i + 2, end));
        if (!isInvalidMathCapture(formula, true)) {
          segments.push({ token, formula, display: true });
          output += `\n\n${token}\n\n`;
          i = end + 2;
          continue;
        }
      }
    }

    if (markdown.startsWith('\\[', i) && !isEscaped(markdown, i)) {
      const end = findClosingDelimiter(markdown, i + 2, '\\]');
      if (end >= 0) {
        const formula = normalizeLatexFormula(markdown.slice(i + 2, end));
        if (!isInvalidMathCapture(formula, true)) {
          segments.push({ token, formula, display: true });
          output += `\n\n${token}\n\n`;
          i = end + 2;
          continue;
        }
      }
    }

    if (markdown.startsWith('\\(', i) && !isEscaped(markdown, i)) {
      const end = findClosingDelimiter(markdown, i + 2, '\\)');
      if (end >= 0) {
        const formula = normalizeLatexFormula(markdown.slice(i + 2, end));
        if (!isInvalidMathCapture(formula, false)) {
          segments.push({ token, formula, display: false });
          output += token;
          i = end + 2;
          continue;
        }
      }
    }

    if (markdown[i] === '$' && markdown[i + 1] !== '$' && !isEscaped(markdown, i)) {
      const next = markdown[i + 1] || '';
      if (!/\s|\d/.test(next)) {
        const end = findClosingInlineDollar(markdown, i + 1);
        if (end >= 0 && !/\s/.test(markdown[end - 1] || '')) {
          const formula = normalizeLatexFormula(markdown.slice(i + 1, end));
          if (!isInvalidMathCapture(formula, false)) {
            segments.push({ token, formula, display: false });
            output += token;
            i = end + 1;
            continue;
          }
        }
      }
    }

    output += markdown[i];
    i++;
  }
  return { markdown: output, segments };
}

function renderKatexSegment(segment) {
  try {
    return katex.renderToString(segment.formula, {
      displayMode: segment.display,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    });
  } catch (err) {
    const escaped = escapeHtml(segment.formula);
    return segment.display ? `<pre><code>${escaped}</code></pre>` : `<code>${escaped}</code>`;
  }
}

function renderMarkdownContent(element, content) {
  const normalized = normalizeMarkdownMath(content);
  const extracted = extractMathSegments(normalized);
  let html = markdownRenderer.render(extracted.markdown);
  extracted.segments.forEach(segment => {
    const rendered = renderKatexSegment(segment);
    html = html
      .replace(`<p>${segment.token}</p>`, rendered)
      .replace(`<p>${segment.token}\n</p>`, rendered)
      .split(segment.token).join(rendered);
  });
  element.classList.add('vscode-markdown');
  element.innerHTML = html;
}

window.renderMarkdownContent = renderMarkdownContent;

function getReasoningPanel(bubble, create = false) {
  const msg = bubble?.closest?.('.msg');
  if (!msg) return null;
  let panel = [...msg.children].find(child => child.classList?.contains('reasoning-panel'));
  if (panel || !create) return panel;

  panel = document.createElement('details');
  panel.className = 'reasoning-panel';
  const summary = document.createElement('summary');
  summary.textContent = '查看思考过程';
  const content = document.createElement('div');
  content.className = 'reasoning-content vscode-markdown';
  panel.append(summary, content);
  msg.insertBefore(panel, bubble);
  return panel;
}

function updateReasoningPanel(bubble, reasoning, render = true) {
  const text = String(reasoning || '');
  if (!text) return;
  const panel = getReasoningPanel(bubble, true);
  if (!panel) return;
  const content = panel.querySelector('.reasoning-content');
  content.dataset.rawContent = text;
  if (render) {
    renderMarkdownContent(content, text);
  } else {
    content.textContent = text;
  }
}

function appendMessageDOM(role, content, options = {}) {
  if (typeof options === 'boolean') options = { isSummary: options };
  const {
    isSummary = false,
    id = null,
    onRegenerate = null,
    isPending = false,
    autoScroll = true,
    reasoning = '',
  } = options;
  const container = document.getElementById('messages');
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  if (id) div.dataset.id = id;
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.dataset.rawContent = content || '';
  if (role === 'assistant') {
    renderMarkdownContent(bubble, content);
    const actions = document.createElement('div');
    actions.className = 'msg-actions';
    const copyBtn = document.createElement('button');
    copyBtn.className = 'msg-copy';
    copyBtn.textContent = '复制';
    copyBtn.addEventListener('click', () => navigator.clipboard.writeText(bubble.dataset.rawContent || bubble.innerText || content));
    actions.appendChild(copyBtn);
    if (onRegenerate) {
      const regenBtn = document.createElement('button');
      regenBtn.className = 'msg-regenerate';
      regenBtn.type = 'button';
      regenBtn.textContent = '重新回答';
      regenBtn.addEventListener('click', onRegenerate);
      actions.appendChild(regenBtn);
    }
    div.appendChild(bubble);
    div.appendChild(actions);
    updateReasoningPanel(bubble, reasoning);
  } else {
    bubble.textContent = content;
    div.appendChild(bubble);
  }
  if (isSummary) {
    const label = document.createElement('div');
    label.className = 'msg-label';
    label.textContent = '精读笔记';
    div.insertBefore(label, div.firstChild);
  }
  if (isPending) bubble.classList.add('loading-dots');
  container.appendChild(div);
  if (autoScroll) scrollMessagesToBottom();
  return bubble;
}

function updateMessageDOM(messageId, content, options = {}) {
  if (!messageId) return;
  const msg = [...document.querySelectorAll('#messages .msg')].find(el => el.dataset.id === messageId);
  const bubble = msg?.querySelector('.bubble');
  if (!bubble) return;
  const { pending = false, error = null, reasoning = null, streaming = false } = options;
  if (reasoning) updateReasoningPanel(bubble, reasoning, !streaming);
  bubble.dataset.rawContent = content || '';
  if (error && !content) {
    bubble.textContent = error;
  } else if (streaming) {
    bubble.textContent = content || '';
  } else {
    renderMarkdownContent(bubble, content || '');
    if (error) {
      const errLine = document.createElement('p');
      errLine.className = 'stream-error';
      errLine.textContent = error;
      bubble.appendChild(errLine);
    }
  }
  bubble.classList.toggle('loading-dots', Boolean(pending));
}

// ── Streaming helper ─────────────────────────────────────────────────────────

async function streamChat(endpoint, payload, isSummary = false, options = {}) {
  let bubble;
  if (options.render === false) {
    bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.dataset.rawContent = '';
  } else {
    bubble = appendMessageDOM('assistant', '', {
      isSummary,
      id: options.messageId,
      onRegenerate: options.onRegenerate,
      autoScroll: options.autoScroll ?? false,
    });
  }
  bubble.classList.add('loading-dots');
  let fullContent = '';
  let fullReasoning = '';
  try {
    const resp = await fetch(endpoint, { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload) });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n'); buf = lines.pop();
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const raw = line.slice(6);
        if (raw === '[DONE]') break;
        try {
          const data = JSON.parse(raw);
          if (data.error) {
            const errorText = '错误：' + data.error;
            bubble.classList.remove('loading-dots');
            bubble.textContent = errorText;
            options.onError?.(errorText, fullContent);
            return { content: fullContent, error: errorText };
          }
          if (data.reasoning) {
            fullReasoning += data.reasoning;
            updateReasoningPanel(bubble, fullReasoning, false);
            options.onReasoning?.(fullReasoning, data.reasoning);
          }
          if (data.content) {
            bubble.classList.remove('loading-dots');
            fullContent += data.content;
            bubble.dataset.rawContent = fullContent;
            bubble.textContent = fullContent;
            options.onContent?.(fullContent, data.content);
          }
        } catch {}
      }
    }
  } catch (err) {
    const errorText = '错误：' + (err?.message || err);
    bubble.classList.remove('loading-dots');
    if (fullContent) {
      const errLine = document.createElement('p');
      errLine.className = 'stream-error';
      errLine.textContent = errorText;
      bubble.appendChild(errLine);
    } else {
      bubble.textContent = errorText;
    }
    options.onError?.(errorText, fullContent);
    return { content: fullContent, error: errorText };
  } finally {
    bubble.classList.remove('loading-dots');
  }
  if (fullReasoning) updateReasoningPanel(bubble, fullReasoning, true);
  renderMarkdownContent(bubble, fullContent || '');
  return { content: fullContent, error: null };
}

window.appState = state;
window.renderChatHistory = renderChatHistory;
window.appendMessageDOM = appendMessageDOM;
window.updateMessageDOM = updateMessageDOM;
window.streamChat = streamChat;
window.scrollMessagesToBottom = scrollMessagesToBottom;

function switchChatMode(mode) {
  state.chatMode = mode;
  document.querySelectorAll('.mode-tab').forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
  const isPaper = mode === 'paper';
  document.getElementById('chat-paper-name').style.display = isPaper ? '' : 'none';
  document.getElementById('paper-actions').style.display = isPaper ? '' : 'none';
  document.getElementById('chat-session-row').style.display = isPaper ? '' : 'none';
  document.getElementById('btn-cite').style.display = isPaper ? '' : 'none';
  document.getElementById('citation-bubble').style.display = 'none';
  document.getElementById('chat-input').disabled = false;
  document.getElementById('btn-send').disabled = false;
  if (isPaper) {
    renderChatHistory();
    if (!state.currentPaper) {
      document.getElementById('chat-input').disabled = true;
      document.getElementById('btn-send').disabled = true;
    }
  } else {
    window.chatModule.renderKbHistory();
  }
  window.chatModule?.refreshChatBusyUI?.();
}

window.switchChatMode = switchChatMode;

document.addEventListener('DOMContentLoaded', init);
