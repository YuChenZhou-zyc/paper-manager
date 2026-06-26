// PDF viewer using native Edge viewer via iframe

const pdfViewer = (() => {
  const parseStatus = document.getElementById('parse-status');
  const container = document.getElementById('pdf-container');

  function loadPaper(name) {
    container.innerHTML = '';
    parseStatus.textContent = '';
    const frame = document.createElement('iframe');
    frame.src = `/api/pdf/${encodeURIComponent(name)}`;
    frame.style.cssText = 'width:100%;height:100%;border:none;display:block;';
    container.appendChild(frame);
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

  return { loadPaper };
})();

window.pdfViewer = pdfViewer;
