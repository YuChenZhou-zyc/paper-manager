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

function getPaperHistory(paper, sessionId = null) {
  if (!paper) return [];
  const sessions = window.appState.chatSessions[paper] || [];
  const targetSessionId = sessionId || window.appState.activeChatSessionByPaper[paper] || window.appState.currentChatSessionId;
  const session = sessions.find(s => s.id === targetSessionId) || sessions[0] || null;
  if (session) {
    window.appState.chatHistories[paper] = session.messages;
    return session.messages;
  }
  if (!window.appState.chatHistories[paper]) window.appState.chatHistories[paper] = [];
  return window.appState.chatHistories[paper];
}

function getPaperSession(paper, sessionId = null) {
  const sessions = window.appState.chatSessions[paper] || [];
  const targetSessionId = sessionId || window.appState.activeChatSessionByPaper[paper] || window.appState.currentChatSessionId;
  return sessions.find(s => s.id === targetSessionId) || sessions[0] || null;
}

function getCurrentPaperSession() {
  return getPaperSession(window.appState.currentPaper);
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

function setActivePaperSession(sessionId, paper = window.appState.currentPaper) {
  const sessions = window.appState.chatSessions[paper] || [];
  const session = sessions.find(s => s.id === sessionId) || sessions[0] || null;
  const activeId = session?.id || null;
  window.appState.activeChatSessionByPaper[paper] = activeId;
  if (paper === window.appState.currentPaper) {
    window.appState.currentChatSessionId = activeId;
    window.appState.chatHistories[paper] = session ? session.messages : [];
    renderPaperSessionList();
  }
}

async function loadPaperChatSessions(paper) {
  const existing = window.appState.chatSessions[paper] || [];
  const hasPending = existing.some(session => (session.messages || []).some(m => m.is_pending));
  if (hasPending) {
    setActivePaperSession(window.appState.activeChatSessionByPaper[paper] || existing[0]?.id || null, paper);
    return;
  }
  const res = await fetch(`/api/chat/sessions?paper_name=${encodeURIComponent(paper)}`).then(r => r.json());
  const sessions = (res.sessions || []).map(normalizeSession);
  window.appState.chatSessions[paper] = sessions;
  setActivePaperSession(window.appState.activeChatSessionByPaper[paper] || sessions[0]?.id || null, paper);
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

async function saveCurrentPaperChatSession(paper = window.appState.currentPaper, sessionId = null) {
  const session = getPaperSession(paper, sessionId);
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
  if (paper === window.appState.currentPaper) renderPaperSessionList();
}

function addToHistory(role, content, isSummary = false, paper = window.appState.currentPaper, sessionId = null) {
  const msg = { role, content, is_summary: isSummary, id: genId() };
  getPaperHistory(paper, sessionId).push(msg);
  return msg;
}

function toApiMessages(history) {
  return history
    .filter(m => (m.role === 'user' || m.role === 'assistant') && m.content && !m.is_error)
    .map(m => ({ role: m.role, content: m.content }));
}

function setChatBusy(disabled, paper = window.appState.currentPaper, mode = window.appState.chatMode) {
  if (mode === 'kb') {
    window.appState.chatBusy.kb = disabled;
  } else if (paper) {
    window.appState.chatBusy.paper[paper] = disabled;
  }
  refreshChatBusyUI();
}

function refreshChatBusyUI() {
  const btn = document.getElementById('btn-send');
  const sumBtn = document.getElementById('btn-summarize');
  const isKb = window.appState.chatMode === 'kb';
  const paper = window.appState.currentPaper;
  const busy = isKb ? Boolean(window.appState.chatBusy.kb) : Boolean(paper && window.appState.chatBusy.paper[paper]);
  btn.disabled = busy || (!isKb && !paper);
  if (sumBtn) sumBtn.disabled = busy || !paper;
  if (sumBtn) sumBtn.classList.toggle('btn-loading', Boolean(!isKb && busy));
  document.querySelectorAll('.msg-regenerate').forEach(btn => { btn.disabled = busy; });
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
  setChatBusy(true, null, 'kb');
  try {
    result = await window.streamChat('/api/kb/chat', {
      messages: apiMessages,
    }, false, {
      messageId: assistantMsg.id,
      onRegenerate: () => regenerateKbMessage(assistantMsg.id),
    });
  } finally {
    setChatBusy(false, null, 'kb');
  }
  assistantMsg.is_error = Boolean(result.error);
  assistantMsg.content = result.content || result.error || '';
}

async function saveSummaryToKnowledgeBase(paper, assistantMsg) {
  const content = String(assistantMsg?.content || '').trim();
  if (!paper || !content || assistantMsg?.is_error) return;
  try {
    const saved = await fetch(`/api/summary/records?paper_name=${encodeURIComponent(paper)}`)
      .then(r => r.json())
      .then(data => data.records || [])
      .catch(() => []);
    const records = saved.filter(m => m.id !== assistantMsg.id);
    records.push({
      id: assistantMsg.id,
      role: 'assistant',
      content,
      is_summary: true,
      is_error: false,
    });
    await fetch('/api/summary/save', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({paper_name: paper, messages: records}),
    });
    if (document.querySelector('.tab.active[data-tab=kb]')) window.kbModule?.loadList?.();
  } catch (err) {
    console.warn('auto save summary failed', err);
  }
}

async function sendMessage(content, isSummary = false) {
  const paper = window.appState.currentPaper;
  if (!paper) return;
  const session = getCurrentPaperSession();
  const sessionId = session?.id || null;

  let fullContent = content;
  const citation = getCitation();
  if (citation && !isSummary) {
    fullContent = `关于以下内容：\n> ${citation}\n\n${content}`;
    clearCitation();
  }

  setChatBusy(true, paper, 'paper');

  const userMsg = addToHistory('user', fullContent, false, paper, sessionId);
  if (isSummary) userMsg.is_summary_prompt = true;
  window.appendMessageDOM('user', fullContent);
  await saveCurrentPaperChatSession(paper, sessionId);

  const history = getPaperHistory(paper, sessionId);
  const isFirst = history.filter(m => m.role === 'user').length === 1;
  const apiMessages = isSummary ? [{ role: 'user', content: fullContent }] : toApiMessages(history);
  const assistantMsg = addToHistory('assistant', '', isSummary, paper, sessionId);
  assistantMsg.is_pending = true;

  let result = { content: '', error: '' };
  try {
    result = await window.streamChat('/api/chat', {
      paper_name: paper,
      messages: apiMessages,
      include_paper: isSummary || isFirst,
    }, isSummary, {
      messageId: assistantMsg.id,
      onRegenerate: () => regeneratePaperMessage(assistantMsg.id),
      render: window.appState.currentPaper === paper && window.appState.currentChatSessionId === sessionId && window.appState.chatMode === 'paper',
      onContent: currentContent => {
        assistantMsg.content = currentContent;
        if (window.appState.currentPaper === paper && window.appState.currentChatSessionId === sessionId) {
          window.updateMessageDOM?.(assistantMsg.id, currentContent, { pending: true, streaming: true });
        }
      },
      onError: errorText => {
        assistantMsg.is_error = true;
        assistantMsg.content = assistantMsg.content || errorText;
        if (window.appState.currentPaper === paper && window.appState.currentChatSessionId === sessionId) {
          window.updateMessageDOM?.(assistantMsg.id, assistantMsg.content, { pending: false, error: errorText });
        }
      },
    });
  } finally {
    setChatBusy(false, paper, 'paper');
  }

  assistantMsg.is_error = Boolean(result.error);
  assistantMsg.content = result.content || result.error || '';
  assistantMsg.is_pending = false;
  if (window.appState.currentPaper === paper && window.appState.currentChatSessionId === sessionId) {
    window.updateMessageDOM?.(assistantMsg.id, assistantMsg.content, { pending: false, error: result.error });
  }
  await saveCurrentPaperChatSession(paper, sessionId);
  if (isSummary && !result.error) await saveSummaryToKnowledgeBase(paper, assistantMsg);
}

async function regeneratePaperMessage(messageId) {
  const paper = window.appState.currentPaper;
  if (!paper) return;
  const sessionId = window.appState.currentChatSessionId;
  const history = getPaperHistory(paper, sessionId);
  const idx = history.findIndex(m => m.id === messageId && m.role === 'assistant');
  if (idx < 0) return;
  const oldMsg = history[idx];
  const requestHistory = history.slice(0, idx);
  if (!requestHistory.some(m => m.role === 'user')) return;

  history.splice(idx);
  window.renderChatHistory();
  await saveCurrentPaperChatSession(paper, sessionId);

  const assistantMsg = addToHistory('assistant', '', oldMsg.is_summary, paper, sessionId);
  assistantMsg.is_pending = true;
  const isFirst = requestHistory.filter(m => m.role === 'user').length === 1;
  const summaryPrompt = oldMsg.is_summary ? [...requestHistory].reverse().find(m => m.role === 'user') : null;
  const apiMessages = oldMsg.is_summary && summaryPrompt
    ? [{ role: 'user', content: summaryPrompt.content }]
    : toApiMessages(requestHistory);
  let result = { content: '', error: '' };
  setChatBusy(true, paper, 'paper');
  try {
    result = await window.streamChat('/api/chat', {
      paper_name: paper,
      messages: apiMessages,
      include_paper: oldMsg.is_summary || isFirst,
    }, oldMsg.is_summary, {
      messageId: assistantMsg.id,
      onRegenerate: () => regeneratePaperMessage(assistantMsg.id),
      render: window.appState.currentPaper === paper && window.appState.currentChatSessionId === sessionId && window.appState.chatMode === 'paper',
      onContent: currentContent => {
        assistantMsg.content = currentContent;
        if (window.appState.currentPaper === paper && window.appState.currentChatSessionId === sessionId) {
          window.updateMessageDOM?.(assistantMsg.id, currentContent, { pending: true, streaming: true });
        }
      },
      onError: errorText => {
        assistantMsg.is_error = true;
        assistantMsg.content = assistantMsg.content || errorText;
        if (window.appState.currentPaper === paper && window.appState.currentChatSessionId === sessionId) {
          window.updateMessageDOM?.(assistantMsg.id, assistantMsg.content, { pending: false, error: errorText });
        }
      },
    });
  } finally {
    setChatBusy(false, paper, 'paper');
  }
  assistantMsg.is_error = Boolean(result.error);
  assistantMsg.content = result.content || result.error || '';
  assistantMsg.is_pending = false;
  if (window.appState.currentPaper === paper && window.appState.currentChatSessionId === sessionId) {
    window.updateMessageDOM?.(assistantMsg.id, assistantMsg.content, { pending: false, error: result.error });
  }
  await saveCurrentPaperChatSession(paper, sessionId);
  if (oldMsg.is_summary && !result.error) await saveSummaryToKnowledgeBase(paper, assistantMsg);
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
  setChatBusy(true, null, 'kb');
  try {
    result = await window.streamChat('/api/kb/chat', {
      messages: toApiMessages(requestHistory),
    }, false, {
      messageId: assistantMsg.id,
      onRegenerate: () => regenerateKbMessage(assistantMsg.id),
    });
  } finally {
    setChatBusy(false, null, 'kb');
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
    await sendMessage(prompt, true);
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
    refreshChatBusyUI();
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
  refreshChatBusyUI,
};
