/**
 * dsh-fake-modulename — Host half.
 *
 * Declares the persistent, volatile Config edited by the Models settings page.
 * Nothing here registers an LLM adapter, changes a model id, routes a request,
 * or touches reasoning effort.
 *
 * Schemastery is vendored under ./vendor so this bundle resolves its schema
 * dependency without network installation. The vendored packages are the
 * MIT-licensed schemastery 3.20.1 and cosmokit 1.10.1 shipped with this DSH
 * version.
 */
import z from './vendor/node_modules/@deepseek-ai/schemastery/lib/index.mjs'

const LEGACY_NAMESPACE = 'model-aliases'
const LEGACY_DEFAULT_GROUP_NAME = 'DeepSeek newver'
const DEFAULT_GROUP_NAME = 'My Models'

/** One display alias bound to a real provider + model pair. */
const Alias = z.object({
  id: z.string().required().description('Stable local identifier used only by this plugin.'),
  name: z.string().required().description('Display name shown in the composer trigger and the custom alias list.'),
  tag: z.string().default('').description('Optional short tag. Empty means no tag is shown.'),
  provider: z.string().required().description('Real provider id, stored exactly as reported by the model catalog.'),
  model: z.string().required().description('Real provider-owned model id, stored exactly as reported by the model catalog.'),
})

/**
 * Persistent UI preferences. Both fields are volatile so `settings` serves
 * them to the browser and applies edits live without reloading this plugin.
 */
export const Config = z.object({
  groupName: z.string().default(DEFAULT_GROUP_NAME).volatile().description('Title of the custom group in the official model list.'),
  aliases: z.array(Alias).default([]).volatile().description('Custom display aliases and the real model each one selects.'),
})

/** Read a plain or `.volatile()` value from a resolved Config. */
function readValue(value) {
  return value !== null && typeof value === 'object' && typeof value.get === 'function' ? value.get() : value
}

/**
 * Turn the previous development namespace's descriptor into the payload of the
 * renamed namespace. Only real user data is migrated: an old default group name
 * with no aliases is intentionally left behind so the new default stays "My Models".
 */
function legacyPayload(descriptor) {
  if (descriptor === null || descriptor === undefined) return null
  const value = descriptor.value !== null && typeof descriptor.value === 'object' ? descriptor.value : null
  if (value === null) return null
  const aliases = (Array.isArray(value.aliases) ? value.aliases : []).filter((item) =>
    item !== null && typeof item === 'object'
    && typeof item.id === 'string' && item.id.length > 0
    && typeof item.name === 'string' && item.name.length > 0
    && typeof item.provider === 'string' && item.provider.length > 0
    && typeof item.model === 'string' && item.model.length > 0
  ).map((item) => ({
    id: item.id,
    name: item.name,
    tag: typeof item.tag === 'string' ? item.tag : '',
    provider: item.provider,
    model: item.model,
  }))
  const legacyGroup = typeof value.groupName === 'string' ? value.groupName.trim() : ''
  const customGroup = legacyGroup.length > 0 && legacyGroup !== LEGACY_DEFAULT_GROUP_NAME
  if (aliases.length === 0 && !customGroup) return null
  return {
    groupName: customGroup ? legacyGroup : DEFAULT_GROUP_NAME,
    aliases,
  }
}

/**
 * Copy the renamed plugin's previous development config once. The old
 * `model-aliases` namespace is read only while its entry is still active; the
 * write goes through the normal config editor, which reconciles this row and
 * re-runs apply() with the migrated values (the second run then skips this).
 */
function migrateLegacyConfig(ctx, config, scope) {
  const currentGroup = readValue(config && config.groupName)
  const currentAliases = readValue(config && config.aliases)
  const alreadyCustomized = (Array.isArray(currentAliases) && currentAliases.length > 0)
    || (typeof currentGroup === 'string' && currentGroup !== '' && currentGroup !== DEFAULT_GROUP_NAME)
  if (alreadyCustomized) return
  let descriptors
  try {
    descriptors = scope.settings.describe({ redactSecrets: true })
  } catch (error) {
    return
  }
  const legacy = Array.isArray(descriptors) ? descriptors.find((item) => item.ns === LEGACY_NAMESPACE) : undefined
  const payload = legacyPayload(legacy)
  if (payload === null) return
  const editor = ctx.get('configEditor')
  const entry = ctx.fiber && ctx.fiber.entry
  if (!editor || !entry) return
  queueMicrotask(() => {
    editor.edit(entry, (current) => ({
      ...current,
      groupName: payload.groupName,
      aliases: payload.aliases,
    })).catch((error) => {
      try {
        const logger = ctx.logger
        if (logger && typeof logger.warn === 'function') {
          logger.warn('dsh-fake-modulename: legacy model-aliases migration failed: ' + String(error && error.message ? error.message : error))
        }
      } catch (ignored) { /* logging must never break activation */ }
    })
  })
}

/**
 * Host plugin body: turn off the generic auto-generated settings page because
 * the management UI lives inside Settings → Models as a footer section.
 * @param ctx Host plugin context.
 * @param config Resolved volatile Config of this row.
 */
export function apply(ctx, config) {
  ctx.inject(['settings'], (scope) => {
    scope.effect(
      () => scope.settings.configure({ auto: false }, ctx.fiber),
      'dsh-fake-modulename: native settings surface',
    )
    migrateLegacyConfig(ctx, config, scope)
  })
}
