// PDF viewer using native Edge viewer via iframe

const pdfViewer = (() => {
  const parseStatus = document.getElementById('parse-status');
  const container = document.getElementById('pdf-container');
  const backBtn = document.getElementById('btn-pdf-back');
  let currentName = null;
  let currentSrc = '';
  let frame = null;

  function setBackEnabled(enabled) {
    if (backBtn) backBtn.disabled = !enabled;
  }

  function resetToCurrentPaper() {
    if (!frame || !currentSrc) return;
    frame.src = currentSrc;
  }

  function goBack() {
    if (!frame || !currentName) return;
    try {
      frame.contentWindow.history.back();
    } catch (err) {
      resetToCurrentPaper();
    }
  }

  if (backBtn) backBtn.addEventListener('click', goBack);

  function loadPaper(name) {
    currentName = name;
    currentSrc = `/api/pdf/${encodeURIComponent(name)}`;
    container.innerHTML = '';
    parseStatus.textContent = '';
    frame = document.createElement('iframe');
    frame.src = currentSrc;
    // Keep PDF navigation inside the viewer; do not allow links to navigate the app or open popups.
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    frame.style.cssText = 'width:100%;height:100%;border:none;display:block;';
    container.appendChild(frame);
    setBackEnabled(true);
    fetch(`/api/pdf/${encodeURIComponent(name)}/parse_status`)
      .then(r => r.json())
      .then(s => { if (s.status !== 'done') parsePaperStream(name); });
  }

  async function parsePaperStream(name) {
    parseStatus.textContent = '⏳ 解析中…';
    const resp = await fetch(`/api/pdf/${encodeURIComponent(name)}/parse`, { method: 'POST' });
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
        const d = JSON.parse(line.slice(6));
        if (d.status === 'done') parseStatus.textContent = '✓ 解析完成';
        if (d.status === 'error') parseStatus.textContent = '✗ ' + (d.msg || '解析失败');
      }
    }
  }

  return { loadPaper, goBack };
})();

window.pdfViewer = pdfViewer;
