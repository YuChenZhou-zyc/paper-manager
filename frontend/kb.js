// Knowledge base module

const kbModule = (() => {
  const KATEX_OPTS = {
    delimiters: [
      {left:'$$',right:'$$',display:true},
      {left:'$',right:'$',display:false},
      {left:'\\(',right:'\\)',display:false},
      {left:'\\[',right:'\\]',display:true},
    ],
    throwOnError: false,
  };

  function renderKbMarkdown(element, text) {
    if (typeof window.renderMarkdownContent === 'function') {
      window.renderMarkdownContent(element, text);
      return;
    }
    const md = window.markdownit({ html: false, linkify: true, typographer: false, breaks: false });
    element.classList.add('vscode-markdown');
    element.innerHTML = md.render(text);
    renderMathInElement(element, KATEX_OPTS);
  }

  function kbFileUrl(name) {
    return `/api/kb/${String(name).split('/').map(encodeURIComponent).join('/')}`;
  }

  function makeKbFileLi(file) {
    const li = document.createElement('li');
    li.className = 'kb-file-item';
    li.title = file.name;

    const title = document.createElement('span');
    title.className = 'kb-item-title';
    title.textContent = (file.display || file.name.split('/').pop()).replace(/\.md$/i, '');

    const del = document.createElement('button');
    del.className = 'kb-delete';
    del.type = 'button';
    del.textContent = '删除';
    del.addEventListener('click', async e => {
      e.stopPropagation();
      if (!confirm(`删除知识库记录 "${file.name}"？`)) return;
      await fetch(kbFileUrl(file.name), { method: 'DELETE' });
      document.getElementById('kb-content').innerHTML = '';
      document.getElementById('kb-search-results').innerHTML = '';
      await loadList();
    });

    li.addEventListener('click', () => loadFile(file.name, li));
    li.append(title, del);
    return li;
  }

  function renderFolder(list, folder, files) {
    const li = document.createElement('li');
    li.className = 'kb-folder-item open';

    const header = document.createElement('div');
    header.className = 'kb-folder-header';
    const icon = document.createElement('span');
    icon.className = 'folder-icon';
    icon.textContent = '▾';
    const title = document.createElement('span');
    title.className = 'kb-item-title';
    title.textContent = folder;
    header.append(icon, title);

    const ul = document.createElement('ul');
    ul.className = 'kb-folder-files';
    files
      .sort((a, b) => a.name.localeCompare(b.name))
      .forEach(file => ul.appendChild(makeKbFileLi(file)));

    header.addEventListener('click', () => {
      li.classList.toggle('open');
      icon.textContent = li.classList.contains('open') ? '▾' : '▸';
    });

    li.append(header, ul);
    list.appendChild(li);
  }

  async function loadList() {
    const files = await fetch('/api/kb').then(r => r.json());
    const list = document.getElementById('kb-list');
    list.innerHTML = '';

    const rootFiles = files.filter(f => !f.folder);
    const folderMap = {};
    files.filter(f => f.folder).forEach(file => {
      if (!folderMap[file.folder]) folderMap[file.folder] = [];
      folderMap[file.folder].push(file);
    });

    rootFiles
      .sort((a, b) => a.name.localeCompare(b.name))
      .forEach(file => list.appendChild(makeKbFileLi(file)));
    Object.entries(folderMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .forEach(([folder, folderFiles]) => renderFolder(list, folder, folderFiles));
  }

  async function loadFile(name, li) {
    document.querySelectorAll('#kb-list li').forEach(x => x.classList.remove('active'));
    if (li) li.classList.add('active');
    document.getElementById('kb-search-results').innerHTML = '';
    const text = await fetch(kbFileUrl(name)).then(r => r.text());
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
    if (!results.length) {
      div.textContent = '无匹配结果';
      return;
    }
    results.forEach(r => {
      const item = document.createElement('div');
      item.className = 'kb-result';
      item.innerHTML = `<strong>${r.file.replace(/\.md$/i, '')}</strong><p>${r.snippet}</p>`;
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
