// Chat panel logic

function genId() { return Math.random().toString(36).slice(2); }

function ensureMessageId(msg) {
  if (!msg.id) msg.id = genId();
  return msg.id;
}

function getHistory() {
  const p = window.appState.currentPaper;
  if (!p) return [];
  if (!window.appState.chatHistories[p]) window.appState.chatHistories[p] = [];
  return window.appState.chatHistories[p];
}

function getCurrentPaperSession() {
  const paper = window.appState.currentPaper;
  const sessions = window.appState.chatSessions[paper] || [];
  return sessions.find(s => s.id === window.appState.currentChatSessionId) || null;
}

function normalizeSession(session) {
  if (!Array.isArray(session.messages)) session.messages = [];
  session.messages.forEach(ensureMessageId);
  return session;
}

function renderPaperSessionList() {
  const select = document.getElementById('chat-session-select');
  const newBtn = document.getElementById('btn-new-chat');
  const paper = window.appState.currentPaper;
  const sessions = window.appState.chatSessions[paper] || [];
  select.innerHTML = '';
  sessions.forEach(session => {
    const opt = document.createElement('option');
    opt.value = session.id;
    opt.textContent = session.title || '未命名对话';
    select.appendChild(opt);
  });
  select.value = window.appState.currentChatSessionId || '';
  select.disabled = !paper || !sessions.length;
  newBtn.disabled = !paper;
}

function setActivePaperSession(sessionId) {
  const paper = window.appState.currentPaper;
  const sessions = window.appState.chatSessions[paper] || [];
  const session = sessions.find(s => s.id === sessionId) || sessions[0] || null;
  window.appState.currentChatSessionId = session?.id || null;
  window.appState.chatHistories[paper] = session ? session.messages : [];
  renderPaperSessionList();
}

async function loadPaperChatSessions(paper) {
  const res = await fetch(`/api/chat/sessions?paper_name=${encodeURIComponent(paper)}`).then(r => r.json());
  const sessions = (res.sessions || []).map(normalizeSession);
  window.appState.chatSessions[paper] = sessions;
  setActivePaperSession(sessions[0]?.id || null);
}

async function createPaperChatSession() {
  const paper = window.appState.currentPaper;
  if (!paper) return;
  const res = await fetch('/api/chat/sessions', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({paper_name: paper}),
  }).then(r => r.json());
  const session = normalizeSession(res.session);
  window.appState.chatSessions[paper] = [session, ...(window.appState.chatSessions[paper] || [])];
  setActivePaperSession(session.id);
  window.renderChatHistory();
}

async function saveCurrentPaperChatSession() {
  const paper = window.appState.currentPaper;
  const session = getCurrentPaperSession();
  if (!paper || !session) return;
  const res = await fetch(`/api/chat/sessions/${encodeURIComponent(session.id)}`, {
    method: 'PUT',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({paper_name: paper, messages: session.messages}),
  }).then(r => r.json()).catch(() => null);
  if (!res?.session) return;
  session.title = res.session.title || session.title;
  session.created_at = res.session.created_at || session.created_at;
  session.updated_at = res.session.updated_at || session.updated_at;
  const sessions = window.appState.chatSessions[paper] || [];
  sessions.sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')));
  renderPaperSessionList();
}

function addToHistory(role, content, isSummary = false) {
  const msg = { role, content, is_summary: isSummary, id: genId() };
  getHistory().push(msg);
  return msg;
}

function toApiMessages(history) {
  return history
    .filter(m => (m.role === 'user' || m.role === 'assistant') && m.content && !m.is_error)
    .map(m => ({ role: m.role, content: m.content }));
}

function setChatBusy(disabled) {
  const btn = document.getElementById('btn-send');
  const sumBtn = document.getElementById('btn-summarize');
  btn.disabled = disabled;
  if (sumBtn) sumBtn.disabled = disabled;
  document.querySelectorAll('.msg-regenerate').forEach(btn => { btn.disabled = disabled; });
}

function getCitation() {
  return document.getElementById('citation-text').value.trim();
}

function clearCitation() {
  document.getElementById('citation-text').value = '';
  document.getElementById('citation-bubble').style.display = 'none';
}

function renderKbHistory() {
  const container = document.getElementById('messages');
  container.innerHTML = '';
  window.appState.kbHistory.forEach(m => window.appendMessageDOM(m.role, m.content, {
    id: ensureMessageId(m),
    onRegenerate: m.role === 'assistant' ? () => regenerateKbMessage(m.id) : null,
    autoScroll: false,
  }));
  window.scrollMessagesToBottom();
}

async function sendKbMessage(text) {
  const kb = window.appState.kbHistory;
  const userMsg = { role: 'user', content: text, id: genId() };
  kb.push(userMsg);
  window.appendMessageDOM('user', text, { id: userMsg.id });

  const apiMessages = toApiMessages(kb);
  const assistantMsg = { role: 'assistant', content: '', id: genId() };
  kb.push(assistantMsg);

  let result = { content: '', error: '' };
  setChatBusy(true);
  try {
    result = await window.streamChat('/api/kb/chat', {
      messages: apiMessages,
    }, false, {
      messageId: assistantMsg.id,
      onRegenerate: () => regenerateKbMessage(assistantMsg.id),
    });
  } finally {
    setChatBusy(false);
  }
  assistantMsg.is_error = Boolean(result.error);
  assistantMsg.content = result.content || result.error || '';
}

async function sendMessage(content, isSummary = false) {
  const paper = window.appState.currentPaper;
  if (!paper) return;

  let fullContent = content;
  const citation = getCitation();
  if (citation && !isSummary) {
    fullContent = `关于以下内容：\n> ${citation}\n\n${content}`;
    clearCitation();
  }

  setChatBusy(true);

  addToHistory('user', fullContent);
  window.appendMessageDOM('user', fullContent);
  await saveCurrentPaperChatSession();

  const history = getHistory();
  const isFirst = history.filter(m => m.role === 'user').length === 1;
  const apiMessages = toApiMessages(history);
  const assistantMsg = addToHistory('assistant', '', isSummary);

  let result = { content: '', error: '' };
  try {
    result = await window.streamChat('/api/chat', {
      paper_name: paper,
      messages: apiMessages,
      include_paper: isFirst,
    }, isSummary, {
      messageId: assistantMsg.id,
      onRegenerate: () => regeneratePaperMessage(assistantMsg.id),
    });
  } finally {
    setChatBusy(false);
  }

  assistantMsg.is_error = Boolean(result.error);
  assistantMsg.content = result.content || result.error || '';
  await saveCurrentPaperChatSession();
}

async function regeneratePaperMessage(messageId) {
  const paper = window.appState.currentPaper;
  if (!paper) return;
  const history = getHistory();
  const idx = history.findIndex(m => m.id === messageId && m.role === 'assistant');
  if (idx < 0) return;
  const oldMsg = history[idx];
  const requestHistory = history.slice(0, idx);
  if (!requestHistory.some(m => m.role === 'user')) return;

  history.splice(idx);
  window.renderChatHistory();
  await saveCurrentPaperChatSession();

  const assistantMsg = addToHistory('assistant', '', oldMsg.is_summary);
  const isFirst = requestHistory.filter(m => m.role === 'user').length === 1;
  let result = { content: '', error: '' };
  setChatBusy(true);
  try {
    result = await window.streamChat('/api/chat', {
      paper_name: paper,
      messages: toApiMessages(requestHistory),
      include_paper: isFirst,
    }, oldMsg.is_summary, {
      messageId: assistantMsg.id,
      onRegenerate: () => regeneratePaperMessage(assistantMsg.id),
    });
  } finally {
    setChatBusy(false);
  }
  assistantMsg.is_error = Boolean(result.error);
  assistantMsg.content = result.content || result.error || '';
  await saveCurrentPaperChatSession();
}

async function regenerateKbMessage(messageId) {
  const kb = window.appState.kbHistory;
  const idx = kb.findIndex(m => m.id === messageId && m.role === 'assistant');
  if (idx < 0) return;
  const requestHistory = kb.slice(0, idx);
  if (!requestHistory.some(m => m.role === 'user')) return;

  kb.splice(idx);
  renderKbHistory();

  const assistantMsg = { role: 'assistant', content: '', id: genId() };
  kb.push(assistantMsg);
  let result = { content: '', error: '' };
  setChatBusy(true);
  try {
    result = await window.streamChat('/api/kb/chat', {
      messages: toApiMessages(requestHistory),
    }, false, {
      messageId: assistantMsg.id,
      onRegenerate: () => regenerateKbMessage(assistantMsg.id),
    });
  } finally {
    setChatBusy(false);
  }
  assistantMsg.is_error = Boolean(result.error);
  assistantMsg.content = result.content || result.error || '';
}

document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('chat-input');
  const btn = document.getElementById('btn-send');
  const sumBtn = document.getElementById('btn-summarize');

  btn.addEventListener('click', () => {
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    input.style.height = 'auto';
    if (window.appState.chatMode === 'kb') {
      sendKbMessage(text);
    } else {
      sendMessage(text);
    }
  });

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); btn.click(); }
    setTimeout(() => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 120) + 'px'; }, 0);
  });

  sumBtn.addEventListener('click', async () => {
    const cfg = window.appState.config;
    const prompt = cfg.summarize_prompt || '请精读这篇论文并生成结构化笔记。';
    input.value = '';
    sumBtn.classList.add('btn-loading');
    await sendMessage(prompt, true);
    sumBtn.classList.remove('btn-loading');
  });

  const citeBtn = document.getElementById('btn-cite');
  citeBtn.addEventListener('mousedown', e => e.preventDefault());
  citeBtn.addEventListener('click', async () => {
    const frame = document.querySelector('#pdf-container iframe');
    try { if (frame?.contentDocument) frame.contentDocument.execCommand('copy'); } catch(e) {}
    await new Promise(r => setTimeout(r, 80));
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (!text) return;
      document.getElementById('citation-text').value = text;
      document.getElementById('citation-bubble').style.display = 'flex';
    } catch(e) {}
  });
  document.getElementById('btn-citation-clear').addEventListener('click', clearCitation);
  document.getElementById('chat-session-select').addEventListener('change', e => {
    setActivePaperSession(e.target.value);
    window.renderChatHistory();
  });
  document.getElementById('btn-new-chat').addEventListener('click', createPaperChatSession);
});

window.chatModule = {
  sendMessage,
  renderKbHistory,
  regeneratePaperMessage,
  regenerateKbMessage,
  loadPaperChatSessions,
  createPaperChatSession,
  saveCurrentPaperChatSession,
};
