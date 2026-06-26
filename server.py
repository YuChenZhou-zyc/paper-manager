import json
import pathlib
import threading
from datetime import datetime
from flask import Flask, Response, jsonify, request, send_file, stream_with_context
from openai import OpenAI
import config
import pdf_utils

app = Flask(__name__, static_folder='frontend', static_url_path='')

_parse_status: dict[str, str] = {}  # name -> 'parsing' | 'done' | 'error'
_parse_lock = threading.Lock()


def workspace() -> pathlib.Path:
    return pathlib.Path(config.load()['workspace'])


def summaries_dir() -> pathlib.Path:
    return workspace() / 'summaries'


# ── static ──────────────────────────────────────────────────────────────────

@app.route('/')
def index():
    return app.send_static_file('index.html')


# ── config ───────────────────────────────────────────────────────────────────

@app.route('/api/config', methods=['GET', 'POST'])
def api_config():
    if request.method == 'GET':
        cfg = config.load()
        cfg.pop('api_key', None)  # don't expose key on GET listing
        return jsonify(cfg)
    data = config.load()
    data.update(request.json)
    config.save(data)
    return jsonify({'ok': True})


@app.route('/api/config/full', methods=['GET'])
def api_config_full():
    return jsonify(config.load())


@app.route('/api/workspace/set', methods=['POST'])
def api_workspace_set():
    path = pathlib.Path(request.json['path'])
    for sub in ('PDFs', 'summaries', '.cache'):
        (path / sub).mkdir(parents=True, exist_ok=True)
    cfg = config.load()
    cfg['workspace'] = str(path)
    config.save(cfg)
    return jsonify({'ok': True})


# ── papers ───────────────────────────────────────────────────────────────────

@app.route('/api/papers')
def api_papers():
    ws = workspace()
    if not ws or not ws.exists():
        return jsonify([])
    pdfs = sorted((ws / 'PDFs').glob('*.pdf'), key=lambda p: p.name.lower())
    return jsonify([p.name for p in pdfs])


@app.route('/api/pdf/<path:name>')
def api_pdf(name):
    path = workspace() / 'PDFs' / name
    return send_file(str(path), mimetype='application/pdf')


@app.route('/api/pdf/<path:name>/parse', methods=['POST'])
def api_pdf_parse(name):
    """Start async parse; returns SSE stream of progress events."""
    ws = workspace()

    def generate():
        with _parse_lock:
            if _parse_status.get(name) == 'parsing':
                yield 'data: {"status":"already_parsing"}\n\n'
                return
            _parse_status[name] = 'parsing'

        yield 'data: {"status":"started"}\n\n'
        try:
            pdf_utils.get_paper_markdown(name, ws)
            _parse_status[name] = 'done'
            yield 'data: {"status":"done"}\n\n'
        except Exception as e:
            _parse_status[name] = 'error'
            yield f'data: {json.dumps({"status": "error", "msg": str(e)})}\n\n'

    return Response(stream_with_context(generate()), mimetype='text/event-stream',
                    headers={'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no'})


@app.route('/api/pdf/<path:name>/parse_status')
def api_pdf_parse_status(name):
    ws = workspace()
    cache_path = ws / '.cache' / (pathlib.Path(name).stem + '.md')
    if cache_path.exists():
        return jsonify({'status': 'done'})
    return jsonify({'status': _parse_status.get(name, 'none')})


# ── chat ─────────────────────────────────────────────────────────────────────

@app.route('/api/chat', methods=['POST'])
def api_chat():
    data = request.json
    paper_name = data.get('paper_name', '')
    messages = data.get('messages', [])  # full history from client
    include_paper = data.get('include_paper', False)

    cfg = config.load()
    client = OpenAI(base_url=cfg['api_base'], api_key=cfg['api_key'])

    send_messages = list(messages)
    if include_paper and paper_name:
        try:
            paper_text = pdf_utils.get_paper_markdown(paper_name, workspace())
            send_messages = [
                {'role': 'system', 'content': f'以下是当前论文的全文内容（Markdown格式）：\n\n{paper_text}'}
            ] + send_messages
        except Exception:
            pass

    def generate():
        try:
            stream = client.chat.completions.create(
                model=cfg['model'],
                messages=send_messages,
                stream=True,
            )
            for chunk in stream:
                delta = chunk.choices[0].delta.content or ''
                if delta:
                    yield f'data: {json.dumps({"content": delta})}\n\n'
        except Exception as e:
            yield f'data: {json.dumps({"error": str(e)})}\n\n'
        yield 'data: [DONE]\n\n'

    return Response(stream_with_context(generate()), mimetype='text/event-stream',
                    headers={'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no'})


# ── summary save ──────────────────────────────────────────────────────────────

@app.route('/api/summary/save', methods=['POST'])
def api_summary_save():
    data = request.json
    paper_name = data['paper_name']          # "attention.pdf"
    messages = data['messages']              # [{role, content, is_summary?}]

    stem = pathlib.Path(paper_name).stem
    md_path = summaries_dir() / f'{stem}.md'

    # Build markdown content for this save
    lines = [f'\n\n---\n\n*保存于 {datetime.now().strftime("%Y-%m-%d %H:%M")}*\n']

    # summary messages first
    for msg in messages:
        if msg.get('is_summary'):
            lines.append(msg['content'])
            lines.append('\n')

    # then Q&A
    qa_msgs = [m for m in messages if not m.get('is_summary')]
    if qa_msgs:
        lines.append('\n## 问答记录\n')
        for msg in qa_msgs:
            role_label = '**问**' if msg['role'] == 'user' else '**答**'
            lines.append(f'{role_label}：{msg["content"]}\n')

    content = ''.join(lines)

    if md_path.exists():
        md_path.write_text(md_path.read_text(encoding='utf-8') + content, encoding='utf-8')
    else:
        md_path.write_text(content.lstrip(), encoding='utf-8')

    return jsonify({'ok': True, 'file': f'{stem}.md'})


# ── knowledge base ────────────────────────────────────────────────────────────

@app.route('/api/kb')
def api_kb():
    if not summaries_dir().exists():
        return jsonify([])
    files = sorted(summaries_dir().glob('*.md'), key=lambda p: p.stat().st_mtime, reverse=True)
    return jsonify([{'name': f.name, 'mtime': f.stat().st_mtime} for f in files])


@app.route('/api/kb/<path:name>')
def api_kb_file(name):
    path = summaries_dir() / name
    return path.read_text(encoding='utf-8'), 200, {'Content-Type': 'text/plain; charset=utf-8'}


@app.route('/api/kb/search')
def api_kb_search():
    q = request.args.get('q', '').lower().strip()
    if not q or not summaries_dir().exists():
        return jsonify([])
    results = []
    for md in summaries_dir().glob('*.md'):
        text = md.read_text(encoding='utf-8')
        lower = text.lower()
        if q in lower:
            idx = lower.index(q)
            snippet = text[max(0, idx - 80):idx + 160].replace('\n', ' ')
            results.append({'file': md.name, 'snippet': snippet})
    return jsonify(results)


@app.route('/api/kb/chat', methods=['POST'])
def api_kb_chat():
    data = request.json
    messages = data.get('messages', [])
    query = messages[-1]['content'] if messages else ''

    # Gather relevant context from summaries
    context_parts = []
    if summaries_dir().exists():
        q = query.lower()
        for md in summaries_dir().glob('*.md'):
            text = md.read_text(encoding='utf-8')
            if q and any(word in text.lower() for word in q.split() if len(word) > 1):
                context_parts.append(f'### {md.stem}\n{text[:3000]}')
            if len(context_parts) >= 5:
                break

    cfg = config.load()
    client = OpenAI(base_url=cfg['api_base'], api_key=cfg['api_key'])

    send_messages = list(messages)
    if context_parts:
        ctx = '\n\n---\n\n'.join(context_parts)
        send_messages = [
            {'role': 'system', 'content': f'以下是用户积累的论文知识库内容，请基于这些内容回答问题：\n\n{ctx}'}
        ] + send_messages

    def generate():
        try:
            stream = client.chat.completions.create(
                model=cfg['model'], messages=send_messages, stream=True)
            for chunk in stream:
                delta = chunk.choices[0].delta.content or ''
                if delta:
                    yield f'data: {json.dumps({"content": delta})}\n\n'
        except Exception as e:
            yield f'data: {json.dumps({"error": str(e)})}\n\n'
        yield 'data: [DONE]\n\n'

    return Response(stream_with_context(generate()), mimetype='text/event-stream',
                    headers={'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no'})


if __name__ == '__main__':
    app.run(port=5000, debug=True)
