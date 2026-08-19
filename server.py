import json
import pathlib
import subprocess
import threading
import hashlib
import uuid
from datetime import datetime
from flask import Flask, Response, jsonify, request, send_file, stream_with_context
from openai import OpenAI
import config
import pdf_utils

app = Flask(__name__, static_folder='frontend', static_url_path='')

_parse_status: dict[str, str] = {}  # name -> 'parsing' | 'done' | 'error'
_parse_lock = threading.Lock()
LLM_REQUEST_TIMEOUT_SECONDS = 180.0


def workspace() -> pathlib.Path:
    return pathlib.Path(config.load()['workspace'])


def summaries_dir() -> pathlib.Path:
    return workspace() / 'summaries'


def model_request_options(cfg: dict) -> dict:
    mode = str(cfg.get('thinking_mode') or 'disabled').strip().lower()
    if mode not in ('disabled', 'high', 'max'):
        mode = 'disabled'

    base = str(cfg.get('api_base') or '').lower()
    model = str(cfg.get('model') or '').lower()
    is_deepseek = 'deepseek' in base or 'deepseek' in model
    if not is_deepseek:
        return {}

    if mode == 'disabled':
        return {'extra_body': {'thinking': {'type': 'disabled'}}}
    return {
        'reasoning_effort': mode,
        'extra_body': {'thinking': {'type': 'enabled'}},
    }


def delta_value(delta, key: str) -> str:
    value = getattr(delta, key, None)
    if value is None and isinstance(delta, dict):
        value = delta.get(key)
    if value is None and hasattr(delta, 'model_extra'):
        value = (delta.model_extra or {}).get(key)
    return value or ''


SUMMARY_RECORD_START = '<!-- paperapp-summary-record '
SUMMARY_RECORD_END = '<!-- /paperapp-summary-record -->'
LEGACY_SUMMARY_ID = '__legacy_summary__'


def summary_path(paper_name: str) -> pathlib.Path:
    rel = pathlib.PurePosixPath(str(paper_name).replace('\\', '/'))
    parts = [p for p in rel.parts if p not in ('', '.', '..')]
    if not parts:
        return summaries_dir() / 'untitled.md'
    folder_parts = parts[:-1]
    stem = pathlib.PurePosixPath(parts[-1]).stem
    return summaries_dir().joinpath(*folder_parts, f'{stem}.md')


def legacy_summary_path(paper_name: str) -> pathlib.Path:
    return summaries_dir() / f'{pathlib.Path(paper_name).stem}.md'


def existing_summary_path(paper_name: str) -> pathlib.Path:
    path = summary_path(paper_name)
    if path.exists():
        return path
    legacy = legacy_summary_path(paper_name)
    return legacy if legacy.exists() else path


def kb_relative_path(path: pathlib.Path) -> str:
    return str(path.relative_to(summaries_dir())).replace('\\', '/')


def safe_summary_file(name: str) -> pathlib.Path:
    rel = pathlib.PurePosixPath(str(name).replace('\\', '/'))
    parts = [p for p in rel.parts if p not in ('', '.', '..')]
    if not parts or pathlib.PurePosixPath(parts[-1]).suffix.lower() != '.md':
        raise ValueError('invalid knowledge base file')
    path = summaries_dir().joinpath(*parts)
    root = summaries_dir().resolve()
    resolved = path.resolve()
    if root not in (resolved, *resolved.parents):
        raise ValueError('invalid knowledge base file')
    return path


def summary_folder_path(folder_name: str) -> pathlib.Path:
    rel = pathlib.PurePosixPath(str(folder_name).replace('\\', '/'))
    parts = [p for p in rel.parts if p not in ('', '.', '..')]
    return summaries_dir().joinpath(*parts) if parts else summaries_dir()


def move_summary_record(old_paper_name: str, new_paper_name: str) -> None:
    old_path = existing_summary_path(old_paper_name)
    new_path = summary_path(new_paper_name)
    if not old_path.exists() or old_path == new_path:
        return
    new_path.parent.mkdir(parents=True, exist_ok=True)
    if new_path.exists():
        return
    old_path.rename(new_path)
    parent = old_path.parent
    while parent != summaries_dir() and parent.exists() and not any(parent.iterdir()):
        parent.rmdir()
        parent = parent.parent


def move_summary_folder(old_folder_name: str, new_folder_name: str) -> None:
    old_path = summary_folder_path(old_folder_name)
    new_path = summary_folder_path(new_folder_name)
    if not old_path.exists() or old_path == new_path:
        return
    new_path.parent.mkdir(parents=True, exist_ok=True)
    if new_path.exists():
        return
    old_path.rename(new_path)


def normalize_summary_message(msg: dict) -> dict:
    content = str(msg.get('content') or '')
    role = msg.get('role') or 'assistant'
    msg_id = msg.get('id') or hashlib.sha1(f'{role}\n{content}'.encode('utf-8')).hexdigest()[:16]
    return {
        'id': str(msg_id),
        'role': role,
        'content': content,
        'is_summary': bool(msg.get('is_summary')),
        'is_error': bool(msg.get('is_error')),
        'legacy': bool(msg.get('legacy')),
    }


def parse_summary_records(md_path: pathlib.Path) -> list[dict]:
    if not md_path.exists():
        return []
    text = md_path.read_text(encoding='utf-8')
    records: list[dict] = []
    legacy_parts: list[str] = []
    pos = 0

    while True:
        start = text.find(SUMMARY_RECORD_START, pos)
        if start < 0:
            legacy_parts.append(text[pos:])
            break
        legacy_parts.append(text[pos:start])
        meta_end = text.find('-->', start)
        end = text.find(SUMMARY_RECORD_END, meta_end)
        if meta_end < 0 or end < 0:
            legacy_parts.append(text[start:])
            break
        meta_raw = text[start + len(SUMMARY_RECORD_START):meta_end].strip()
        content = text[meta_end + 3:end].strip()
        try:
            meta = json.loads(meta_raw)
        except Exception:
            meta = {}
        record = normalize_summary_message({**meta, 'content': content})
        record['saved'] = True
        records.append(record)
        pos = end + len(SUMMARY_RECORD_END)

    legacy = ''.join(legacy_parts).strip()
    if legacy:
        records.insert(0, {
            'id': LEGACY_SUMMARY_ID,
            'role': 'legacy',
            'content': legacy,
            'is_summary': False,
            'is_error': False,
            'legacy': True,
            'saved': True,
        })
    return records


def build_summary_markdown(messages: list[dict]) -> str:
    normalized = [normalize_summary_message(m) for m in messages if str(m.get('content') or '').strip()]
    if not normalized:
        return ''
    lines = []
    for msg in normalized:
        if msg.get('legacy') and msg['id'] == LEGACY_SUMMARY_ID:
            lines.append(msg['content'].strip())
            lines.append('\n\n')
            continue
        meta = {
            'id': msg['id'],
            'role': msg['role'],
            'is_summary': msg['is_summary'],
            'is_error': msg['is_error'],
        }
        role_label = '精读笔记' if msg['is_summary'] else ('问' if msg['role'] == 'user' else '答')
        lines.append(f'{SUMMARY_RECORD_START}{json.dumps(meta, ensure_ascii=False)} -->\n')
        lines.append(f'### {role_label}\n\n')
        lines.append(msg['content'].strip())
        lines.append(f'\n{SUMMARY_RECORD_END}\n\n')
    return ''.join(lines).strip() + '\n'


def chat_history_dir() -> pathlib.Path:
    return workspace() / 'chat_history'


def chat_history_path(paper_name: str) -> pathlib.Path:
    digest = hashlib.sha1(paper_name.encode('utf-8')).hexdigest()
    return chat_history_dir() / f'{digest}.json'


def now_iso() -> str:
    return datetime.now().isoformat(timespec='seconds')


def load_chat_history_file(paper_name: str) -> dict:
    path = chat_history_path(paper_name)
    if not path.exists():
        return {'paper_name': paper_name, 'sessions': []}
    try:
        data = json.loads(path.read_text(encoding='utf-8'))
    except Exception:
        return {'paper_name': paper_name, 'sessions': []}
    sessions = data.get('sessions', [])
    if not isinstance(sessions, list):
        sessions = []
    return {'paper_name': data.get('paper_name') or paper_name, 'sessions': sessions}


def save_chat_history_file(paper_name: str, data: dict) -> None:
    chat_history_dir().mkdir(parents=True, exist_ok=True)
    chat_history_path(paper_name).write_text(
        json.dumps(data, ensure_ascii=False, indent=2),
        encoding='utf-8',
    )


def make_chat_session(title: str | None = None) -> dict:
    created = now_iso()
    return {
        'id': uuid.uuid4().hex[:16],
        'title': title or f'新对话 {datetime.now().strftime("%m-%d %H:%M")}',
        'created_at': created,
        'updated_at': created,
        'messages': [],
    }


def infer_chat_title(messages: list[dict], fallback: str) -> str:
    for msg in messages:
        if msg.get('role') == 'user' and msg.get('content'):
            title = ' '.join(str(msg['content']).split())
            return title[:24] + ('...' if len(title) > 24 else '')
    return fallback


def move_chat_history(old_paper_name: str, new_paper_name: str) -> None:
    old_path = chat_history_path(old_paper_name)
    new_path = chat_history_path(new_paper_name)
    if not old_path.exists() or new_path.exists():
        return
    new_path.parent.mkdir(parents=True, exist_ok=True)
    old_path.rename(new_path)
    try:
        data = json.loads(new_path.read_text(encoding='utf-8'))
        data['paper_name'] = new_paper_name
        new_path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
    except Exception:
        pass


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
    for sub in ('PDFs', 'summaries', 'chat_history', '.cache'):
        (path / sub).mkdir(parents=True, exist_ok=True)
    cfg = config.load()
    cfg['workspace'] = str(path)
    config.save(cfg)
    return jsonify({'ok': True})


SYNC_GITIGNORE = [
    '.cache/',
    '.DS_Store',
    'Thumbs.db',
    '*.tmp',
    '*.temp',
    '~$*',
]


def git_workspace() -> pathlib.Path:
    ws_value = str(config.load().get('workspace') or '').strip()
    if not ws_value:
        raise ValueError('workspace not set')
    ws = pathlib.Path(ws_value)
    ws.mkdir(parents=True, exist_ok=True)
    for sub in ('PDFs', 'summaries', 'chat_history', '.cache'):
        (ws / sub).mkdir(parents=True, exist_ok=True)
    return ws


def run_git(args: list[str], cwd: pathlib.Path | None = None, timeout: int = 120) -> dict:
    try:
        proc = subprocess.run(
            ['git', *args],
            cwd=str(cwd or git_workspace()),
            text=True,
            encoding='utf-8',
            errors='replace',
            capture_output=True,
            timeout=timeout,
        )
        return {
            'ok': proc.returncode == 0,
            'code': proc.returncode,
            'out': (proc.stdout or '').strip(),
            'err': (proc.stderr or '').strip(),
            'cmd': 'git ' + ' '.join(args),
        }
    except FileNotFoundError:
        return {'ok': False, 'code': 127, 'out': '', 'err': 'git not found', 'cmd': 'git ' + ' '.join(args)}
    except subprocess.TimeoutExpired:
        return {'ok': False, 'code': 124, 'out': '', 'err': 'git command timed out', 'cmd': 'git ' + ' '.join(args)}


def ensure_sync_gitignore(ws: pathlib.Path) -> None:
    path = ws / '.gitignore'
    existing = path.read_text(encoding='utf-8') if path.exists() else ''
    lines = existing.splitlines()
    changed = False
    for item in SYNC_GITIGNORE:
        if item not in lines:
            lines.append(item)
            changed = True
    if changed:
        path.write_text('\n'.join(lines).strip() + '\n', encoding='utf-8')


def ensure_git_repo(remote: str = '') -> tuple[pathlib.Path, list[dict]]:
    ws = git_workspace()
    logs: list[dict] = []
    if not (ws / '.git').exists():
        logs.append(run_git(['init'], ws))
    ensure_sync_gitignore(ws)
    logs.append(run_git(['config', 'user.name', 'PaperApp'], ws))
    logs.append(run_git(['config', 'user.email', 'paperapp@local'], ws))
    if remote:
        existing = run_git(['remote', 'get-url', 'origin'], ws)
        if existing['ok']:
            logs.append(run_git(['remote', 'set-url', 'origin', remote], ws))
        else:
            logs.append(run_git(['remote', 'add', 'origin', remote], ws))
    return ws, logs


def git_status_payload() -> dict:
    cfg = config.load()
    try:
        ws = git_workspace()
    except Exception as exc:
        return {'ok': False, 'error': str(exc), 'remote': cfg.get('git_remote', '')}
    initialized = (ws / '.git').exists()
    payload = {
        'ok': True,
        'workspace': str(ws),
        'initialized': initialized,
        'remote': cfg.get('git_remote', ''),
        'branch': '',
        'dirty': False,
        'changes': [],
        'last_commit': '',
    }
    if not initialized:
        return payload
    remote = run_git(['remote', 'get-url', 'origin'], ws)
    if remote['ok']:
        payload['remote'] = remote['out']
    branch = run_git(['branch', '--show-current'], ws)
    if branch['ok']:
        payload['branch'] = branch['out']
    status = run_git(['status', '--porcelain'], ws)
    if status['ok']:
        payload['changes'] = [line for line in status['out'].splitlines() if line.strip()]
        payload['dirty'] = bool(payload['changes'])
    last = run_git(['log', '-1', '--pretty=%h %ad %s', '--date=short'], ws)
    if last['ok']:
        payload['last_commit'] = last['out']
    return payload


@app.route('/api/sync/status')
def api_sync_status():
    return jsonify(git_status_payload())


@app.route('/api/sync/init', methods=['POST'])
def api_sync_init():
    remote = (request.json or {}).get('remote', '').strip()
    cfg = config.load()
    if remote:
        cfg['git_remote'] = remote
        config.save(cfg)
    ws, logs = ensure_git_repo(remote or cfg.get('git_remote', ''))
    return jsonify({'ok': all(log['ok'] for log in logs), 'workspace': str(ws), 'logs': logs, 'status': git_status_payload()})


@app.route('/api/sync/remote', methods=['POST'])
def api_sync_remote():
    remote = (request.json or {}).get('remote', '').strip()
    cfg = config.load()
    cfg['git_remote'] = remote
    config.save(cfg)
    logs = []
    if remote:
        ws, logs = ensure_git_repo(remote)
    return jsonify({'ok': all(log['ok'] for log in logs), 'remote': remote, 'logs': logs, 'status': git_status_payload()})


@app.route('/api/sync/run', methods=['POST'])
def api_sync_run():
    cfg = config.load()
    remote = (request.json or {}).get('remote', '').strip() or cfg.get('git_remote', '').strip()
    if remote and remote != cfg.get('git_remote', ''):
        cfg['git_remote'] = remote
        config.save(cfg)
    ws, logs = ensure_git_repo(remote)

    logs.append(run_git(['add', 'PDFs', 'summaries', 'chat_history', '.gitignore'], ws))
    staged = run_git(['diff', '--cached', '--quiet'], ws)
    if staged['code'] == 1:
        logs.append(run_git(['commit', '-m', f'PaperApp sync {datetime.now().strftime("%Y-%m-%d %H:%M:%S")}'], ws))
    elif not staged['ok'] and staged['code'] != 0:
        logs.append(staged)

    if remote:
        branch = run_git(['branch', '--show-current'], ws)
        branch_name = branch['out'] if branch['ok'] and branch['out'] else 'main'
        fetch = run_git(['fetch', 'origin'], ws)
        logs.append(fetch)
        if fetch['ok']:
            remote_branch = run_git(['rev-parse', '--verify', f'origin/{branch_name}'], ws)
            if remote_branch['ok']:
                logs.append(run_git(['pull', '--rebase', 'origin', branch_name], ws, timeout=180))
        logs.append(run_git(['push', '-u', 'origin', branch_name], ws, timeout=180))

    ok = all(log['ok'] for log in logs if log['cmd'].startswith('git add') or log['cmd'].startswith('git commit') or log['cmd'].startswith('git push') or log['cmd'].startswith('git pull') or log['cmd'].startswith('git init') or log['cmd'].startswith('git remote') or log['cmd'].startswith('git config'))
    return jsonify({'ok': ok, 'logs': logs, 'status': git_status_payload()})


# ── papers ───────────────────────────────────────────────────────────────────

@app.route('/api/papers')
def api_papers():
    ws = workspace()
    if not ws or not ws.exists():
        return jsonify([])
    pdf_dir = ws / 'PDFs'
    result = []
    # Subdirectories (including empty ones)
    for d in sorted(pdf_dir.rglob('*')):
        if d.is_dir():
            rel = str(d.relative_to(pdf_dir)).replace('\\', '/')
            parent = str(d.parent.relative_to(pdf_dir)).replace('\\', '/') if d.parent != pdf_dir else ''
            result.append({'name': rel, 'display': d.name, 'folder': parent, 'is_folder': True})
    # PDFs
    for p in sorted(pdf_dir.rglob('*.pdf'), key=lambda x: (str(x.parent), x.name.lower())):
        rel = p.relative_to(pdf_dir)
        parts = rel.parts
        folder = '/'.join(parts[:-1]) if len(parts) > 1 else ''
        result.append({'name': str(rel).replace('\\', '/'), 'display': parts[-1], 'folder': folder})
    return jsonify(result)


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


@app.route('/api/folder/create', methods=['POST'])
def api_folder_create():
    name = request.json.get('name', '').strip('/')
    if not name:
        return jsonify({'error': 'empty'}), 400
    (workspace() / 'PDFs' / name).mkdir(parents=True, exist_ok=True)
    return jsonify({'ok': True})


@app.route('/api/file/rename', methods=['POST'])
def api_file_rename():
    old = request.json['old']
    new_name = request.json['new']
    pdf_dir = workspace() / 'PDFs'
    old_path = pdf_dir / old
    new_path = old_path.parent / new_name
    old_path.rename(new_path)
    new_rel = str(new_path.relative_to(pdf_dir)).replace('\\', '/')
    if new_path.is_file():
        move_chat_history(old, new_rel)
        move_summary_record(old, new_rel)
    elif new_path.is_dir():
        move_summary_folder(old, new_rel)
    return jsonify({'ok': True})


@app.route('/api/file/delete', methods=['POST'])
def api_file_delete():
    import shutil
    target = workspace() / 'PDFs' / request.json['path']
    shutil.rmtree(str(target)) if target.is_dir() else target.unlink()
    return jsonify({'ok': True})


@app.route('/api/file/move', methods=['POST'])
def api_file_move():
    pdf_dir = workspace() / 'PDFs'
    src = pdf_dir / request.json['src']
    dest_dir = pdf_dir / request.json['folder'] if request.json.get('folder') else pdf_dir
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest = dest_dir / src.name
    src.rename(dest)
    new_rel = str(dest.relative_to(pdf_dir)).replace('\\', '/')
    move_chat_history(request.json['src'], new_rel)
    move_summary_record(request.json['src'], new_rel)
    return jsonify({'ok': True})


# ── arxiv ─────────────────────────────────────────────────────────────────────

@app.route('/api/arxiv/download', methods=['POST'])
def api_arxiv_download():
    import re, urllib.request as urlreq
    url = request.json.get('url', '').strip()
    folder = request.json.get('folder', '').strip('/')
    filename = request.json.get('filename', '').strip()
    if folder.startswith('{'):
        try:
            folder_data = json.loads(folder)
            folder = str(folder_data.get('folder') or '').strip('/')
            filename = str(folder_data.get('filename') or filename).strip()
        except Exception:
            folder = ''
    m = re.search(r'(\d{4}\.\d{4,5}(?:v\d+)?)', url)
    if not m:
        return jsonify({'error': '无效的 arXiv ID'}), 400
    arxiv_id = m.group(1)
    filename = pathlib.Path(filename or f'{arxiv_id}.pdf').name
    filename = re.sub(r'[<>:"/\\\\|?*]+', '_', filename).strip()
    if not filename:
        filename = f'{arxiv_id}.pdf'
    if not filename.lower().endswith('.pdf'):
        filename += '.pdf'
    folder = folder.replace('\\', '/').strip('/')
    if folder and any(part in ('', '.', '..') for part in folder.split('/')):
        return jsonify({'error': 'invalid folder'}), 400
    ws = workspace()
    dest_dir = ws / 'PDFs' / folder if folder else ws / 'PDFs'
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest = dest_dir / filename
    rel = str(dest.relative_to(ws / 'PDFs')).replace('\\', '/')
    if dest.exists():
        return jsonify({'name': rel, 'status': 'exists'})
    try:
        req = urlreq.Request(
            f'https://arxiv.org/pdf/{arxiv_id}',
            headers={'User-Agent': 'Mozilla/5.0'}
        )
        with urlreq.urlopen(req) as resp, open(str(dest), 'wb') as f:
            f.write(resp.read())
        return jsonify({'name': rel, 'status': 'downloaded'})
    except Exception as e:
        return jsonify({'error': str(e)}), 500


# ── chat ─────────────────────────────────────────────────────────────────────

@app.route('/api/chat/sessions', methods=['GET'])
def api_chat_sessions():
    paper_name = request.args.get('paper_name', '').strip()
    if not paper_name:
        return jsonify({'paper_name': '', 'sessions': []})
    data = load_chat_history_file(paper_name)
    if not data['sessions']:
        session = make_chat_session()
        data['sessions'].append(session)
        save_chat_history_file(paper_name, data)
    data['sessions'].sort(key=lambda s: s.get('updated_at', ''), reverse=True)
    return jsonify(data)


@app.route('/api/chat/sessions', methods=['POST'])
def api_chat_session_create():
    paper_name = request.json.get('paper_name', '').strip()
    if not paper_name:
        return jsonify({'error': 'paper_name required'}), 400
    data = load_chat_history_file(paper_name)
    session = make_chat_session()
    data['sessions'].insert(0, session)
    save_chat_history_file(paper_name, data)
    return jsonify({'session': session})


@app.route('/api/chat/sessions/<session_id>', methods=['PUT'])
def api_chat_session_save(session_id):
    paper_name = request.json.get('paper_name', '').strip()
    if not paper_name:
        return jsonify({'error': 'paper_name required'}), 400
    messages = request.json.get('messages', [])
    if not isinstance(messages, list):
        return jsonify({'error': 'messages must be a list'}), 400

    data = load_chat_history_file(paper_name)
    session = next((s for s in data['sessions'] if s.get('id') == session_id), None)
    if session is None:
        session = make_chat_session()
        session['id'] = session_id
        data['sessions'].insert(0, session)

    fallback_title = session.get('title') or f'新对话 {datetime.now().strftime("%m-%d %H:%M")}'
    session['messages'] = messages
    session['title'] = infer_chat_title(messages, fallback_title)
    session['updated_at'] = now_iso()
    if not session.get('created_at'):
        session['created_at'] = session['updated_at']

    data['sessions'].sort(key=lambda s: s.get('updated_at', ''), reverse=True)
    save_chat_history_file(paper_name, data)
    return jsonify({'session': session})


@app.route('/api/chat', methods=['POST'])
def api_chat():
    data = request.json
    paper_name = data.get('paper_name', '')
    messages = data.get('messages', [])  # full history from client
    include_paper = data.get('include_paper', False)

    cfg = config.load()
    client = OpenAI(
        base_url=cfg['api_base'],
        api_key=cfg['api_key'],
        timeout=LLM_REQUEST_TIMEOUT_SECONDS,
        max_retries=0,
    )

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
                **model_request_options(cfg),
            )
            for chunk in stream:
                delta = chunk.choices[0].delta
                reasoning = delta_value(delta, 'reasoning_content')
                content = delta_value(delta, 'content')
                if reasoning:
                    yield f'data: {json.dumps({"reasoning": reasoning})}\n\n'
                if content:
                    yield f'data: {json.dumps({"content": content})}\n\n'
        except Exception as e:
            yield f'data: {json.dumps({"error": str(e)})}\n\n'
        yield 'data: [DONE]\n\n'

    return Response(stream_with_context(generate()), mimetype='text/event-stream',
                    headers={'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no'})


# ── summary save ──────────────────────────────────────────────────────────────

@app.route('/api/summary/records')
def api_summary_records():
    paper_name = request.args.get('paper_name', '').strip()
    if not paper_name:
        return jsonify({'paper_name': '', 'records': []})
    md_path = existing_summary_path(paper_name)
    return jsonify({'paper_name': paper_name, 'records': parse_summary_records(md_path)})


@app.route('/api/summary/save', methods=['POST'])
def api_summary_save():
    data = request.json
    paper_name = data['paper_name']          # "attention.pdf"
    messages = data['messages']              # [{role, content, is_summary?}]

    summaries_dir().mkdir(parents=True, exist_ok=True)
    md_path = summary_path(paper_name)
    legacy_path = legacy_summary_path(paper_name)
    content = build_summary_markdown(messages)

    if content:
        md_path.parent.mkdir(parents=True, exist_ok=True)
        md_path.write_text(content, encoding='utf-8')
        if legacy_path != md_path and legacy_path.exists():
            legacy_path.unlink()
    elif md_path.exists():
        md_path.unlink()
    elif legacy_path != md_path and legacy_path.exists():
        legacy_path.unlink()

    return jsonify({
        'ok': True,
        'file': kb_relative_path(md_path),
        'records': parse_summary_records(md_path),
    })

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
    files = sorted(summaries_dir().rglob('*.md'), key=lambda p: (str(p.parent), p.name.lower()))
    return jsonify([{
        'name': kb_relative_path(f),
        'display': f.stem,
        'folder': str(f.parent.relative_to(summaries_dir())).replace('\\', '/') if f.parent != summaries_dir() else '',
        'mtime': f.stat().st_mtime,
    } for f in files])


@app.route('/api/kb/<path:name>', methods=['GET', 'DELETE'])
def api_kb_file(name):
    try:
        path = safe_summary_file(name)
    except ValueError:
        return jsonify({'error': 'invalid file'}), 400
    if request.method == 'DELETE':
        if path.exists():
            path.unlink()
            parent = path.parent
            while parent != summaries_dir() and parent.exists() and not any(parent.iterdir()):
                parent.rmdir()
                parent = parent.parent
        return jsonify({'ok': True})
    if not path.exists():
        return jsonify({'error': 'not found'}), 404
    return path.read_text(encoding='utf-8'), 200, {'Content-Type': 'text/plain; charset=utf-8'}


@app.route('/api/kb/search')
def api_kb_search():
    q = request.args.get('q', '').lower().strip()
    if not q or not summaries_dir().exists():
        return jsonify([])
    results = []
    for md in summaries_dir().rglob('*.md'):
        text = md.read_text(encoding='utf-8')
        lower = text.lower()
        if q in lower:
            idx = lower.index(q)
            snippet = text[max(0, idx - 80):idx + 160].replace('\n', ' ')
            results.append({'file': kb_relative_path(md), 'snippet': snippet})
    return jsonify(results)


@app.route('/api/kb/chat', methods=['POST'])
def api_kb_chat():
    data = request.json
    messages = data.get('messages', [])
    query = messages[-1]['content'] if messages else ''

    context_parts = []
    if summaries_dir().exists():
        all_mds = sorted(summaries_dir().rglob('*.md'), key=lambda p: p.stat().st_mtime, reverse=True)
        q = query.lower()
        # keyword-matching first
        for md in all_mds:
            text = md.read_text(encoding='utf-8')
            if q and q in text.lower():
                context_parts.append(f'### {md.stem}\n{text[:4000]}')
            if len(context_parts) >= 5:
                break
        # fill up to 5 with most-recent if no matches
        if not context_parts:
            for md in all_mds[:5]:
                context_parts.append(f'### {md.stem}\n{md.read_text(encoding="utf-8")[:4000]}')

    cfg = config.load()
    client = OpenAI(
        base_url=cfg['api_base'],
        api_key=cfg['api_key'],
        timeout=LLM_REQUEST_TIMEOUT_SECONDS,
        max_retries=0,
    )

    send_messages = list(messages)
    if context_parts:
        ctx = '\n\n---\n\n'.join(context_parts)
        send_messages = [
            {'role': 'system', 'content': f'以下是用户积累的论文知识库内容，请基于这些内容回答问题：\n\n{ctx}'}
        ] + send_messages

    def generate():
        try:
            stream = client.chat.completions.create(
                model=cfg['model'],
                messages=send_messages,
                stream=True,
                **model_request_options(cfg),
            )
            for chunk in stream:
                delta = chunk.choices[0].delta
                reasoning = delta_value(delta, 'reasoning_content')
                content = delta_value(delta, 'content')
                if reasoning:
                    yield f'data: {json.dumps({"reasoning": reasoning})}\n\n'
                if content:
                    yield f'data: {json.dumps({"content": content})}\n\n'
        except Exception as e:
            yield f'data: {json.dumps({"error": str(e)})}\n\n'
        yield 'data: [DONE]\n\n'

    return Response(stream_with_context(generate()), mimetype='text/event-stream',
                    headers={'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no'})


if __name__ == '__main__':
    app.run(port=5000, debug=True)
