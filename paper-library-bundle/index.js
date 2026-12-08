/**
 * Paper library host half. One `library.js` implementation serves two
 * callers: the `paper_library` agent tool (model-driven conversations) and
 * the `/paper-library` web routes (the DSH sidebar panel). Every operation
 * passes through the same functions, so the panel and the agent cannot drift
 * apart.
 *
 * Route trust follows the open-in-app pattern: every request asks the
 * composition's `connection` service for a rejection first, and POST bodies
 * are validated at the wire (JSON media type, bounded size, typed fields).
 *
 * @module @local/paper-library
 */

import { promises as fsp } from 'node:fs'
import path from 'node:path'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createLibrary, messageOf } from './library.js'

/** Cordis function-plugin services: tools, the route carrier, the trust fence, and the skill registry. */
export const inject = ['tools', 'webServer', 'connection', 'skills']

const ROUTE_PREFIX = '/paper-library'

/** POST bodies are small JSON objects; notes are the one larger exception. */
const MAX_BODY_BYTES = 256 * 1024
const MAX_NOTE_BODY_BYTES = 4 * 1024 * 1024

/** Actions the `paper_library` tool dispatches. */
const ACTIONS = [
  'list', 'read', 'reading_prompt', 'read_note', 'save_note', 'search_notes',
  'download', 'rename', 'move', 'delete', 'create_folder', 'reveal',
  'git_status', 'git_sync', 'set_workspace',
  'study_list', 'study_read', 'study_write',
]

/**
 * Host plugin body: resolve settings, build the library, then register the
 * agent tool and the panel's routes.
 * @param ctx - Host context carrying tools, webServer, and connection.
 * @param config - the plugin row's config (`workspace`, `readingPrompt`).
 */
export async function apply(ctx, config) {
  const settings = {
    workspace: typeof config?.workspace === 'string' ? config.workspace.trim() : '',
    readingPrompt: typeof config?.readingPrompt === 'string' ? config.readingPrompt.trim() : '',
  }
  const lib = createLibrary(settings)
  if (settings.workspace === '') {
    // The original 论文管理助手 kept its workspace in ~/.paperapp/config.json;
    // adopt it when the row config leaves the workspace unset.
    const legacy = await lib.readPaperappConfig()
    if (typeof legacy.workspace === 'string' && legacy.workspace.trim().length > 0) {
      settings.workspace = legacy.workspace.trim()
    }
  }

  const requireString = (value, name) => {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(`"${name}" must be a non-empty string`)
    }
    return value.trim()
  }

  /** Point the library at a new directory and persist the choice. */
  const setWorkspace = async (value) => {
    const target = requireString(value, 'path')
    settings.workspace = target
    await lib.ensureWorkspace()
    await lib.persistLegacyWorkspace(target)
    const entry = ctx.fiber?.entry
    const editor = ctx.get('configEditor')
    if (entry === undefined || editor === undefined) {
      throw new Error('workspace applied for this run, but the profile has no config editor to persist it')
    }
    await editor.edit(entry, (current) => ({ ...current, workspace: target }))
    return { workspace: target }
  }

  /** One tool/route operation by name; every failure carries its reason. */
  const operate = async (action, input) => {
    switch (action) {
      case 'list':
        return lib.state()
      case 'read': {
        const paper = requireString(input.paper, 'paper')
        const offset = Number.isSafeInteger(input.offset) && input.offset > 0 ? input.offset : 1
        const limit = Number.isSafeInteger(input.limit) && input.limit > 0 ? input.limit : undefined
        return lib.readPaper(paper, offset, limit)
      }
      case 'reading_prompt':
        return { prompt: await lib.readingPrompt() }
      case 'read_note': {
        const name = requireString(input.paper ?? input.name, 'paper')
        return lib.readNote(name)
      }
      case 'save_note': {
        const paper = requireString(input.paper, 'paper')
        const content = requireString(input.content, 'content')
        const file = await lib.saveNote(paper, content)
        return { ok: true, file }
      }
      case 'search_notes': {
        const query = requireString(input.query, 'query')
        return { results: await lib.searchNotes(query) }
      }
      case 'download': {
        const url = requireString(input.url, 'url')
        return lib.downloadArxiv(url, input.folder ?? '', input.filename ?? '')
      }
      case 'rename': {
        const from = requireString(input.from, 'from')
        const to = requireString(input.to, 'to')
        return { ok: true, name: await lib.renameEntry(from, to) }
      }
      case 'move': {
        const paper = requireString(input.paper, 'paper')
        return { ok: true, name: await lib.movePaper(paper, input.folder ?? '') }
      }
      case 'delete': {
        const target = requireString(input.target, 'target')
        await lib.deleteEntry(target)
        return { ok: true }
      }
      case 'create_folder': {
        const folder = requireString(input.folder, 'folder')
        return { ok: true, folder: await lib.createFolder(folder) }
      }
      case 'reveal': {
        const target = requireString(input.target, 'target')
        await lib.revealEntry(target)
        return { ok: true }
      }
      case 'git_status':
        return lib.gitStatus()
      case 'git_sync':
        return lib.gitSync()
      case 'set_workspace':
        return setWorkspace(input.path)
      case 'study_list':
        return { studies: await lib.listStudies() }
      case 'study_read': {
        const studyPath = requireString(input.path, 'path')
        return lib.readStudyFile(studyPath)
      }
      case 'study_write': {
        const studyPath = requireString(input.path, 'path')
        const content = requireString(input.content, 'content')
        const file = await lib.writeStudyFile(studyPath, content)
        return { ok: true, file }
      }
      default:
        throw new Error(`unknown action: ${action}`)
    }
  }

  /** Compact one-line rendering of a completed operation for the conversation. */
  const renderOutcome = (action, value) => {
    switch (action) {
      case 'list':
        return `Library: ${value.papers.length} papers in ${value.folders.length} folders, `
          + `${value.notes.length} notes${value.workspace ? `, workspace ${value.workspace}` : ''}.`
      case 'read':
        return value.hasCache
          ? `Cached Markdown lines ${value.offset}-${value.offset + value.limit - 1} of ${value.totalLines} `
            + `for ${value.paper}${value.eof ? ' (end of file)' : ' (more lines remain)'}.`
          : `No cached Markdown for ${value.paper}; read the PDF at ${value.pdfPath} yourself.`
      case 'reading_prompt':
        return 'Reading prompt follows. Produce the note with this structure, then save it with save_note.'
      case 'read_note':
        return `Note ${value.name} follows.`
      case 'save_note':
        return `Note saved to ${value.file}.`
      case 'search_notes':
        return `${value.results.length} note(s) match.`
      case 'download':
        return `Downloaded ${value.name} (${value.status}).`
      case 'rename':
        return `Renamed to ${value.name}.`
      case 'move':
        return `Moved to ${value.name}.`
      case 'delete':
        return 'Deleted.'
      case 'create_folder':
        return `Folder ${value.folder} ready.`
      case 'reveal':
        return 'Revealed in the file explorer.'
      case 'git_status':
        return `Git: ${value.initialized ? `${value.branch || 'no branch'}, ${value.changes} change(s)` : 'not initialized'}.`
      case 'git_sync':
        return value.ok ? 'Git sync completed.' : 'Git sync finished with failures; see the logs.'
      case 'set_workspace':
        return `Workspace set to ${value.workspace}.`
      case 'study_list':
        return `${value.studies.length} study file(s) under studies/.`
      case 'study_read':
        return `Study file ${value.name} follows.`
      case 'study_write':
        return `Study file written to studies/${value.file}.`
      default:
        return 'Done.'
    }
  }

  // ── the paper-study skill ───────────────────────────────────────────────────

  /** The skill body and its resource directory, resolved against this package. */
  const SKILL_BODY_URL = new URL('./assets/SKILL.md', import.meta.url)
  const SKILL_ASSETS_DIR = fileURLToPath(new URL('./assets/', import.meta.url))
  const STUDY_SKILL_DESCRIPTION =
    '批判性论文研读与系统性文献调研：用五问体系（领域/评测/方法/缺口/复现）深度阅读单篇论文并产出中文叙事笔记，'
    + '或围绕研究方向做全流程调研（穷尽式多渠道检索、强弱分级、分类体系、回顾性评价），产出本地 studies/ 知识库。'
    + '用户要求读论文、精读论文、深度研读、调研某个领域、做文献综述或 literature study 时使用；'
    + '配合 paper_library 工具访问论文库、保存笔记与调研产物。'

  /** Provider registering the bundled `paper-study` skill on `ctx.skills`. */
  const studySkillProvider = {
    name: 'paper-library',
    list: async () => [{
      name: 'paper-study',
      description: STUDY_SKILL_DESCRIPTION,
      invocation: { modelInvocable: true, userInvocable: true },
      provider: 'paper-library',
      source: 'bundled',
      resourceBase: { kind: 'directory', path: SKILL_ASSETS_DIR },
      rank: 600,
      locator: SKILL_BODY_URL.href,
    }],
    get: async () => ({
      name: 'paper-study',
      description: STUDY_SKILL_DESCRIPTION,
      invocation: { modelInvocable: true, userInvocable: true },
      provider: 'paper-library',
      source: 'bundled',
      resourceBase: { kind: 'directory', path: SKILL_ASSETS_DIR },
      content: await readFile(SKILL_BODY_URL, 'utf8'),
    }),
  }

  ctx.effect(() => ctx.skills.registerProvider(() => studySkillProvider), 'paper-library: study skill')

  /** Editable skill markdown files (paths relative to the assets directory). */
  const SKILL_FILES = [
    'SKILL.md',
    'references/writing-style.md',
    'references/page-template.md',
    'references/hub-template.md',
    'references/search-playbook.md',
  ]

  /** One skill file's byte ceiling. */
  const MAX_SKILL_FILE_BYTES = 1024 * 1024

  /**
   * Read one bundled skill markdown file; the name stays inside the declared
   * list so the edit page cannot reach any other package file.
   */
  const readSkillFile = async (name) => {
    if (!SKILL_FILES.includes(name)) throw new Error(`unknown skill file: ${name}`)
    const target = path.join(SKILL_ASSETS_DIR, ...name.split('/'))
    const content = await readFile(target, 'utf8').catch(() => null)
    if (content === null) throw new Error(`skill file not found: ${name}`)
    return { name, content }
  }

  /** Write (replace) one bundled skill markdown file; edits go live on the next skill load. */
  const writeSkillFile = async (name, content) => {
    if (!SKILL_FILES.includes(name)) throw new Error(`unknown skill file: ${name}`)
    if (typeof content !== 'string' || content.trim().length === 0) {
      throw new Error('content must be a non-empty string')
    }
    if (Buffer.byteLength(content, 'utf8') > MAX_SKILL_FILE_BYTES) {
      throw new Error('skill file content exceeds the 1 MiB ceiling')
    }
    const target = path.join(SKILL_ASSETS_DIR, ...name.split('/'))
    await fsp.writeFile(target, content, 'utf8')
    return { name, saved: true }
  }

  // ── agent tool ──────────────────────────────────────────────────────────────

  ctx.effect(() => ctx.tools.register({
    name: 'paper_library',
    description:
      'Manage the user\'s paper library workspace: papers (PDFs organized in folders), '
      + 'reading notes (the knowledge base), field-study knowledge bases, and Git sync. '
      + 'The 论文库 sidebar panel shows the same library. '
      + 'Typical close-reading flow: `list` → `read` (or read the PDF yourself) → `reading_prompt` '
      + '→ write the note → `save_note`. Notes are whole-file Markdown; `save_note` replaces the note. '
      + 'Deep study notes and literature-survey pages follow the paper-study skill; write them with '
      + '`study_write` into studies/<topic>/ and read them back with `study_read`.',
    parameters: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ACTIONS,
          description: 'The operation to run.',
        },
        paper: {
          type: 'string',
          description: 'Workspace-relative paper name with forward slashes (e.g. "vlm/sam.pdf"), '
            + 'or a note name for read_note. Required by read, read_note, save_note, move.',
        },
        offset: {
          type: 'integer',
          description: 'read: 1-based first line of the cached Markdown chunk (default 1).',
        },
        limit: {
          type: 'integer',
          description: 'read: line count of the chunk (default 400, max 2000).',
        },
        content: {
          type: 'string',
          description: 'save_note: the complete note Markdown, including YAML frontmatter.',
        },
        query: {
          type: 'string',
          description: 'search_notes: keyword to find across all notes.',
        },
        url: {
          type: 'string',
          description: 'download: arXiv URL or id (e.g. "https://arxiv.org/abs/2401.12345").',
        },
        folder: {
          type: 'string',
          description: 'download/move/create_folder: destination folder ("" for the library root).',
        },
        filename: {
          type: 'string',
          description: 'download: stored file name; defaults to the arXiv id.',
        },
        from: { type: 'string', description: 'rename: current paper or folder name.' },
        to: { type: 'string', description: 'rename: new name within the same parent folder.' },
        target: {
          type: 'string',
          description: 'delete/reveal: paper or folder name. delete removes the PDF or folder '
            + 'and keeps its note; it is irreversible.',
        },
        path: {
          type: 'string',
          description: 'set_workspace: absolute directory path. study_read/study_write: '
            + 'studies-relative .md path like "vla-study/README.md" or "vla-study/openvla.md".',
        },
      },
      required: ['action'],
    },
    output: {
      schema: { type: 'object' },
      render: (args, value) => [{
        type: 'text',
        text: renderOutcome(args.action, value),
      }],
    },
    execute: (args) => operate(args.action, args ?? {}),
  }), 'paper-library: tool')

  // ── web routes ──────────────────────────────────────────────────────────────

  /** JSON response; live facts never cache. */
  const sendJson = (res, status, payload) => {
    res.statusCode = status
    res.setHeader('content-type', 'application/json; charset=utf-8')
    res.setHeader('cache-control', 'no-store')
    res.end(JSON.stringify(payload))
  }

  /** Collect a bounded request body as UTF-8 text; null past the ceiling. */
  const readBoundedBody = async (req, cap) => {
    const chunks = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.byteLength
      if (size > cap) {
        req.resume()
        return null
      }
      chunks.push(chunk)
    }
    return Buffer.concat(chunks, size).toString('utf8')
  }

  /** Parse a JSON object body with required string fields. */
  const parseBody = async (req, res, fields, cap = MAX_BODY_BYTES) => {
    const essence = String(req.headers['content-type'] ?? '').split(';', 1)[0]?.trim().toLowerCase()
    if (essence !== 'application/json') {
      sendJson(res, 415, { code: 'unsupported-media-type', message: 'content-type must be application/json' })
      return undefined
    }
    const text = await readBoundedBody(req, cap)
    if (text === null) {
      sendJson(res, 413, { code: 'payload-too-large', message: 'request body is too large' })
      return undefined
    }
    let body
    try {
      body = JSON.parse(text)
    } catch {
      sendJson(res, 400, { code: 'bad-request', message: 'request body is not valid JSON' })
      return undefined
    }
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      sendJson(res, 400, { code: 'bad-request', message: 'request body must be a JSON object' })
      return undefined
    }
    for (const field of fields) {
      if (typeof body[field] !== 'string') {
        sendJson(res, 400, { code: 'bad-request', message: `field "${field}" must be a string` })
        return undefined
      }
    }
    return body
  }

  /** Query parameter as a required string. */
  const queryParam = (url, name) => {
    const value = url.searchParams.get(name)
    if (value === null || value.length === 0) return undefined
    return value
  }

  /** Run one operation and answer with its value or its failure. */
  const answerWith = async (res, action, input) => {
    try {
      const value = await operate(action, input)
      sendJson(res, 200, { ok: true, value })
    } catch (error) {
      sendJson(res, 200, { ok: false, error: messageOf(error) })
    }
  }

  /** Serve one PDF inline for the browser's viewer. */
  const servePdf = async (res, paper) => {
    try {
      const target = await lib.pdfPathOf(paper)
      const bytes = await fsp.readFile(target)
      res.statusCode = 200
      res.setHeader('content-type', 'application/pdf')
      res.setHeader('cache-control', 'no-store')
      res.setHeader('content-disposition', `inline; filename*=UTF-8''${encodeURIComponent(path.basename(target))}`)
      res.end(bytes)
    } catch (error) {
      sendJson(res, 404, { ok: false, error: messageOf(error) })
    }
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: ROUTE_PREFIX,
    handler: async (req, res) => {
      // Trust fence: Host/Origin check plus browser authentication.
      const rejection = ctx.connection.requestRejection(req)
      if (rejection !== undefined) {
        res.statusCode = rejection
        res.end()
        return
      }
      const url = new URL(String(req.url), 'http://localhost')
      const sub = url.pathname.slice(ROUTE_PREFIX.length).replace(/\/+$/, '')
      try {
        if (req.method === 'GET') {
          switch (sub) {
            case '/state':
              return await answerWith(res, 'list', {})
            case '/note': {
              const name = queryParam(url, 'name')
              if (name === undefined) return sendJson(res, 400, { code: 'bad-request', message: 'name is required' })
              return await answerWith(res, 'read_note', { paper: name })
            }
            case '/search': {
              const query = queryParam(url, 'q')
              if (query === undefined) return sendJson(res, 400, { code: 'bad-request', message: 'q is required' })
              return await answerWith(res, 'search_notes', { query })
            }
            case '/study': {
              const studyPath = queryParam(url, 'path')
              if (studyPath === undefined) return sendJson(res, 400, { code: 'bad-request', message: 'path is required' })
              try {
                const value = await lib.readStudyFile(studyPath)
                sendJson(res, 200, { ok: true, value })
              } catch (error) {
                sendJson(res, 200, { ok: false, error: messageOf(error) })
              }
              return
            }
            case '/skill-files': {
              try {
                const prompt = await lib.readingPrompt()
                sendJson(res, 200, { ok: true, value: { files: SKILL_FILES, readingPrompt: prompt } })
              } catch (error) {
                sendJson(res, 200, { ok: false, error: messageOf(error) })
              }
              return
            }
            case '/skill-file': {
              const name = queryParam(url, 'name')
              if (name === undefined) return sendJson(res, 400, { code: 'bad-request', message: 'name is required' })
              try {
                const value = await readSkillFile(name)
                sendJson(res, 200, { ok: true, value })
              } catch (error) {
                sendJson(res, 200, { ok: false, error: messageOf(error) })
              }
              return
            }
            case '/pdf': {
              const name = queryParam(url, 'name')
              if (name === undefined) return sendJson(res, 400, { code: 'bad-request', message: 'name is required' })
              return await servePdf(res, name)
            }
            case '/git-status':
              return await answerWith(res, 'git_status', {})
            default:
              sendJson(res, 404, { code: 'not-found', message: `no route ${sub}` })
          }
          return
        }
        if (req.method === 'POST') {
          switch (sub) {
            case '/download': {
              const body = await parseBody(req, res, ['url'])
              if (body === undefined) return
              return await answerWith(res, 'download', body)
            }
            case '/rename': {
              const body = await parseBody(req, res, ['from', 'to'])
              if (body === undefined) return
              return await answerWith(res, 'rename', body)
            }
            case '/move': {
              const body = await parseBody(req, res, ['paper'])
              if (body === undefined) return
              return await answerWith(res, 'move', { paper: body.paper, folder: body.folder ?? '' })
            }
            case '/delete': {
              const body = await parseBody(req, res, ['target'])
              if (body === undefined) return
              return await answerWith(res, 'delete', body)
            }
            case '/create-folder': {
              const body = await parseBody(req, res, ['folder'])
              if (body === undefined) return
              return await answerWith(res, 'create_folder', body)
            }
            case '/reveal': {
              const body = await parseBody(req, res, ['target'])
              if (body === undefined) return
              return await answerWith(res, 'reveal', body)
            }
            case '/set-workspace': {
              const body = await parseBody(req, res, ['path'])
              if (body === undefined) return
              return await answerWith(res, 'set_workspace', body)
            }
            case '/git-sync':
              return await answerWith(res, 'git_sync', {})
            case '/chat-session': {
              const body = await parseBody(req, res, ['paper'])
              if (body === undefined) return
              try {
                const value = await lib.setChatSession(body.paper, String(body.sessionId ?? ''))
                sendJson(res, 200, { ok: true, value })
              } catch (error) {
                sendJson(res, 200, { ok: false, error: messageOf(error) })
              }
              return
            }
            case '/skill-file': {
              const body = await parseBody(req, res, ['name', 'content'])
              if (body === undefined) return
              try {
                const value = await writeSkillFile(body.name, body.content)
                sendJson(res, 200, { ok: true, value })
              } catch (error) {
                sendJson(res, 200, { ok: false, error: messageOf(error) })
              }
              return
            }
            case '/reading-prompt': {
              const body = await parseBody(req, res, ['content'])
              if (body === undefined) return
              try {
                await lib.saveReadingPrompt(body.content)
                sendJson(res, 200, { ok: true, value: { saved: true } })
              } catch (error) {
                sendJson(res, 200, { ok: false, error: messageOf(error) })
              }
              return
            }
            case '/save-note': {
              const body = await parseBody(req, res, ['paper', 'content'], MAX_NOTE_BODY_BYTES)
              if (body === undefined) return
              return await answerWith(res, 'save_note', body)
            }
            case '/delete-note': {
              const body = await parseBody(req, res, ['name'])
              if (body === undefined) return
              try {
                await lib.deleteNote(body.name)
                sendJson(res, 200, { ok: true, value: { ok: true } })
              } catch (error) {
                sendJson(res, 200, { ok: false, error: messageOf(error) })
              }
              return
            }
            default:
              sendJson(res, 404, { code: 'not-found', message: `no route ${sub}` })
          }
          return
        }
        res.statusCode = 405
        res.setHeader('allow', 'GET, POST')
        res.end()
      } catch (error) {
        sendJson(res, 500, { ok: false, error: messageOf(error) })
      }
    },
  }), 'paper-library: routes')
}
