import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

const clientFile = fileURLToPath(new URL('../lib/client.js', import.meta.url))

const PRESET_KEYS = [
  'preset_knowledge',
  'preset_knowledgeEntry',
  'preset_knowledgeSpace',
  'preset_knowledgeFile',
  'preset_knowledgeBlock',
  'preset_teamspaceTeam',
  'preset_auto',
  'presetDesc_knowledge',
  'presetDesc_knowledgeEntry',
  'presetDesc_knowledgeSpace',
  'presetDesc_knowledgeFile',
  'presetDesc_knowledgeBlock',
  'presetDesc_teamspaceTeam',
  'presetDesc_auto',
]

const STATUS_KEYS = [
  'connected',
  'connecting',
  'waitingCredentials',
  'waitingAuthorization',
  'reconnecting',
  'failed',
  'closed',
  'disabled',
  'nameConflict',
  'unconfigured',
  'noToken',
  'notStarted',
  'starting',
  'unknown',
].map((code) => 'status_' + code)

const ERROR_CODES = [
  'invalidCompany',
  'companyRequired',
  'invalidPreset',
  'invalidEndpoint',
  'invalidToken',
  'invalidPayload',
  'tokenRequired',
  'unsupportedMediaType',
  'saveFailed',
  'nameConflict',
  'disabled',
  'notConfigured',
  'notRegistered',
  'probeFailed',
  'restartFailed',
  'clearFailed',
  'methodNotAllowed',
  'notFound',
  'internalError',
  'generic',
  'loadState',
  'http',
].map((code) => 'err_' + code)

async function loadClientDefinition() {
  let definition = null
  globalThis.window = {
    __ModuleLoader__: {
      load(value) {
        definition = value
      },
    },
  }
  try {
    await import(pathToFileURL(clientFile).href + '?t=' + Date.now())
  } finally {
    delete globalThis.window
  }
  return definition
}

test('client bundle registers locale dictionaries and the bundle settings slot', async () => {
  const definition = await loadClientDefinition()
  assert.ok(definition)
  assert.equal(definition.id, 'dsh-lexiang-mcp')
  assert.equal(typeof definition.factory, 'function')

  const reactStub = {
    createElement(type, props, ...children) {
      return { type, props: props || {}, children }
    },
  }
  const required = []
  const clientModule = definition.factory((name) => {
    required.push(name)
    assert.equal(name, 'react')
    return reactStub
  })
  assert.deepEqual(required, ['react'])
  assert.deepEqual(clientModule.inject, ['slots', 'locale'])
  assert.equal(typeof clientModule.apply, 'function')

  const captured = { effects: [] }
  const ctx = {
    effect(fn, label) {
      captured.effects.push(label)
      return fn()
    },
    locale: {
      register(ns, dicts) {
        captured.localeNs = ns
        captured.dicts = dicts
        return () => {}
      },
      bind(ns) {
        captured.bindNs = ns
        return (key) => captured.dicts.zh[key] ?? key
      },
      subscribe() {
        return () => {}
      },
      getSnapshot() {
        return { active: 'zh-CN' }
      },
    },
    slots: {
      inject(slotName, callback) {
        captured.injectedSlot = slotName
        callback()
      },
      register(meta, component) {
        captured.slotMeta = meta
        captured.component = component
        return () => {}
      },
    },
  }
  clientModule.apply(ctx)

  assert.equal(captured.localeNs, 'dsh-lexiang-mcp')
  assert.equal(captured.bindNs, 'dsh-lexiang-mcp')
  assert.deepEqual(captured.effects, ['dsh-lexiang-mcp: locale'])
  assert.deepEqual(Object.keys(captured.dicts).sort(), ['en', 'zh'])
  assert.equal(captured.injectedSlot, 'plugins.bundle.config')
  assert.deepEqual(captured.slotMeta, {
    name: 'plugins.bundle.config',
    key: 'dsh-lexiang-mcp',
    locale: 'dsh-lexiang-mcp',
  })

  assert.equal(captured.component({ view: 'summary' }), null)
  const page = captured.component({ view: 'page' })
  assert.equal(typeof page.type, 'function')
  assert.equal(typeof page.props.t, 'function')
  assert.equal(typeof page.props.subscribe, 'function')
  assert.equal(typeof page.props.getActive, 'function')
  assert.equal(page.props.t('title'), '腾讯乐享知识库')
})

test('Chinese and English dictionaries have identical keys and non-empty strings', async () => {
  const definition = await loadClientDefinition()
  const reactStub = { createElement(type, props, ...children) { return { type, props: props || {}, children } } }
  const clientModule = definition.factory(() => reactStub)
  let dicts = null
  clientModule.apply({
    effect(fn) { return fn() },
    locale: {
      register(ns, value) { dicts = value; return () => {} },
      bind() { return (key) => dicts.zh[key] ?? key },
      subscribe() { return () => {} },
      getSnapshot() { return { active: 'zh-CN' } },
    },
    slots: {
      inject(name, callback) { callback() },
      register() { return () => {} },
    },
  })
  assert.ok(dicts)
  assert.deepEqual(Object.keys(dicts.zh).sort(), Object.keys(dicts.en).sort())
  for (const [locale, dictionary] of Object.entries(dicts)) {
    for (const [key, value] of Object.entries(dictionary)) {
      assert.equal(typeof value, 'string', locale + '.' + key)
      assert.ok(value.trim().length > 0, locale + '.' + key)
    }
    assert.notEqual(dictionary.title, undefined, locale)
    assert.notEqual(dictionary.title, 'title', locale)
  }
  assert.equal(dicts.zh.title, '腾讯乐享知识库')
  assert.equal(dicts.en.title, 'Tencent Lexiang Knowledge Base')
})

test('all literal translation keys used by the client exist in both dictionaries', async () => {
  const definition = await loadClientDefinition()
  const clientModule = definition.factory(() => ({ createElement() {} }))
  let dicts = null
  clientModule.apply({
    effect(fn) { return fn() },
    locale: {
      register(ns, value) { dicts = value; return () => {} },
      bind() { return (key) => dicts.zh[key] ?? key },
      subscribe() { return () => {} },
      getSnapshot() { return { active: 'zh-CN' } },
    },
    slots: { inject(name, callback) { callback() }, register() { return () => {} } },
  })

  const source = readFileSync(clientFile, 'utf8')
  const literalKeys = new Set(PRESET_KEYS)
  for (const key of STATUS_KEYS) literalKeys.add(key)
  for (const key of ERROR_CODES) literalKeys.add(key)
  for (const match of source.matchAll(/\bt\('([A-Za-z0-9_]+)'\)/g)) literalKeys.add(match[1])

  const missingZh = []
  const missingEn = []
  for (const key of literalKeys) {
    if (!Object.prototype.hasOwnProperty.call(dicts.zh, key)) missingZh.push(key)
    if (!Object.prototype.hasOwnProperty.call(dicts.en, key)) missingEn.push(key)
  }
  assert.deepEqual(missingZh, [])
  assert.deepEqual(missingEn, [])
  assert.ok(literalKeys.size > 90, 'expected the scan to find the dictionary usage')
})
