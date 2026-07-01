// Knowledge base module

const kbModule = (() => {
  const KATEX_OPTS = { delimiters: [{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false},{left:'\\(',right:'\\)',display:false},{left:'\\[',right:'\\]',display:true}], throwOnError: false };

  function renderKbMarkdown(element, text) {
    if (typeof window.renderMarkdownContent === 'function') {
      window.renderMarkdownContent(element, text);
      return;
    }
    element.innerHTML = marked.parse(text);
    renderMathInElement(element, KATEX_OPTS);
  }

  async function loadList() {
    const files = await fetch('/api/kb').then(r => r.json());
    const list = document.getElementById('kb-list');
    list.innerHTML = '';
    files.forEach(f => {
      const li = document.createElement('li');
      const title = document.createElement('span');
      title.className = 'kb-item-title';
      title.textContent = f.name.replace('.md', '');
      const del = document.createElement('button');
      del.className = 'kb-delete';
      del.type = 'button';
      del.textContent = '删除';
      del.addEventListener('click', async e => {
        e.stopPropagation();
        if (!confirm(`删除知识库记录 "${f.name}"？`)) return;
        await fetch(`/api/kb/${encodeURIComponent(f.name)}`, { method: 'DELETE' });
        document.getElementById('kb-content').innerHTML = '';
        document.getElementById('kb-search-results').innerHTML = '';
        await loadList();
      });
      li.title = f.name;
      li.addEventListener('click', () => loadFile(f.name, li));
      li.append(title, del);
      list.appendChild(li);
    });
  }

  async function loadFile(name, li) {
    document.querySelectorAll('#kb-list li').forEach(x => x.classList.remove('active'));
    if (li) li.classList.add('active');
    document.getElementById('kb-search-results').innerHTML = '';
    const text = await fetch(`/api/kb/${encodeURIComponent(name)}`).then(r => r.text());
    const el = document.getElementById('kb-content');
    renderKbMarkdown(el, text);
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

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btn-kb-search').addEventListener('click', search);
    document.getElementById('kb-search').addEventListener('keydown', e => { if (e.key === 'Enter') search(); });
  });

  return { loadList, loadFile };
})();

window.kbModule = kbModule;
