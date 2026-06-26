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
  window.appState.kbHistory.forEach(m => window.appendMessageDOM(m.role, m.content));
}

async function sendKbMessage(text) {
  const kb = window.appState.kbHistory;
  kb.push({ role: 'user', content: text });
  window.appendMessageDOM('user', text);

  const btn = document.getElementById('btn-send');
  btn.disabled = true;

  const bubble = window.appendMessageDOM('assistant', '');
  bubble.classList.add('loading-dots');
  let full = '';

  const resp = await fetch('/api/kb/chat', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: kb }),
  });
  const reader = resp.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n'); buf = lines.pop();
    for (const line of lines) {
      if (!line.startsWith('data: ')) continue;
      const raw = line.slice(6);
      if (raw === '[DONE]') break;
      try {
        const data = JSON.parse(raw);
        if (data.content) {
          bubble.classList.remove('loading-dots');
          full += data.content;
          bubble.innerHTML = marked.parse(full);
          renderMathInElement(bubble, { delimiters: [{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false},{left:'\\(',right:'\\)',display:false},{left:'\\[',right:'\\]',display:true}], throwOnError: false });
          document.getElementById('messages').scrollTop = 9999;
        }
      } catch {}
    }
  }
  if (full) kb.push({ role: 'assistant', content: full });
  btn.disabled = false;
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
});

window.chatModule = { sendMessage, renderKbHistory };
