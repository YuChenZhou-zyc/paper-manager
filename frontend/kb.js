// Knowledge base module

const kbModule = (() => {
  let kbMessages = [];

  async function loadList() {
    const files = await fetch('/api/kb').then(r => r.json());
    const list = document.getElementById('kb-list');
    list.innerHTML = '';
    files.forEach(f => {
      const li = document.createElement('li');
      li.textContent = f.name.replace('.md', '');
      li.title = f.name;
      li.addEventListener('click', () => loadFile(f.name, li));
      list.appendChild(li);
    });
  }

  async function loadFile(name, li) {
    document.querySelectorAll('#kb-list li').forEach(x => x.classList.remove('active'));
    if (li) li.classList.add('active');
    document.getElementById('kb-search-results').innerHTML = '';
    const text = await fetch(`/api/kb/${encodeURIComponent(name)}`).then(r => r.text());
    document.getElementById('kb-content').innerHTML = marked.parse(text);
  }

  async function search() {
    const q = document.getElementById('kb-search').value.trim();
    if (!q) return;
    const results = await fetch(`/api/kb/search?q=${encodeURIComponent(q)}`).then(r => r.json());
    document.getElementById('kb-list').innerHTML = '';
    const div = document.getElementById('kb-search-results');
    div.innerHTML = '';
    if (!results.length) { div.textContent = '无匹配结果'; return; }
    results.forEach(r => {
      const item = document.createElement('div');
      item.className = 'kb-result';
      item.innerHTML = `<strong>${r.file.replace('.md', '')}</strong><p>${r.snippet}</p>`;
      item.addEventListener('click', () => loadFile(r.file, null));
      div.appendChild(item);
    });
  }

  // KB chat
  async function sendKbMessage() {
    const input = document.getElementById('kb-input');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';

    kbMessages.push({ role: 'user', content: text });
    appendKbMsg('user', text);

    document.getElementById('btn-kb-send').disabled = true;
    const bubble = appendKbMsg('assistant', '');
    let full = '';

    const resp = await fetch('/api/kb/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: kbMessages }),
    });
    const reader = resp.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const raw = line.slice(6);
        if (raw === '[DONE]') break;
        const data = JSON.parse(raw);
        if (data.content) { full += data.content; bubble.innerHTML = marked.parse(full); }
      }
    }
    if (full) kbMessages.push({ role: 'assistant', content: full });
    document.getElementById('btn-kb-send').disabled = false;
  }

  function appendKbMsg(role, content) {
    const box = document.getElementById('kb-messages');
    const div = document.createElement('div');
    div.style.cssText = `margin:4px 0;font-size:12px;color:${role==='user'?'#4f6ef7':'#333'}`;
    div.innerHTML = role === 'user' ? `<b>问：</b>${content}` : `<b>答：</b>${content}`;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
    return div;
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btn-kb-search').addEventListener('click', search);
    document.getElementById('kb-search').addEventListener('keydown', e => { if (e.key === 'Enter') search(); });
    document.getElementById('btn-kb-send').addEventListener('click', sendKbMessage);
    document.getElementById('kb-input').addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); sendKbMessage(); }
    });
  });

  return { loadList, loadFile };
})();

window.kbModule = kbModule;
