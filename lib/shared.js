export const PLUGIN_ID = 'dsh-lexiang-mcp'
export const PACKAGE_VERSION = '0.1.0'
export const SERVER_NAME = 'lexiang'
export const CREDENTIAL_REF = 'LEXIANG_TOKEN'
export const DEFAULT_ENDPOINT = 'https://mcp.lexiang-app.com/mcp'

export const PRESET_IDS = Object.freeze([
  'knowledge',
  'knowledge.entry',
  'knowledge.space',
  'knowledge.file',
  'knowledge.block',
  'teamspace.team',
  'auto',
])

export const CONFIG_DEFAULTS = Object.freeze({
  companyFrom: '',
  preset: 'knowledge',
  enabled: true,
  endpoint: '',
})

const COMPANY_FROM_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/
const TOKEN_MAX_LENGTH = 8192

export class ConfigError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'ConfigError'
    this.code = code
  }
}

export function normalizeConfig(input) {
  const source = input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  return {
    companyFrom: typeof source.companyFrom === 'string' ? source.companyFrom.trim() : CONFIG_DEFAULTS.companyFrom,
    preset: PRESET_IDS.includes(source.preset) ? source.preset : CONFIG_DEFAULTS.preset,
    enabled: typeof source.enabled === 'boolean' ? source.enabled : CONFIG_DEFAULTS.enabled,
    endpoint: typeof source.endpoint === 'string' ? source.endpoint.trim() : CONFIG_DEFAULTS.endpoint,
  }
}

export function validateCompanyFrom(value) {
  if (typeof value !== 'string' || !COMPANY_FROM_PATTERN.test(value)) {
    throw new ConfigError('invalidCompany', 'company_from must start with a letter or digit and contain only letters, digits, dots, underscores, or hyphens (maximum 128 characters).')
  }
  return value
}

export function validateEndpoint(value) {
  if (!value) return ''
  let url
  try {
    url = new URL(value)
  } catch {
    throw new ConfigError('invalidEndpoint', 'The MCP endpoint must be a valid URL.')
  }
  const loopback = url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]'
  if (url.username || url.password || url.hash) {
    throw new ConfigError('invalidEndpoint', 'The MCP endpoint must not contain credentials or a fragment.')
  }
  if (url.protocol !== 'https:' && !(loopback && url.protocol === 'http:')) {
    throw new ConfigError('invalidEndpoint', 'The MCP endpoint must use HTTPS (plain HTTP is allowed only for loopback debugging).')
  }
  return value
}

export function validateToken(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > TOKEN_MAX_LENGTH || /[\s\u0000-\u001f\u007f]/.test(value)) {
    throw new ConfigError('invalidToken', 'The access token must be a non-empty single-line value without whitespace (maximum 8192 characters).')
  }
  return value
}

export function validateConfig(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ConfigError('invalidPayload', 'The configuration payload must be an object.')
  }
  const rawCompany = input.companyFrom
  const rawPreset = input.preset
  const rawEnabled = input.enabled
  const rawEndpoint = input.endpoint
  if (typeof rawCompany !== 'string' || typeof rawPreset !== 'string' || typeof rawEnabled !== 'boolean' || typeof rawEndpoint !== 'string') {
    throw new ConfigError('invalidPayload', 'companyFrom, preset, enabled, and endpoint are required with their expected types.')
  }
  const companyFrom = rawCompany.trim()
  if (companyFrom) validateCompanyFrom(companyFrom)
  if (!PRESET_IDS.includes(rawPreset)) {
    throw new ConfigError('invalidPreset', 'The tool preset is not supported.')
  }
  validateEndpoint(rawEndpoint.trim())
  return {
    companyFrom,
    preset: rawPreset,
    enabled: rawEnabled,
    endpoint: rawEndpoint.trim(),
  }
}

export function buildMcpUrl(input) {
  const config = normalizeConfig(input)
  if (!config.companyFrom) {
    throw new ConfigError('companyRequired', 'company_from is required to build the Lexiang MCP URL.')
  }
  validateCompanyFrom(config.companyFrom)
  if (config.endpoint) validateEndpoint(config.endpoint)
  let url
  try {
    url = new URL(config.endpoint || DEFAULT_ENDPOINT)
  } catch {
    throw new ConfigError('invalidEndpoint', 'The MCP endpoint must be a valid URL.')
  }
  url.searchParams.set('company_from', config.companyFrom)
  if (config.preset === 'auto') url.searchParams.delete('preset')
  else url.searchParams.set('preset', config.preset)
  // Tokens are supplied through a credential template header, never in the URL.
  url.searchParams.delete('access_token')
  return url.toString()
}

export function credentialHeaderValue(ref = CREDENTIAL_REF) {
  return 'Bearer ${credential:' + ref + '}'
}

export function sameConfig(left, right) {
  return left.companyFrom === right.companyFrom
    && left.preset === right.preset
    && left.enabled === right.enabled
    && left.endpoint === right.endpoint
}
