// PDF viewer - continuous scroll with text selection

const pdfViewer = (() => {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  const parseStatus = document.getElementById('parse-status');
  const container = document.getElementById('pdf-container');

  async function loadPaper(name) {
    container.innerHTML = '';
    parseStatus.textContent = '⏳ 加载中…';

    const pdfDoc = await pdfjsLib.getDocument(`/api/pdf/${encodeURIComponent(name)}`).promise;
    const containerWidth = container.clientWidth - 32;
    parseStatus.textContent = `共 ${pdfDoc.numPages} 页，加载中…`;

    for (let i = 1; i <= pdfDoc.numPages; i++) {
      const page = await pdfDoc.getPage(i);
      const vp1 = page.getViewport({ scale: 1 });
      const scale = Math.min(containerWidth / vp1.width, 1.8);
      const viewport = page.getViewport({ scale });

      const pageDiv = document.createElement('div');
      pageDiv.className = 'pdf-page';

      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      const tl = document.createElement('div');
      tl.className = 'text-layer';
      tl.style.width = viewport.width + 'px';
      tl.style.height = viewport.height + 'px';

      pageDiv.appendChild(canvas);
      pageDiv.appendChild(tl);
      container.appendChild(pageDiv);

      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      const tc = await page.getTextContent();
      pdfjsLib.renderTextLayer({ textContent: tc, container: tl, viewport, textDivs: [] });
    }

    parseStatus.textContent = `共 ${pdfDoc.numPages} 页`;

    const status = await fetch(`/api/pdf/${encodeURIComponent(name)}/parse_status`).then(r => r.json());
    if (status.status !== 'done') parsePaperStream(name);
  }

  // Text selection → notify chat panel
  container.addEventListener('mouseup', () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const text = sel.toString().trim();
    if (!text || !sel.anchorNode?.parentElement?.closest('.text-layer')) return;
    document.dispatchEvent(new CustomEvent('pdf-text-selected', { detail: { text } }));
  });

  // Clear citation if clicked outside text layer
  document.addEventListener('mousedown', e => {
    if (!e.target.closest('.text-layer') && !e.target.closest('#citation-bubble')) {
      if (window.getSelection()?.isCollapsed !== false) return;
    }
  });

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
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const data = JSON.parse(line.slice(6));
        if (data.status === 'done') parseStatus.textContent = '✓ 解析完成';
        if (data.status === 'error') parseStatus.textContent = '✗ ' + (data.msg || '解析失败');
      }
    }
  }

  return { loadPaper };
})();

window.pdfViewer = pdfViewer;
