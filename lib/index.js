import { fileURLToPath } from 'node:url'
import {
  CREDENTIAL_REF,
  ConfigError,
  DEFAULT_ENDPOINT,
  PACKAGE_VERSION,
  PLUGIN_ID,
  SERVER_NAME,
  buildMcpUrl,
  credentialHeaderValue,
  normalizeConfig,
  sameConfig,
  validateConfig,
  validateToken,
} from './shared.js'

export const name = PLUGIN_ID
export const inject = ['configEditor', 'credentials', 'mcpManager', 'webServer']

const API_BASE = '/plugins/' + PLUGIN_ID + '/api'
const MAX_BODY_BYTES = 16 * 1024
const PROBE_TIMEOUT_MS = 15_000
const PROBE_MAX_TOOL_NAMES = 20
const BRIDGE_PATH = fileURLToPath(new URL('./bridge.mjs', import.meta.url))

const ROUTE_METHODS = Object.freeze({
  state: 'GET',
  save: 'POST',
  test: 'POST',
  restart: 'POST',
  'token/clear': 'POST',
})

class HttpError extends Error {
  constructor(status, code, message) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.code = code
  }
}

function messageOf(error) {
  if (error instanceof Error) return error.message || String(error)
  if (typeof error === 'string') return error
  try {
    return JSON.stringify(error)
  } catch {
    return String(error)
  }
}

function publicMessage(error) {
  const message = messageOf(error).replace(/\s+/g, ' ').trim()
  return message.length > 500 ? message.slice(0, 497) + '...' : message
}

function fail(errorCode, message) {
  return { ok: false, errorCode, message }
}

function looksLikeNameConflict(error) {
  const text = [error && error.code, error && error.message, messageOf(error)].filter(Boolean).join(' ')
  return /server|name|lexiang|mcp|服务器|名称/i.test(text)
    && /already|duplicate|exists|conflict|taken|in use|occupied|已存在|重复|占用/i.test(text)
}

function sendJson(res, status, payload, extraHeaders) {
  if (!res || res.writableEnded || res.destroyed) return
  const body = JSON.stringify(payload)
  const headers = {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...(extraHeaders || {}),
  }
  if (!res.headersSent) res.writeHead(status, headers)
  res.end(body)
}

function readJson(req, limit) {
  return new Promise((resolve, reject) => {
    const contentType = String(req.headers && req.headers['content-type'] || '').split(';')[0].trim().toLowerCase()
    if (contentType !== 'application/json') {
      req.resume()
      reject(new HttpError(415, 'unsupportedMediaType', 'Content-Type must be application/json.'))
      return
    }
    let total = 0
    let tooLarge = false
    const chunks = []
    req.on('data', (chunk) => {
      total += chunk.length
      if (total > limit) {
        tooLarge = true
        chunks.length = 0
      } else {
        chunks.push(chunk)
      }
    })
    req.on('end', () => {
      if (tooLarge) {
        reject(new HttpError(413, 'invalidPayload', 'Request body is too large.'))
        return
      }
      const text = Buffer.concat(chunks).toString('utf8').trim()
      if (!text) {
        reject(new HttpError(400, 'invalidPayload', 'A JSON request body is required.'))
        return
      }
      try {
        resolve(JSON.parse(text))
      } catch {
        reject(new HttpError(400, 'invalidPayload', 'Request body must be valid JSON.'))
      }
    })
    req.on('aborted', () => {
      reject(new HttpError(400, 'invalidPayload', 'The request was aborted.'))
    })
    req.on('error', (error) => reject(error))
  })
}

class LexiangHost {
  constructor(ctx, rawConfig) {
    this.ctx = ctx
    this.config = normalizeConfig(rawConfig)
    this.registered = false
    this.nameConflict = false
    this.registrationError = null
  }

  mountServer() {
    this.registered = false
    this.nameConflict = false
    this.registrationError = null

    if (!this.config.enabled || !this.config.companyFrom) {
      return () => {}
    }

    let disposeRegistration = null
    try {
      const url = buildMcpUrl(this.config)
      const dispose = this.ctx.mcpManager.register(SERVER_NAME, {
        transport: 'stdio',
        command: process.execPath,
        args: [BRIDGE_PATH],
        env: {
          ELECTRON_RUN_AS_NODE: '1',
          LEXIANG_AUTH_HEADER: credentialHeaderValue(CREDENTIAL_REF),
          LEXIANG_MCP_URL: url,
        },
      })
      if (typeof dispose === 'function') disposeRegistration = dispose
      this.registered = true
    } catch (error) {
      this.registered = false
      this.registrationError = publicMessage(error)
      this.nameConflict = looksLikeNameConflict(error)
      this.detectConflictLater()
    }

    return () => {
      this.registered = false
      if (disposeRegistration) {
        try {
          disposeRegistration()
        } catch {
          // The MCP manager owns the final cleanup; this plugin is already leaving.
        }
        disposeRegistration = null
      }
    }
  }

  detectConflictLater() {
    Promise.resolve().then(async () => {
      try {
        const list = await this.ctx.mcpManager.list()
        if (Array.isArray(list) && list.some((entry) => entry && entry.name === SERVER_NAME)) {
          this.nameConflict = true
        }
      } catch {
        // Keep the original registration failure for the settings page.
      }
    })
  }

  async getMcpEntry() {
    try {
      const list = await this.ctx.mcpManager.list()
      if (!Array.isArray(list)) return null
      return list.find((entry) => entry && entry.name === SERVER_NAME) || null
    } catch {
      return null
    }
  }

  async tokenState() {
    const info = await this.ctx.credentials.describe(CREDENTIAL_REF)
    return {
      configured: Boolean(info && info.configured),
      writable: Boolean(info && info.writable),
      source: info && info.configured && typeof info.source === 'string' ? info.source : undefined,
    }
  }

  async handleHttp(req, res) {
    try {
      const url = new URL(req.url || '/', 'http://dsh.internal')
      const path = url.pathname
      if (path !== API_BASE && !path.startsWith(API_BASE + '/')) {
        sendJson(res, 404, fail('notFound', 'The requested plugin endpoint does not exist.'))
        return
      }
      const route = path.slice(API_BASE.length).replace(/^\/+|\/+$/g, '')
      if (!Object.prototype.hasOwnProperty.call(ROUTE_METHODS, route)) {
        sendJson(res, 404, fail('notFound', 'The requested plugin endpoint does not exist.'))
        return
      }
      const expectedMethod = ROUTE_METHODS[route]
      if (req.method !== expectedMethod) {
        sendJson(res, 405, fail('methodNotAllowed', 'This endpoint does not support ' + String(req.method || '') + '.'), { Allow: expectedMethod })
        return
      }

      if (route === 'state') return await this.handleState(res)
      if (route === 'save') return await this.handleSave(req, res)
      if (route === 'test') return await this.handleTest(res)
      if (route === 'restart') return await this.handleRestart(res)
      if (route === 'token/clear') return await this.handleClearToken(res)
    } catch (error) {
      if (error instanceof HttpError) {
        sendJson(res, error.status, fail(error.code, error.message))
        return
      }
      const message = publicMessage(error)
      console.error('[dsh-lexiang-mcp] request failed:', message)
      sendJson(res, 500, fail('internalError', message))
    }
  }

  async handleState(res) {
    const token = await this.tokenState()
    const entry = this.registered ? await this.getMcpEntry() : null
    sendJson(res, 200, {
      ok: true,
      state: {
        config: this.config,
        token,
        registered: this.registered,
        nameConflict: this.nameConflict,
        registrationError: this.registrationError,
        status: entry && entry.status ? entry.status : null,
        serverName: SERVER_NAME,
        credentialRef: CREDENTIAL_REF,
        endpointDefault: DEFAULT_ENDPOINT,
        version: PACKAGE_VERSION,
      },
    })
  }

  async handleSave(req, res) {
    let payload
    try {
      payload = await readJson(req, MAX_BODY_BYTES)
    } catch (error) {
      if (error instanceof HttpError) {
        sendJson(res, error.status, fail(error.code, error.message))
        return
      }
      throw error
    }

    let config
    let token = null
    try {
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw new ConfigError('invalidPayload', 'The request body must be a JSON object.')
      }
      config = validateConfig(payload)
      if (payload.token !== undefined && payload.token !== null) {
        if (typeof payload.token !== 'string') {
          throw new ConfigError('invalidToken', 'The access token must be a string.')
        }
        const candidate = payload.token.trim()
        if (candidate) token = validateToken(candidate)
      }
      if (config.enabled) {
        if (!config.companyFrom) {
          throw new ConfigError('companyRequired', 'company_from is required when the connection is enabled.')
        }
        if (!token) {
          let info
          try {
            info = await this.ctx.credentials.describe(CREDENTIAL_REF)
          } catch (error) {
            return sendJson(res, 200, fail('saveFailed', publicMessage(error)))
          }
          if (!info || !info.configured) {
            throw new ConfigError('tokenRequired', 'An access token is required when the connection is enabled.')
          }
        }
      }
    } catch (error) {
      if (error instanceof ConfigError) {
        return sendJson(res, 200, fail(error.code, error.message))
      }
      throw error
    }

    if (token) {
      try {
        await this.ctx.credentials.set(CREDENTIAL_REF, token)
      } catch (error) {
        return sendJson(res, 200, fail('saveFailed', publicMessage(error)))
      }
    }

    if (!sameConfig(this.config, config)) {
      try {
        await this.ctx.configEditor.edit(this.ctx.fiber.entry, (current) => ({
          ...current,
          companyFrom: config.companyFrom,
          preset: config.preset,
          enabled: config.enabled,
          endpoint: config.endpoint,
        }))
      } catch (error) {
        return sendJson(res, 200, fail('saveFailed', publicMessage(error)))
      }
      return sendJson(res, 200, { ok: true })
    }

    if (token && this.registered) {
      try {
        await this.ctx.mcpManager.restart(SERVER_NAME)
      } catch (error) {
        return sendJson(res, 200, { ok: true, warning: publicMessage(error) })
      }
    }
    return sendJson(res, 200, { ok: true })
  }

  preconditionFailure() {
    if (this.nameConflict) return fail('nameConflict', 'An MCP server named "' + SERVER_NAME + '" already exists.')
    if (!this.config.enabled) return fail('disabled', 'The Lexiang connection is disabled.')
    if (!this.config.companyFrom) return fail('notConfigured', 'company_from is not configured.')
    if (!this.registered) return fail('notRegistered', 'The Lexiang MCP server is not started.')
    return null
  }

  async handleTest(res) {
    const precheck = this.preconditionFailure()
    if (precheck) return sendJson(res, 200, precheck)
    try {
      const result = await this.ctx.mcpManager.probe(SERVER_NAME, {
        timeoutMs: PROBE_TIMEOUT_MS,
        maxToolNames: PROBE_MAX_TOOL_NAMES,
      })
      sendJson(res, 200, { ok: true, result })
    } catch (error) {
      sendJson(res, 200, fail('probeFailed', publicMessage(error)))
    }
  }

  async handleRestart(res) {
    const precheck = this.preconditionFailure()
    if (precheck) return sendJson(res, 200, precheck)
    try {
      await this.ctx.mcpManager.restart(SERVER_NAME)
      sendJson(res, 200, { ok: true })
    } catch (error) {
      sendJson(res, 200, fail('restartFailed', publicMessage(error)))
    }
  }

  async handleClearToken(res) {
    try {
      await this.ctx.credentials.unset(CREDENTIAL_REF)
    } catch (error) {
      return sendJson(res, 200, fail('clearFailed', publicMessage(error)))
    }

    let info
    try {
      info = await this.ctx.credentials.describe(CREDENTIAL_REF)
    } catch (error) {
      return sendJson(res, 200, fail('clearFailed', publicMessage(error)))
    }

    let warning
    if (this.registered) {
      try {
        await this.ctx.mcpManager.restart(SERVER_NAME)
      } catch (error) {
        warning = publicMessage(error)
      }
    }
    const response = {
      ok: true,
      tokenConfigured: Boolean(info && info.configured),
      source: info && info.configured && typeof info.source === 'string' ? info.source : undefined,
    }
    if (warning) response.warning = warning
    sendJson(res, 200, response)
  }
}

export function apply(ctx, config) {
  const host = new LexiangHost(ctx, config)
  ctx.effect(() => host.mountServer(), 'dsh-lexiang-mcp: register Lexiang MCP server')
  ctx.effect(() => ctx.webServer.register({
    auth: 'required',
    kind: 'prefix',
    path: API_BASE,
    handler: (req, res) => host.handleHttp(req, res),
  }), 'dsh-lexiang-mcp: settings API')
}
