import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { fileURLToPath } from 'node:url'

import { apply, inject, name } from '../lib/index.js'
import { CONFIG_DEFAULTS } from '../lib/shared.js'

const API = '/plugins/dsh-lexiang-mcp/api'

function createHarness(options = {}) {
  const harness = {
    config: { ...CONFIG_DEFAULTS, ...(options.config || {}) },
    token: options.token ?? null,
    existingServer: Boolean(options.existingServer),
    status: options.status === undefined ? { state: 'connected', toolCount: 2 } : options.status,
    registered: null,
    routes: [],
    effects: [],
    registerCalls: [],
    restartCalls: [],
    probeCalls: [],
    editCalls: [],
    setCalls: [],
    unsetCalls: [],
    describeCalls: [],
    restartError: null,
    probeError: null,
  }

  harness.ctx = {
    effect(fn) {
      const disposer = fn()
      harness.effects.push(disposer)
      return disposer
    },
    fiber: { entry: { id: 'lexiang-plugin-row' } },
    credentials: {
      async describe(ref) {
        harness.describeCalls.push(ref)
        return harness.token === null
          ? { configured: false, writable: true }
          : { configured: true, writable: true, source: 'store' }
      },
      async set(ref, value) {
        harness.setCalls.push([ref, value])
        harness.token = value
      },
      async unset(ref) {
        harness.unsetCalls.push(ref)
        harness.token = null
      },
    },
    configEditor: {
      async edit(entry, change) {
        harness.editCalls.push(entry)
        harness.config = { ...change(harness.config) }
        return harness.config
      },
    },
    mcpManager: {
      register(serverName, entry) {
        harness.registerCalls.push([serverName, entry])
        if (harness.existingServer) {
          throw new Error('MCP server "' + serverName + '" already exists')
        }
        if (harness.registered) {
          throw new Error('MCP server "' + serverName + '" already exists')
        }
        harness.registered = { name: serverName, entry }
        return () => {
          harness.registered = null
        }
      },
      async list() {
        const entries = []
        if (harness.registered) entries.push({ name: harness.registered.name, configured: false, status: harness.status })
        if (harness.existingServer) entries.push({ name: 'lexiang', configured: true, status: null })
        return entries
      },
      async probe(serverName, probeOptions) {
        harness.probeCalls.push([serverName, probeOptions])
        if (harness.probeError) throw harness.probeError
        return { ok: true, toolCount: 2, toolNames: ['search_knowledge', 'get_knowledge'], durationMs: 12 }
      },
      async restart(serverName) {
        harness.restartCalls.push(serverName)
        if (harness.restartError) throw harness.restartError
      },
    },
    webServer: {
      register(route) {
        harness.routes.push(route)
        return () => {}
      },
    },
  }

  return harness
}

function mount(harness) {
  apply(harness.ctx, harness.config)
  return harness.routes[harness.routes.length - 1]
}

function createResponse() {
  let finish
  const done = new Promise((resolve) => {
    finish = resolve
  })
  return {
    done,
    status: undefined,
    headers: undefined,
    body: '',
    writableEnded: false,
    destroyed: false,
    headersSent: false,
    writeHead(status, headers) {
      this.status = status
      this.headers = headers
      this.headersSent = true
      return this
    },
    end(chunk) {
      this.body = chunk === undefined ? '' : String(chunk)
      this.writableEnded = true
      finish(this)
    },
  }
}

async function request(route, method, path, body, contentType = 'application/json') {
  const chunks = body === undefined ? [] : [Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))]
  const req = Readable.from(chunks)
  req.method = method
  req.url = path
  req.headers = {}
  if (body !== undefined) req.headers['content-type'] = contentType
  const res = createResponse()
  await route.handler(req, res)
  const finished = await res.done
  return {
    status: finished.status,
    headers: finished.headers,
    body: finished.body,
    json: finished.body ? JSON.parse(finished.body) : null,
  }
}

const configured = { companyFrom: 'acme', preset: 'knowledge', enabled: true, endpoint: '' }

test('plugin exports', () => {
  assert.equal(name, 'dsh-lexiang-mcp')
  assert.deepEqual(inject, ['configEditor', 'credentials', 'mcpManager', 'webServer'])
})

test('registers the Lexiang stdio bridge with a credential-template header', async () => {
  const harness = createHarness({ config: configured, token: 'tok_secret' })
  const route = mount(harness)

  assert.equal(harness.registerCalls.length, 1)
  const [serverName, entry] = harness.registerCalls[0]
  assert.equal(serverName, 'lexiang')
  assert.equal(entry.transport, 'stdio')
  assert.equal(entry.command, process.execPath)
  assert.deepEqual(entry.args, [fileURLToPath(new URL('../lib/bridge.mjs', import.meta.url))])
  assert.equal(entry.env.ELECTRON_RUN_AS_NODE, '1')
  assert.equal(entry.env.LEXIANG_AUTH_HEADER, 'Bearer ${credential:LEXIANG_TOKEN}')
  assert.equal(entry.env.LEXIANG_MCP_URL, 'https://mcp.lexiang-app.com/mcp?company_from=acme&preset=knowledge')
  assert.equal(entry.env.LEXIANG_AUTH_HEADER.includes('tok_secret'), false)

  assert.equal(route.path, API)
  assert.equal(route.kind, 'prefix')
  assert.equal(route.auth, 'required')
  assert.equal(typeof route.handler, 'function')

  const stateResponse = await request(route, 'GET', API + '/state')
  assert.equal(stateResponse.status, 200)
  assert.equal(stateResponse.headers['cache-control'], 'no-store')
  assert.equal(stateResponse.json.ok, true)
  assert.deepEqual(stateResponse.json.state.config, configured)
  assert.deepEqual(stateResponse.json.state.token, { configured: true, writable: true, source: 'store' })
  assert.equal(stateResponse.json.state.registered, true)
  assert.equal(stateResponse.json.state.nameConflict, false)
  assert.equal(stateResponse.json.state.registrationError, null)
  assert.deepEqual(stateResponse.json.state.status, { state: 'connected', toolCount: 2 })
  assert.equal(stateResponse.json.state.serverName, 'lexiang')
  assert.equal(stateResponse.json.state.credentialRef, 'LEXIANG_TOKEN')
  assert.equal(stateResponse.json.state.endpointDefault, 'https://mcp.lexiang-app.com/mcp')

  const testResponse = await request(route, 'POST', API + '/test')
  assert.equal(testResponse.status, 200)
  assert.equal(testResponse.json.ok, true)
  assert.deepEqual(testResponse.json.result, { ok: true, toolCount: 2, toolNames: ['search_knowledge', 'get_knowledge'], durationMs: 12 })
  assert.deepEqual(harness.probeCalls, [['lexiang', { timeoutMs: 15000, maxToolNames: 20 }]])

  const restartResponse = await request(route, 'POST', API + '/restart')
  assert.equal(restartResponse.status, 200)
  assert.deepEqual(restartResponse.json, { ok: true })
  assert.deepEqual(harness.restartCalls, ['lexiang'])
})

test('auto preset omits preset and custom endpoints do not carry access_token', () => {
  const harness = createHarness({
    config: {
      companyFrom: 'acme',
      preset: 'auto',
      enabled: true,
      endpoint: 'https://mcp.example.com/mcp?tenant=42&access_token=leak&preset=stale',
    },
    token: 'tok_secret',
  })
  mount(harness)
  const entry = harness.registerCalls[0][1]
  const url = new URL(entry.env.LEXIANG_MCP_URL)
  assert.equal(url.origin + url.pathname, 'https://mcp.example.com/mcp')
  assert.equal(url.searchParams.get('tenant'), '42')
  assert.equal(url.searchParams.get('company_from'), 'acme')
  assert.equal(url.searchParams.has('preset'), false)
  assert.equal(url.searchParams.has('access_token'), false)
})

test('saving configuration stores the token and edits the plugin config row', async () => {
  const harness = createHarness({ config: {}, token: null })
  const route = mount(harness)
  assert.equal(harness.registerCalls.length, 0)

  const response = await request(route, 'POST', API + '/save', {
    companyFrom: ' acme ',
    preset: 'knowledge.file',
    enabled: true,
    endpoint: ' https://mcp.lexiang-app.com/mcp ',
    token: '  tok_new  ',
  })
  assert.deepEqual(response.json, { ok: true })
  assert.deepEqual(harness.setCalls, [['LEXIANG_TOKEN', 'tok_new']])
  assert.deepEqual(harness.editCalls, [harness.ctx.fiber.entry])
  assert.deepEqual(harness.config, {
    companyFrom: 'acme',
    preset: 'knowledge.file',
    enabled: true,
    endpoint: 'https://mcp.lexiang-app.com/mcp',
  })
  assert.deepEqual(harness.restartCalls, [])
})

test('saving only a new token restarts the registered server', async () => {
  const harness = createHarness({ config: configured, token: 'old-token' })
  const route = mount(harness)

  const response = await request(route, 'POST', API + '/save', { ...configured, token: 'new-token' })
  assert.deepEqual(response.json, { ok: true })
  assert.deepEqual(harness.setCalls, [['LEXIANG_TOKEN', 'new-token']])
  assert.equal(harness.token, 'new-token')
  assert.equal(harness.editCalls.length, 0)
  assert.deepEqual(harness.restartCalls, ['lexiang'])
})

test('save reports validation errors without side effects', async () => {
  const harness = createHarness({ config: {}, token: null })
  const route = mount(harness)
  const cases = [
    [{ companyFrom: '', preset: 'knowledge', enabled: true, endpoint: '' }, 'companyRequired'],
    [{ companyFrom: 'bad company', preset: 'knowledge', enabled: true, endpoint: '' }, 'invalidCompany'],
    [{ companyFrom: 'acme', preset: 'knowledge', enabled: true, endpoint: '' }, 'tokenRequired'],
    [{ companyFrom: 'acme', preset: 'knowledge', enabled: true, endpoint: '', token: 'bad token' }, 'invalidToken'],
    [{ companyFrom: 'acme', preset: 'knowledge.all', enabled: true, endpoint: '' }, 'invalidPreset'],
    [{ companyFrom: 'acme', preset: 'knowledge', enabled: true, endpoint: 'http://example.com/mcp' }, 'invalidEndpoint'],
  ]
  for (const [payload, errorCode] of cases) {
    const response = await request(route, 'POST', API + '/save', payload)
    assert.equal(response.status, 200, errorCode)
    assert.equal(response.json.ok, false, errorCode)
    assert.equal(response.json.errorCode, errorCode)
    assert.equal(typeof response.json.message, 'string')
  }
  assert.deepEqual(harness.setCalls, [])
  assert.deepEqual(harness.editCalls, [])
  assert.deepEqual(harness.restartCalls, [])
})

test('disabled connections can be saved without a token', async () => {
  const harness = createHarness({ config: configured, token: null })
  const route = mount(harness)
  const response = await request(route, 'POST', API + '/save', { ...configured, enabled: false })
  assert.deepEqual(response.json, { ok: true })
  assert.equal(harness.config.enabled, false)
  // A config edit re-applies the plugin in DSH; simulate that remount.
  harness.effects[0]()
  const remounted = mount(harness)
  const testResponse = await request(remounted, 'POST', API + '/test')
  assert.equal(testResponse.json.errorCode, 'disabled')
})

test('clearing the token unsets the credential and restarts the server', async () => {
  const harness = createHarness({ config: configured, token: 'tok_secret' })
  const route = mount(harness)
  const response = await request(route, 'POST', API + '/token/clear')
  assert.equal(response.status, 200)
  assert.deepEqual(response.json, { ok: true, tokenConfigured: false })
  assert.deepEqual(harness.unsetCalls, ['LEXIANG_TOKEN'])
  assert.equal(harness.token, null)
  assert.deepEqual(harness.restartCalls, ['lexiang'])
})

test('clearing the token still succeeds with a warning when restart fails', async () => {
  const harness = createHarness({ config: configured, token: 'tok_secret' })
  const route = mount(harness)
  harness.restartError = new Error('restart refused')
  const response = await request(route, 'POST', API + '/token/clear')
  assert.equal(response.json.ok, true)
  assert.equal(response.json.tokenConfigured, false)
  assert.equal(response.json.warning, 'restart refused')
})

test('detects an existing MCP server with the same name', async () => {
  const harness = createHarness({ config: configured, token: 'tok_secret', existingServer: true })
  const route = mount(harness)
  await Promise.resolve()

  assert.equal(harness.registered, null)
  const state = await request(route, 'GET', API + '/state')
  assert.equal(state.json.state.registered, false)
  assert.equal(state.json.state.nameConflict, true)
  assert.match(state.json.state.registrationError, /already exists/)
  const testResponse = await request(route, 'POST', API + '/test')
  assert.equal(testResponse.json.errorCode, 'nameConflict')
})

test('probe errors are reported without throwing', async () => {
  const harness = createHarness({ config: configured, token: 'tok_secret' })
  const route = mount(harness)
  harness.probeError = new Error('401 Unauthorized from Lexiang')
  const response = await request(route, 'POST', API + '/test')
  assert.equal(response.status, 200)
  assert.deepEqual(response.json, { ok: false, errorCode: 'probeFailed', message: '401 Unauthorized from Lexiang' })
})

test('HTTP errors use the expected status codes', async () => {
  const harness = createHarness({ config: configured, token: 'tok_secret' })
  const route = mount(harness)

  let response = await request(route, 'GET', API + '/save')
  assert.equal(response.status, 405)
  assert.equal(response.headers.Allow, 'POST')
  assert.equal(response.json.errorCode, 'methodNotAllowed')

  response = await request(route, 'POST', API + '/state')
  assert.equal(response.status, 405)
  assert.equal(response.headers.Allow, 'GET')

  response = await request(route, 'POST', API + '/save', '{}', 'text/plain')
  assert.equal(response.status, 415)
  assert.equal(response.json.errorCode, 'unsupportedMediaType')

  response = await request(route, 'POST', API + '/save', '{bad json')
  assert.equal(response.status, 400)
  assert.equal(response.json.errorCode, 'invalidPayload')

  response = await request(route, 'POST', API + '/save', '')
  assert.equal(response.status, 400)
  assert.equal(response.json.errorCode, 'invalidPayload')

  response = await request(route, 'POST', API + '/save', JSON.stringify({ x: 'a'.repeat(17_000) }))
  assert.equal(response.status, 413)
  assert.equal(response.json.errorCode, 'invalidPayload')

  response = await request(route, 'POST', API + '/save', [])
  assert.equal(response.status, 200)
  assert.equal(response.json.errorCode, 'invalidPayload')

  response = await request(route, 'GET', API + '/unknown')
  assert.equal(response.status, 404)
  assert.equal(response.json.errorCode, 'notFound')
})

test('cleanup disposes the MCP registration and route', () => {
  const harness = createHarness({ config: configured, token: 'tok_secret' })
  mount(harness)
  assert.equal(harness.effects.length, 2)
  assert.equal(harness.registered !== null, true)
  harness.effects[0]()
  assert.equal(harness.registered, null)
  assert.doesNotThrow(() => harness.effects[1]())
})
