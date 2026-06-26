// Global state
const state = {
  currentPaper: null,
  chatHistories: {},   // { paperName: [{role, content, is_summary, id}] }
  config: {},
};

// ── Init ────────────────────────────────────────────────────────────────────

async function init() {
  state.config = await fetch('/api/config/full').then(r => r.json());
  if (!state.config.workspace) {
    document.getElementById('modal-setup').style.display = 'flex';
  } else {
    await loadPapers();
  }
  bindUI();
}

async function loadPapers() {
  const papers = await fetch('/api/papers').then(r => r.json());
  const list = document.getElementById('paper-list');
  list.innerHTML = '';
  if (!papers.length) {
    list.innerHTML = '<li style="color:#aaa;font-style:italic;padding:12px">将 PDF 放入工作区的 PDFs/ 文件夹</li>';
    return;
  }
  papers.forEach(name => {
    const li = document.createElement('li');
    li.textContent = name;
    li.title = name;
    li.addEventListener('click', () => selectPaper(name));
    list.appendChild(li);
  });
}

async function selectPaper(name) {
  state.currentPaper = name;
  document.querySelectorAll('#paper-list li').forEach(li => {
    li.classList.toggle('active', li.textContent === name);
  });
  document.getElementById('chat-paper-name').textContent = name;
  document.getElementById('btn-summarize').disabled = false;
  document.getElementById('btn-save').disabled = false;
  document.getElementById('btn-send').disabled = false;
  document.getElementById('chat-input').disabled = false;
  renderChatHistory();
  window.pdfViewer.loadPaper(name);
}

// ── Tab switching ───────────────────────────────────────────────────────────

function bindUI() {
  // Tabs
  document.querySelectorAll('#center-tabs .tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
      document.getElementById('panel-' + btn.dataset.tab).classList.add('active');
      if (btn.dataset.tab === 'kb') window.kbModule.loadList();
    });
  });

  // Refresh
  document.getElementById('btn-refresh').addEventListener('click', loadPapers);

  // Settings
  document.getElementById('btn-settings').addEventListener('click', openSettings);
  document.getElementById('btn-settings-cancel').addEventListener('click', () => {
    document.getElementById('modal-settings').style.display = 'none';
  });
  document.getElementById('btn-settings-save').addEventListener('click', saveSettings);

  // Pick workspace in settings
  document.getElementById('btn-pick-workspace').addEventListener('click', async () => {
    const path = await window.pywebview?.api?.pick_folder?.() || prompt('工作区路径：');
    if (path) {
      document.getElementById('cfg-workspace').value = typeof path === 'string' ? path : path[0];
    }
  });

  // Reset prompt
  document.getElementById('btn-reset-prompt').addEventListener('click', async () => {
    const cfg = await fetch('/api/config/full').then(r => r.json());
    // Fetch default from server which has DEFAULT_SUMMARIZE_PROMPT
    document.getElementById('cfg-prompt').value = cfg.summarize_prompt;
  });

  // Setup modal
  document.getElementById('btn-setup-workspace').addEventListener('click', async () => {
    const path = await window.pywebview?.api?.pick_folder?.() || prompt('工作区路径：');
    if (!path) return;
    const p = typeof path === 'string' ? path : path[0];
    await fetch('/api/workspace/set', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: p }) });
    state.config = await fetch('/api/config/full').then(r => r.json());
    document.getElementById('modal-setup').style.display = 'none';
    await loadPapers();
  });

  // Save button
  document.getElementById('btn-save').addEventListener('click', openSaveModal);
  document.getElementById('btn-save-cancel').addEventListener('click', () => {
    document.getElementById('modal-save').style.display = 'none';
  });
  document.getElementById('btn-save-confirm').addEventListener('click', confirmSave);
}

// ── Settings ────────────────────────────────────────────────────────────────

async function openSettings() {
  const cfg = await fetch('/api/config/full').then(r => r.json());
  document.getElementById('cfg-workspace').value = cfg.workspace || '';
  document.getElementById('cfg-api-base').value = cfg.api_base || '';
  document.getElementById('cfg-api-key').value = cfg.api_key || '';
  document.getElementById('cfg-model').value = cfg.model || '';
  document.getElementById('cfg-prompt').value = cfg.summarize_prompt || '';
  document.getElementById('modal-settings').style.display = 'flex';
}

async function saveSettings() {
  const ws = document.getElementById('cfg-workspace').value.trim();
  if (ws && ws !== state.config.workspace) {
    await fetch('/api/workspace/set', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: ws }) });
  }
  await fetch('/api/config', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_base: document.getElementById('cfg-api-base').value.trim(),
      api_key: document.getElementById('cfg-api-key').value.trim(),
      model: document.getElementById('cfg-model').value.trim(),
      summarize_prompt: document.getElementById('cfg-prompt').value,
    }),
  });
  state.config = await fetch('/api/config/full').then(r => r.json());
  document.getElementById('modal-settings').style.display = 'none';
  if (ws && ws !== state.config.workspace) await loadPapers();
}

// ── Save dialog ──────────────────────────────────────────────────────────────

function openSaveModal() {
  if (!state.currentPaper) return;
  const msgs = state.chatHistories[state.currentPaper] || [];
  const list = document.getElementById('save-msg-list');
  list.innerHTML = '';

  // Summary messages first, then rest
  const summaries = msgs.filter(m => m.is_summary);
  const others = msgs.filter(m => !m.is_summary);

  [...summaries, ...others].forEach(msg => {
    const div = document.createElement('div');
    div.className = 'save-msg-item' + (msg.is_summary ? ' summary-item' : '');
    div.dataset.id = msg.id;
    const preview = msg.content.slice(0, 120).replace(/\n/g, ' ');
    const roleLabel = msg.role === 'user' ? '用户问' : (msg.is_summary ? '精读笔记' : 'AI 回答');
    div.innerHTML = `
      <input type="checkbox" ${msg.is_summary || msg.role === 'user' ? 'checked' : ''}>
      <div>
        <div class="msg-role">${roleLabel}</div>
        <div class="msg-preview">${preview}</div>
      </div>`;
    div.querySelector('input').addEventListener('change', e => e.stopPropagation());
    div.addEventListener('click', e => { if (e.target.tagName !== 'INPUT') div.querySelector('input').click(); });
    list.appendChild(div);
  });

  document.getElementById('modal-save').style.display = 'flex';
}

async function confirmSave() {
  const checked = [...document.querySelectorAll('#save-msg-list .save-msg-item')]
    .filter(d => d.querySelector('input').checked)
    .map(d => d.dataset.id);
  if (!checked.length) return;

  const msgs = state.chatHistories[state.currentPaper] || [];
  const toSave = [...msgs.filter(m => m.is_summary && checked.includes(m.id)),
                  ...msgs.filter(m => !m.is_summary && checked.includes(m.id))];

  await fetch('/api/summary/save', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ paper_name: state.currentPaper, messages: toSave }),
  });
  document.getElementById('modal-save').style.display = 'none';
  // Refresh KB list if visible
  if (document.querySelector('.tab.active[data-tab=kb]')) window.kbModule.loadList();
}

// ── Chat history rendering ───────────────────────────────────────────────────

function renderChatHistory() {
  const msgs = state.chatHistories[state.currentPaper] || [];
  const container = document.getElementById('messages');
  container.innerHTML = '';
  msgs.forEach(m => appendMessageDOM(m.role, m.content, m.is_summary));
}

function appendMessageDOM(role, content, isSummary = false) {
  const container = document.getElementById('messages');
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  if (role === 'assistant') {
    bubble.innerHTML = marked.parse(content);
    const copyBtn = document.createElement('button');
    copyBtn.className = 'msg-copy';
    copyBtn.textContent = '复制';
    copyBtn.addEventListener('click', () => navigator.clipboard.writeText(content));
    div.appendChild(bubble);
    div.appendChild(copyBtn);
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
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
  return bubble;
}

// ── Streaming helper ─────────────────────────────────────────────────────────

async function streamChat(endpoint, payload, isSummary = false) {
  const bubble = appendMessageDOM('assistant', '', isSummary);
  let fullContent = '';

  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop();
    for (const line of lines) {
      if (!line.startsWith('data: ')) continue;
      const raw = line.slice(6);
      if (raw === '[DONE]') break;
      try {
        const data = JSON.parse(raw);
        if (data.error) { bubble.textContent = '错误：' + data.error; return ''; }
        if (data.content) {
          fullContent += data.content;
          bubble.innerHTML = marked.parse(fullContent);
          document.getElementById('messages').scrollTop = 9999;
        }
      } catch {}
    }
  }
  return fullContent;
}

window.appState = state;
window.renderChatHistory = renderChatHistory;
window.appendMessageDOM = appendMessageDOM;
window.streamChat = streamChat;

document.addEventListener('DOMContentLoaded', init);
