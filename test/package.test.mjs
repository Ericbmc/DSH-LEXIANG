import test from 'node:test'
import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { PACKAGE_VERSION, PLUGIN_ID } from '../lib/shared.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (relative) => readFile(path.join(root, relative), 'utf8')
const json = async (relative) => JSON.parse(await read(relative))

test('package manifest matches the plugin identity and bundle layout', async () => {
  const pkg = await json('package.json')
  assert.equal(pkg.name, PLUGIN_ID)
  assert.equal(pkg.version, PACKAGE_VERSION)
  assert.equal(pkg.license, 'Apache-2.0')
  assert.equal(pkg.repository?.url, 'git+https://github.com/Ericbmc/DSH-LEXIANG.git')
  assert.equal(pkg.homepage, 'https://github.com/Ericbmc/DSH-LEXIANG')
  assert.equal(pkg.bugs?.url, 'https://github.com/Ericbmc/DSH-LEXIANG/issues')
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh?.client?.platform, 'web')

  for (const file of ['lib', 'assets', 'locale', 'README.md', 'PUBLISHING.md', 'LICENSE', 'screenshots.json', 'cordis.patch.yml']) {
    assert.ok(pkg.files.includes(file), `package.json files should include ${file}`)
  }
  for (const file of ['lib/index.js', 'lib/shared.js', 'lib/client.js', 'cordis.patch.yml', 'locale/en.json', 'locale/zh.json', 'assets/logo.svg', 'assets/icon-180.png', 'assets/screenshot-settings.png', 'screenshots.json', 'README.md', 'PUBLISHING.md', 'LICENSE']) {
    await assert.doesNotReject(access(path.join(root, file)), `${file} should exist`)
  }

  const patch = await read('cordis.patch.yml')
  assert.match(patch, /id: dsh-lexiang-mcp/)
  assert.match(patch, /name: dsh-lexiang-mcp/)
})

test('marketplace icon and screenshots are valid PNG assets', async () => {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const dimensions = async (relative) => {
    const data = await readFile(path.join(root, relative))
    assert.ok(data.subarray(0, 8).equals(signature), `${relative} should be a PNG`)
    return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) }
  }

  assert.deepEqual(await dimensions('assets/icon-180.png'), { width: 180, height: 180 })
  const screenshot = await dimensions('assets/screenshot-settings.png')
  assert.ok(screenshot.width >= 1200 && screenshot.height >= 1000, 'settings screenshot should be full size')

  const shots = await json('screenshots.json')
  assert.ok(Array.isArray(shots) && shots.length >= 1 && shots.length <= 8)
  for (const relative of shots) {
    assert.equal(typeof relative, 'string')
    assert.ok(!relative.startsWith('/') && !relative.split('/').includes('..'), 'screenshot paths must stay inside the plugin')
    await assert.doesNotReject(access(path.join(root, relative)), `${relative} should exist`)
  }
  assert.ok(shots.includes('assets/screenshot-settings.png'))
})

test('localized market metadata and the catalog template are complete', async () => {
  for (const locale of ['en', 'zh']) {
    const meta = (await json(`locale/${locale}.json`)).meta
    assert.ok(typeof meta.title === 'string' && meta.title.length > 0)
    assert.ok(typeof meta.description === 'string' && meta.description.length > 0)
  }

  const entry = await read('publishing/Ericbmc__DSH-LEXIANG.yml')
  assert.match(entry, /^url: https:\/\/github\.com\/Ericbmc\/DSH-LEXIANG$/m)
  assert.match(entry, /^name: Ericbmc\/DSH-LEXIANG$/m)
  assert.match(entry, /^category: tools$/m)
  assert.match(entry, /^icon: https:\/\/raw\.githubusercontent\.com\/Ericbmc\/DSH-LEXIANG\/main\/assets\/icon-180\.png$/m)
  assert.doesNotMatch(entry, /^\s*#/m, 'catalog YAML must not contain comments')
  assert.match(entry, /^  en: (?:'.+\.'|.+\.)$/m)
  assert.match(entry, /^  zh: .+。$/m)
})
