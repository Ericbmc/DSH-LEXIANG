import test from 'node:test'
import assert from 'node:assert/strict'

import {
  CONFIG_DEFAULTS,
  CREDENTIAL_REF,
  DEFAULT_ENDPOINT,
  PRESET_IDS,
  buildMcpUrl,
  credentialHeaderValue,
  normalizeConfig,
  sameConfig,
  validateConfig,
  validateEndpoint,
  validateToken,
  ConfigError,
} from '../lib/shared.js'

const baseConfig = {
  companyFrom: 'acme',
  preset: 'knowledge',
  enabled: true,
  endpoint: '',
}

test('defaults and normalization', () => {
  assert.equal(CREDENTIAL_REF, 'LEXIANG_TOKEN')
  assert.equal(DEFAULT_ENDPOINT, 'https://mcp.lexiang-app.com/mcp')
  assert.deepEqual(PRESET_IDS, [
    'knowledge',
    'knowledge.entry',
    'knowledge.space',
    'knowledge.file',
    'knowledge.block',
    'teamspace.team',
    'auto',
  ])
  assert.deepEqual(normalizeConfig(undefined), { ...CONFIG_DEFAULTS })
  assert.deepEqual(normalizeConfig({ companyFrom: ' acme ', preset: 'unknown', enabled: 'yes', endpoint: ' https://example.com/mcp ' }), {
    companyFrom: 'acme',
    preset: 'knowledge',
    enabled: true,
    endpoint: 'https://example.com/mcp',
  })
})

test('buildMcpUrl carries company_from and preset but never a token', () => {
  const url = new URL(buildMcpUrl(baseConfig))
  assert.equal(url.origin + url.pathname, 'https://mcp.lexiang-app.com/mcp')
  assert.equal(url.searchParams.get('company_from'), 'acme')
  assert.equal(url.searchParams.get('preset'), 'knowledge')
  assert.equal(url.searchParams.has('access_token'), false)
  assert.equal(url.toString().includes('tok'), false)
})

test('buildMcpUrl omits preset for auto mode', () => {
  const url = new URL(buildMcpUrl({ ...baseConfig, preset: 'auto' }))
  assert.equal(url.searchParams.has('preset'), false)
  assert.equal(url.searchParams.get('company_from'), 'acme')
})

test('buildMcpUrl strips token and stale preset from custom endpoints', () => {
  const endpoint = 'https://mcp.example.com/mcp?tenant=42&access_token=leak&preset=stale'
  const url = new URL(buildMcpUrl({ ...baseConfig, preset: 'knowledge.file', endpoint }))
  assert.equal(url.origin + url.pathname, 'https://mcp.example.com/mcp')
  assert.equal(url.searchParams.get('tenant'), '42')
  assert.equal(url.searchParams.get('company_from'), 'acme')
  assert.equal(url.searchParams.get('preset'), 'knowledge.file')
  assert.equal(url.searchParams.has('access_token'), false)
})

test('credential header uses the DSH credential template', () => {
  assert.equal(credentialHeaderValue(), 'Bearer ${credential:LEXIANG_TOKEN}')
  assert.equal(credentialHeaderValue('OTHER_REF'), 'Bearer ${credential:OTHER_REF}')
})

test('validateConfig accepts a complete valid payload', () => {
  assert.deepEqual(validateConfig({ ...baseConfig, companyFrom: '  acme  ', endpoint: ' https://mcp.lexiang-app.com/mcp ' }), {
    companyFrom: 'acme',
    preset: 'knowledge',
    enabled: true,
    endpoint: 'https://mcp.lexiang-app.com/mcp',
  })
})

test('validateConfig enforces field types and values', () => {
  assert.throws(() => validateConfig(null), (error) => error instanceof ConfigError && error.code === 'invalidPayload')
  assert.throws(() => validateConfig({ ...baseConfig, companyFrom: 123 }), /expected types/)
  assert.equal(validateConfig({ ...baseConfig, companyFrom: '' }).companyFrom, '')
  assert.throws(() => validateConfig({ ...baseConfig, companyFrom: 'bad company' }), (error) => error.code === 'invalidCompany')
})

test('company identifiers follow the documented character set', () => {
  for (const valid of ['a', 'acme', 'ACME_01.test-ok', '0company']) {
    assert.doesNotThrow(() => validateConfig({ ...baseConfig, companyFrom: valid }))
  }
  for (const invalid of ['-acme', '.acme', '_acme', 'acme corp', 'acme/space', 'a'.repeat(129)]) {
    assert.throws(() => validateConfig({ ...baseConfig, companyFrom: invalid }), (error) => error.code === 'invalidCompany')
  }
})

test('presets are restricted to the supported set', () => {
  for (const preset of PRESET_IDS) {
    assert.doesNotThrow(() => validateConfig({ ...baseConfig, preset }))
  }
  assert.throws(() => validateConfig({ ...baseConfig, preset: 'knowledge.all' }), (error) => error.code === 'invalidPreset')
})

test('endpoint validation allows HTTPS and loopback HTTP only', () => {
  assert.equal(validateEndpoint(''), '')
  assert.equal(validateEndpoint('https://mcp.lexiang-app.com/mcp'), 'https://mcp.lexiang-app.com/mcp')
  assert.equal(validateEndpoint('http://localhost:8787/mcp'), 'http://localhost:8787/mcp')
  assert.equal(validateEndpoint('http://127.0.0.1:8787/mcp'), 'http://127.0.0.1:8787/mcp')
  assert.equal(validateEndpoint('http://[::1]:8787/mcp'), 'http://[::1]:8787/mcp')
  for (const invalid of [
    'not a url',
    'http://mcp.example.com/mcp',
    'ftp://example.com/mcp',
    'https://user:pass@example.com/mcp',
    'https://example.com/mcp#fragment',
    'https://example.com/mcp?access_token=leak',
  ]) {
    if (invalid.includes('access_token=leak')) {
      assert.doesNotThrow(() => validateEndpoint(invalid))
    } else {
      assert.throws(() => validateEndpoint(invalid), (error) => error.code === 'invalidEndpoint', invalid)
    }
  }
})

test('tokens reject empty, whitespace, control characters, and oversized values', () => {
  assert.equal(validateToken('lxmcp_abc123'), 'lxmcp_abc123')
  for (const invalid of ['', 'token with space', 'line\nbreak', 'tab\there', 'a'.repeat(8193), 42]) {
    assert.throws(() => validateToken(invalid), (error) => error.code === 'invalidToken')
  }
  assert.doesNotThrow(() => validateToken('a'.repeat(8192)))
})

test('sameConfig compares all fields', () => {
  assert.equal(sameConfig(baseConfig, { ...baseConfig }), true)
  assert.equal(sameConfig(baseConfig, { ...baseConfig, enabled: false }), false)
  assert.equal(sameConfig(baseConfig, { ...baseConfig, preset: 'auto' }), false)
})
