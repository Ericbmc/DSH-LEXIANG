import { createInterface } from 'node:readline'

// The plugin speaks stdio to DSH and legacy Streamable HTTP to Lexiang.
// This isolates DSH's newer MCP SDK negotiation from servers that advertise the
// 2026-07-28 revision but do not stamp every result with a resultType.
const UPSTREAM_PROTOCOL_VERSION = '2025-11-25'
const AUTH_HEADER = process.env.LEXIANG_AUTH_HEADER || ''
const MCP_URL = process.env.LEXIANG_MCP_URL || ''
const DEBUG = process.env.LEXIANG_BRIDGE_DEBUG === '1'
const REQUEST_TIMEOUT_MS = 120_000

if (!MCP_URL) {
  console.error('dsh-lexiang-mcp bridge: LEXIANG_MCP_URL is required')
  process.exit(1)
}

let upstreamSession = null
const pending = new Map()

function debug(...args) {
  if (DEBUG) console.error('[lexiang-bridge]', ...args)
}

function emit(message) {
  process.stdout.write(JSON.stringify(message) + '\n')
}

function errorResponse(id, code, message, data) {
  return { jsonrpc: '2.0', id, error: { code, message, ...(data === undefined ? {} : { data }) } }
}

function upstreamHeaders() {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    'MCP-Protocol-Version': UPSTREAM_PROTOCOL_VERSION,
  }
  if (AUTH_HEADER) headers.Authorization = AUTH_HEADER
  if (upstreamSession) headers['Mcp-Session-Id'] = upstreamSession
  return headers
}

function parseSse(text, onMessage) {
  const messages = []
  let data = []
  const flush = () => {
    if (data.length === 0) return
    const raw = data.join('\n')
    data = []
    try {
      const value = JSON.parse(raw)
      if (Array.isArray(value)) messages.push(...value)
      else messages.push(value)
    } catch {
      debug('ignoring non-JSON SSE data')
    }
  }
  for (const line of text.split(/\r?\n/)) {
    if (line === '') flush()
    else if (line.startsWith('data:')) data.push(line.slice(5).trimStart())
  }
  flush()
  for (const value of messages) onMessage(value)
  return messages
}

async function callUpstream(method, params, id, signal, options = {}) {
  const response = await fetch(MCP_URL, {
    method: 'POST',
    headers: upstreamHeaders(),
    body: JSON.stringify({
      jsonrpc: '2.0',
      ...(id === undefined ? {} : { id }),
      method,
      ...(params === undefined ? {} : { params }),
    }),
    signal,
  })

  const session = response.headers.get('mcp-session-id')
  if (session) upstreamSession = session

  const contentType = response.headers.get('content-type') || ''
  const text = response.status === 202 ? '' : await response.text()
  debug(method, response.status, contentType, text.length)

  if (contentType.includes('text/event-stream')) {
    let matched
    parseSse(text, (message) => {
      if (message && typeof message === 'object' && 'method' in message) {
        // Progress or other server notifications are part of the session.
        emit(message)
      } else if (message && message.id === id) {
        matched = message
      }
    })
    if (matched) return matched
  }

  if (text) {
    try {
      const parsed = JSON.parse(text)
      if (Array.isArray(parsed)) {
        const match = parsed.find((item) => item && item.id === id)
        if (match) return match
      } else if (parsed && typeof parsed === 'object') {
        if (parsed.id === id || 'error' in parsed) return parsed
      }
    } catch {
      debug('upstream returned a non-JSON response')
    }
  }

  if (!response.ok) {
    return errorResponse(id, response.status === 401 || response.status === 403 ? -32001 : -32603, `Lexiang MCP responded with HTTP ${response.status}${text ? ': ' + text.slice(0, 300) : ''}`)
  }
  if (id === undefined) return undefined
  return errorResponse(id, -32603, `Lexiang MCP returned no result for ${method}`)
}

async function handleRequest(message) {
  const { id } = message
  const method = typeof message.method === 'string' ? message.method : ''
  const controller = new AbortController()
  if (id !== undefined && id !== null) pending.set(String(id), controller)
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    if (method === 'initialize') {
      const params = { ...(message.params || {}), protocolVersion: UPSTREAM_PROTOCOL_VERSION }
      delete params._meta
      return await callUpstream('initialize', params, id, controller.signal)
    }
    if (method === 'notifications/initialized') {
      await callUpstream(method, message.params, undefined, controller.signal).catch(() => {})
      return undefined
    }
    if (method === 'ping') return { jsonrpc: '2.0', id, result: {} }

    // Methods introduced after the legacy MCP protocol are rejected so a
    // newer client falls back to the ordinary initialize handshake.
    if (method === 'server/discover' || method === 'subscriptions/listen' || method.startsWith('tasks/')) {
      if (id === undefined || id === null) return undefined
      return errorResponse(id, -32601, `Method not supported by this bridge: ${method}`)
    }

    const result = await callUpstream(method, message.params, id, controller.signal)
    if (id === undefined || id === null) return undefined
    return result
  } catch (error) {
    if (id === undefined || id === null) return undefined
    if (error && error.name === 'AbortError') {
      return errorResponse(id, -32800, `Lexiang MCP request cancelled or timed out: ${method}`)
    }
    const text = error && error.message ? error.message : String(error)
    debug('upstream failure', method, text)
    return errorResponse(id, -32603, `Lexiang MCP request failed: ${text}`)
  } finally {
    clearTimeout(timer)
    if (id !== undefined && id !== null) pending.delete(String(id))
  }
}

function dispatch(message) {
  if (!message || typeof message !== 'object' || Array.isArray(message)) return
  if (!('method' in message)) return
  const { id } = message
  if (id === undefined || id === null) {
    if (message.method === 'notifications/cancelled') {
      const controller = pending.get(String(message.params && message.params.requestId))
      if (controller) controller.abort()
      return
    }
    // Fire-and-forget notifications are forwarded without a response.
    handleRequest(message).catch((error) => debug('notification failed', error && error.message))
    return
  }
  handleRequest(message).then((response) => {
    if (response !== undefined) emit(response)
  }).catch((error) => {
    emit(errorResponse(id, -32603, `Lexiang MCP bridge error: ${error && error.message ? error.message : String(error)}`))
  })
}

const input = createInterface({ input: process.stdin, crlfDelay: Infinity })
input.on('line', (line) => {
  const text = line.trim()
  if (!text) return
  let message
  try {
    message = JSON.parse(text)
  } catch {
    emit(errorResponse(null, -32700, 'Parse error'))
    return
  }
  dispatch(message)
})
input.on('close', () => {
  for (const controller of pending.values()) controller.abort()
  process.exit(0)
})
