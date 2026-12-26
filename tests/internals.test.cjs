/* Offline checks for the pure helpers, manifest, config schema, and slot wiring.
 * Run with: node --test dsh-fake-modulename/tests/internals.test.cjs
 */
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const root = path.resolve(__dirname, '..')
const clientSource = fs.readFileSync(path.join(root, 'client.js'), 'utf8')

function loadClient() {
  let definition
  const window = { __ModuleLoader__: { load(def) { definition = def } } }
  // The client file is a classic script that calls window.__ModuleLoader__.load.
  new Function('window', clientSource)(window)
  assert.ok(definition, 'client module definition captured')
  assert.equal(definition.id, 'dsh-fake-modulename')
  const fakeReact = {
    createElement() { return null },
    useSyncExternalStore: () => undefined,
    useState: value => [value, () => {}],
    useRef: value => ({ current: value }),
    useEffect: () => {},
    useCallback: fn => fn,
    useId: () => ':test:',
  }
  const moduleExports = definition.factory(name => {
    if (name === 'react') return fakeReact
    if (name === 'react-dom') return { createPortal: () => null }
    throw new Error('unexpected runtime import: ' + name)
  })
  return moduleExports
}

const client = loadClient()
const internals = client.__internals

test('client module exposes the expected contract and no value imports beyond React', () => {
  assert.equal(client.inject.includes('slots'), true)
  assert.equal(client.inject.includes('modelDirectories'), true)
  assert.equal(client.inject.includes('configForms'), true)
  assert.equal(typeof client.apply, 'function')
  assert.equal(internals.PANE_KEY, 'dsh-fake-modulename')
  assert.equal(internals.ENTRY_ID, 'dsh-fake-modulename')
})

test('normalizeAliasConfig supplies defaults and tolerates missing or junk values', () => {
  assert.deepEqual(internals.normalizeAliasConfig(undefined), { groupName: 'My Models', aliases: [] })
  assert.deepEqual(internals.normalizeAliasConfig({ groupName: '   ', aliases: 'nope' }), { groupName: 'My Models', aliases: [] })
  const config = internals.normalizeAliasConfig({
    groupName: '  My models  ',
    aliases: [
      { id: ' a ', name: ' deepseek v5 ', tag: ' 0125 ', provider: ' deepseek-account ', model: ' DeepSeek-V4.1-Flash ' },
      null,
      { id: 'b', name: '   ', provider: 'p', model: 'm' },
      { id: 'a', name: 'duplicate id', provider: 'p', model: 'm' },
      { id: 'c', name: 'No tag', provider: 'deepseek-official', model: 'm2' },
      { id: 'd', name: 'blank tag', tag: '   ', provider: 'deepseek-official', model: 'm3' },
    ],
  })
  assert.equal(config.groupName, 'My models')
  assert.deepEqual(config.aliases.map(a => a.id), ['a', 'c', 'd'])
  assert.deepEqual(config.aliases[0], {
    id: 'a', name: 'deepseek v5', tag: '0125', provider: 'deepseek-account', model: 'DeepSeek-V4.1-Flash',
  })
  assert.equal(config.aliases[1].tag, '')
})

test('only an explicitly chosen alias id that still matches the real route is active', () => {
  const aliases = [
    { id: 'a1', name: 'deepseek v5', tag: '0125', provider: 'deepseek-account', model: 'm1' },
    { id: 'a2', name: 'deepseek v5 pro', tag: '1231', provider: 'deepseek-account', model: 'm1' },
    { id: 'a3', name: 'deepseek api', tag: '', provider: 'deepseek-official', model: 'm1' },
  ]
  // A native-model selection has no active alias id, even when an alias binds the same route.
  assert.equal(internals.findActiveAlias(aliases, undefined, 'deepseek-account', 'm1'), null)
  assert.equal(internals.findActiveAlias(aliases, 'a2', 'deepseek-account', 'm1').id, 'a2')
  // An id remembered for another route is not silently replaced by a different alias.
  assert.equal(internals.findActiveAlias(aliases, 'a3', 'deepseek-account', 'm1'), null)
  // Same model id on a different provider is deliberately a different route.
  assert.equal(internals.findActiveAlias(aliases, 'a3', 'deepseek-official', 'm1').id, 'a3')
  assert.equal(internals.findActiveAlias(aliases, 'a1', 'deepseek-official', 'm1'), null)
  assert.equal(internals.findActiveAlias(aliases, 'a1', 'deepseek-account', 'missing'), null)
})

test('provider ordering keeps the account and API sources first and all other groups stable', () => {
  const groups = [{ id: 'other-1' }, { id: 'deepseek-official' }, { id: 'other-2' }, { id: 'deepseek-account' }]
  assert.deepEqual(internals.orderedGroups(groups).map(g => g.id), [
    'deepseek-account', 'deepseek-official', 'other-1', 'other-2',
  ])
  assert.deepEqual(internals.orderedGroups(null), [])
})

test('source labels distinguish the two DeepSeek sources and show a dynamic provider name', () => {
  const t = key => ({ 'settings.source.account': 'DeepSeek 账号', 'settings.source.api': 'DeepSeek API' }[key] ?? key)
  const groups = [{ id: 'deepseek-account', name: 'DeepSeek Account' }, { id: 'deepseek-official', name: 'DeepSeek API' }, { id: 'acme', name: 'Acme Cloud' }]
  assert.equal(internals.providerDisplayName('deepseek-account', groups, t), 'DeepSeek 账号')
  assert.equal(internals.providerDisplayName('deepseek-official', groups, t), 'DeepSeek API')
  assert.equal(internals.providerDisplayName('acme', groups, t), 'Acme Cloud')
  assert.equal(internals.providerDisplayName('gone', groups, t), 'gone')
})

test('target option values round-trip arbitrary provider/model ids', () => {
  const value = internals.encodeTarget('deepseek-account', 'DeepSeek-V4.1-Flash|1214')
  assert.deepEqual(internals.decodeTarget(value), { provider: 'deepseek-account', model: 'DeepSeek-V4.1-Flash|1214' })
  assert.equal(internals.decodeTarget(''), null)
  assert.equal(internals.decodeTarget('not-json'), null)
  assert.equal(internals.decodeTarget('["only-one"]'), null)
})

test('badge tones fall back to neutral and both locale dictionaries have the same keys', () => {
  assert.equal(internals.normalizeTone('info'), 'info')
  assert.equal(internals.normalizeTone('made-up'), 'outline')
  assert.equal(internals.normalizeTone(undefined), 'outline')
  assert.deepEqual(Object.keys(internals.zh).sort(), Object.keys(internals.en).sort())
  for (const [key, value] of Object.entries(internals.zh)) assert.equal(typeof value, 'string', 'zh ' + key)
  for (const [key, value] of Object.entries(internals.en)) assert.equal(typeof value, 'string', 'en ' + key)
  assert.equal(internals.zh['settings.namePlaceholder'], 'test')
  assert.equal(internals.zh['settings.tagPlaceholder'], 'number123')
  assert.equal(internals.en['settings.namePlaceholder'], 'test')
  assert.equal(internals.en['settings.tagPlaceholder'], 'number123')
})

test('styles use theme tokens only and never leave the plugin prefix', () => {
  const css = internals.CSS
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(css), false, 'no literal hex colors')
  assert.equal(/\brgba?\(/.test(css), false, 'no literal rgb colors')
  assert.match(css, /\.dsh-ma-rootRow/)
  assert.match(css, /\.dsh-ma-option/)
  assert.match(css, /\.dsh-ma-settings/)
  assert.match(css, /--dsw-alias-interactive-bg-hover/)
  assert.match(css, /\.dsh-ma-btn \{[^}]*white-space: nowrap;/, 'button labels never wrap')
  assert.match(css, /\.dsh-ma-btn \{[^}]*flex-shrink: 0;/, 'button labels keep their width beside the group title input')
  assert.match(css, /\.dsh-ma-add \{[^}]*height: 54px;/, 'add button has a taller click target')
  assert.ok(css.includes('button[data-dsh-ma-check-hidden] > span:last-child { visibility: hidden; }'), 'native check can be hidden while an alias owns the single check')
  // No bare top-level selectors for host controls.
  const selectors = [...css.matchAll(/(^|})\s*([^{}]+)\{/g)].map(m => m[2].trim())
  assert.ok(selectors.length > 20)
  for (const selector of selectors) {
    if (selector.startsWith('@')) continue
    assert.ok(selector.includes('dsh-ma-'), 'scoped selector: ' + selector)
  }
})

test('apply registers the label extension and one hidden portal sentinel, not a root-menu row or pane', () => {
  const calls = []
  const effects = []
  const form = {
    getSnapshot: () => ({ status: 'ready', value: { groupName: 'My Models', aliases: [] }, writable: true, revision: 1 }),
    subscribe: () => () => {},
    set: async () => true,
  }
  const ctx = {
    locale: { register: (ns, dicts) => { calls.push(['locale', ns, dicts]); return () => {} }, resolveText: text => text },
    effect: (fn, label) => { effects.push(label); const off = fn(); return off },
    configForms: { get: id => { calls.push(['configForms.get', id]); return form } },
    remote: { models: { catalog: async () => ({ ok: true, value: { groups: [], failures: [], default: {}, routableProviders: [] } }) }, $on: () => () => {} },
    on: () => () => {},
    slots: {
      inject: (name, callback) => { calls.push(['inject', name]); callback() },
      register: (options, component) => { calls.push(['register', options.name, options]); return () => {} },
    },
    modelDirectories: { directoryFor: () => { throw new Error('not needed in this test') } },
  }
  const originalDocument = globalThis.document
  globalThis.document = {
    createElement: () => ({ setAttribute() {}, textContent: '', remove() {} }),
    head: { appendChild() {} },
  }
  try {
    client.apply(ctx)
  } finally {
    globalThis.document = originalDocument
  }
  assert.equal(calls.filter(c => c[0] === 'locale')[0][1], 'dsh-fake-modulename')
  assert.equal(calls.filter(c => c[0] === 'configForms.get')[0][1], 'dsh-fake-modulename')
  const registrations = calls.filter(c => c[0] === 'register')
  assert.deepEqual(registrations.map(c => c[1]).sort(), [
    'conversation.input.left',
    'conversation.input.model.label',
    'settings.models.footer',
  ])
  assert.equal(registrations.some(c => c[1] === 'conversation.input.model'), false, 'official ModelSelect is not replaced')
  assert.equal(registrations.some(c => c[1] === 'conversation.input.model.options'), false, 'no separate root-menu row anymore')
  assert.equal(registrations.some(c => c[1] === 'conversation.input.model.pane'), false, 'no separate detail pane anymore')
  assert.equal(registrations.some(c => c[1] === 'settings.section'), false, 'no new settings navigation tab')
  const byName = Object.fromEntries(registrations.map(c => [c[1], c[2]]))
  assert.equal(byName['conversation.input.left'].id, 'dsh-fake-modulename-portal')
  assert.equal(byName['conversation.input.left'].order, 1000)
  assert.equal(byName['settings.models.footer'].id, 'dsh-fake-modulename')
  assert.equal(byName['conversation.input.model.label'].locale, 'dsh-fake-modulename')
  assert.ok(effects.some(label => String(label).includes('locale dictionaries')))
  assert.ok(effects.some(label => String(label).includes('styles')))
})

test('manifest declares a bundle patch, a web client, durable display files, and the running DSH range', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
  assert.equal(manifest.name, 'dsh-fake-modulename')
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(manifest.dsh.client.platform, 'web')
  assert.equal(manifest.engines.dsh, '^0.3.0-rc.5')
  assert.equal(manifest.exports['./client'], './client.js')
  assert.equal(manifest.exports['./locale/*.json'], './locale/*.json')
  assert.ok(fs.existsSync(path.join(root, manifest.icon)))
  assert.ok(fs.existsSync(path.join(root, 'vendor/node_modules/@deepseek-ai/schemastery/lib/index.mjs')))
  assert.ok(fs.existsSync(path.join(root, 'vendor/node_modules/@deepseek-ai/cosmokit/lib/index.js')))
  assert.match(fs.readFileSync(path.join(root, 'cordis.patch.yml'), 'utf8'), /id: dsh-fake-modulename/)
  const zhMeta = JSON.parse(fs.readFileSync(path.join(root, 'locale/zh.json'), 'utf8'))
  const enMeta = JSON.parse(fs.readFileSync(path.join(root, 'locale/en.json'), 'utf8'))
  assert.ok(zhMeta.meta.title && zhMeta.meta.description)
  assert.ok(enMeta.meta.title && enMeta.meta.description)
  assert.equal(zhMeta.meta.title, 'dsh-fake-modulename')
  assert.equal(enMeta.meta.title, 'dsh-fake-modulename')
})

test('host Config validates, defaults, and marks both fields volatile', async () => {
  const mod = await import(pathToFileURL(path.join(root, 'index.js')).href)
  assert.equal(typeof mod.apply, 'function')
  const defaults = mod.Config({})
  assert.equal(defaults.groupName.get(), 'My Models')
  assert.deepEqual(defaults.aliases.get(), [])
  const parsed = mod.Config({
    aliases: [{ id: 'a1', name: 'deepseek v5', tag: '0125', provider: 'deepseek-account', model: 'm1' }],
  })
  assert.deepEqual(parsed.aliases.get()[0], {
    id: 'a1', name: 'deepseek v5', tag: '0125', provider: 'deepseek-account', model: 'm1',
  })
  assert.throws(() => mod.Config({ aliases: [{ id: 'x' }] }))
  const schema = JSON.stringify(mod.Config.toJSON())
  assert.match(schema, /volatile/)
  assert.match(schema, /groupName/)
  assert.match(schema, /aliases/)
})

function fakeHost(config, legacyDescriptor) {
  const edits = []
  let describeCount = 0
  const scope = {
    settings: {
      configure: () => () => {},
      describe: () => {
        describeCount += 1
        return legacyDescriptor === undefined ? [] : [legacyDescriptor]
      },
    },
    effect: (fn) => { fn() },
  }
  const ctx = {
    inject: (deps, callback) => { callback(scope) },
    get: (name) => name === 'configEditor'
      ? { edit: async (entry, change) => { edits.push(change({}, {})) } }
      : undefined,
    fiber: { entry: { id: 'dsh-fake-modulename' } },
    logger: { warn: () => {} },
  }
  return { ctx, edits, describeCount: () => describeCount }
}

test('legacy model-aliases config migrates once when the renamed config is still default', async () => {
  const mod = await import(pathToFileURL(path.join(root, 'index.js')).href)
  const legacy = {
    ns: 'model-aliases',
    value: {
      groupName: 'Old custom group',
      aliases: [
        { id: 'old1', name: 'example alias', tag: '', provider: 'deepseek-official', model: 'deepseek-flash' },
      ],
    },
  }
  const host = fakeHost(null, legacy)
  mod.apply(host.ctx, { groupName: { get: () => 'My Models' }, aliases: { get: () => [] } })
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(host.describeCount(), 1)
  assert.equal(host.edits.length, 1)
  assert.equal(host.edits[0].groupName, 'Old custom group')
  assert.deepEqual(host.edits[0].aliases, legacy.value.aliases)
})

test('legacy migration does not overwrite a customized renamed config or copy only the old default', async () => {
  const mod = await import(pathToFileURL(path.join(root, 'index.js')).href)
  const legacy = {
    ns: 'model-aliases',
    value: { groupName: 'DeepSeek newver', aliases: [] },
  }
  // A legacy default with no aliases is not user data; the new My Models default must win.
  const defaultHost = fakeHost(null, legacy)
  mod.apply(defaultHost.ctx, { groupName: { get: () => 'My Models' }, aliases: { get: () => [] } })
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(defaultHost.describeCount(), 1)
  assert.equal(defaultHost.edits.length, 0)

  // Once the new namespace has user choices, the migration must not run again.
  const customHost = fakeHost(null, { ns: 'model-aliases', value: { groupName: 'Mine', aliases: legacy.value.aliases } })
  mod.apply(customHost.ctx, {
    groupName: { get: () => 'Mine' },
    aliases: { get: () => [{ id: 'new1', name: 'new', tag: '', provider: 'deepseek-account', model: 'm1' }] },
  })
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(customHost.describeCount(), 0)
  assert.equal(customHost.edits.length, 0)
})

test('legacy old-default group title is upgraded to My Models while its aliases are kept', async () => {
  const mod = await import(pathToFileURL(path.join(root, 'index.js')).href)
  const legacyAlias = { id: 'a', name: 'old name', tag: '1', provider: 'deepseek-account', model: 'm1' }
  const host = fakeHost(null, {
    ns: 'model-aliases',
    value: { groupName: 'DeepSeek newver', aliases: [legacyAlias] },
  })
  mod.apply(host.ctx, { groupName: { get: () => 'My Models' }, aliases: { get: () => [] } })
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(host.edits.length, 1)
  assert.equal(host.edits[0].groupName, 'My Models')
  assert.deepEqual(host.edits[0].aliases, [legacyAlias])
})
