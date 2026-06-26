// Chat panel logic

function genId() { return Math.random().toString(36).slice(2); }

function getHistory() {
  const p = window.appState.currentPaper;
  if (!p) return [];
  if (!window.appState.chatHistories[p]) window.appState.chatHistories[p] = [];
  return window.appState.chatHistories[p];
}

function addToHistory(role, content, isSummary = false) {
  const msg = { role, content, is_summary: isSummary, id: genId() };
  getHistory().push(msg);
  return msg;
}

// Citation state
let currentCitation = null;

function setCitation(text) {
  currentCitation = text;
  const bubble = document.getElementById('citation-bubble');
  const el = document.getElementById('citation-text');
  el.textContent = text.length > 150 ? text.slice(0, 150) + '…' : text;
  bubble.style.display = 'flex';
}

function clearCitation() {
  currentCitation = null;
  document.getElementById('citation-bubble').style.display = 'none';
  document.getElementById('citation-text').textContent = '';
}

document.addEventListener('pdf-text-selected', e => setCitation(e.detail.text));

async function sendMessage(content, isSummary = false) {
  const paper = window.appState.currentPaper;
  if (!paper) return;

  // Prepend citation if present
  let fullContent = content;
  if (currentCitation && !isSummary) {
    fullContent = `关于以下内容：\n> ${currentCitation}\n\n${content}`;
    clearCitation();
  }

  const btn = document.getElementById('btn-send');
  const sumBtn = document.getElementById('btn-summarize');
  btn.disabled = true;
  sumBtn.disabled = true;

  addToHistory('user', fullContent);
  window.appendMessageDOM('user', fullContent);

  const history = getHistory();
  const isFirst = history.filter(m => m.role === 'user').length === 1;
  const apiMessages = history
    .filter(m => m.role === 'user' || m.role === 'assistant')
    .map(m => ({ role: m.role, content: m.content }));

  const response = await window.streamChat('/api/chat', {
    paper_name: paper,
    messages: apiMessages,
    include_paper: isFirst,
  }, isSummary);

  if (response) addToHistory('assistant', response, isSummary);

  btn.disabled = false;
  sumBtn.disabled = false;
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
    sendMessage(text);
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

  document.getElementById('btn-citation-clear').addEventListener('click', clearCitation);
});

window.chatModule = { sendMessage };
