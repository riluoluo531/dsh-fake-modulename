/**
 * dsh-fake-modulename — Client half.
 *
 * Design constraints (see README.md):
 *   - Only display labels change. A chosen alias always submits the same
 *     provider/model selection the official model list would submit, using the
 *     official `ctx.modelDirectories` service (the same one the official
 *     selector and dsh-codex-effort-slider use).
 *   - The label extension only overrides the composer trigger, never the model
 *     list rows or the root menu's real-model value.
 *   - The effort slider still owns reasoning levels. We never render an effort
 *     suffix; ModelSelect appends it and the slider decorates it.
 *   - The custom group is an additional root-menu row that opens a detail pane;
 *     we never replace the official ModelSelect and never remove/overwrite the
 *     agent-team row registered on the same list slot.
 */
window.__ModuleLoader__.load({
  id: 'dsh-fake-modulename',
  factory: function (require) {
    'use strict'

    var React = require('react')
    var ReactDOM = require('react-dom')
    var h = React.createElement

    var PACKAGE_ID = 'dsh-fake-modulename'
    var ENTRY_ID = 'dsh-fake-modulename'
    var NS = 'dsh-fake-modulename'
    var PANE_KEY = 'dsh-fake-modulename'
    var DEFAULT_GROUP_NAME = 'My Models'
    var MAX_GROUP_LENGTH = 40
    var MAX_NAME_LENGTH = 60
    var MAX_TAG_LENGTH = 16
    var ACCOUNT_PROVIDER = 'deepseek-account'
    var API_PROVIDER = 'deepseek-official'
    /*
     * dsh-codex-effort-slider finds the effort suffix in the closed composer
     * trigger by scanning every <span> whose textContent equals a real effort
     * name. A custom tag/name may legally be "Max" or "Low", so alias text
     * carries a non-whitespace zero-width guard: it is invisible and never
     * compares equal to an effort name, while the real triggerEffort span is
     * left untouched for the slider to find and decorate.
     */
    var TEXT_GUARD = '\u200B'
    var TAG_TONES = ['outline', 'solid', 'neutral', 'quiet', 'success', 'info', 'warning', 'danger']
    var EMPTY_DIRECTORY_STATE = {
      current: null, routable: null, groups: [], failures: [], status: 'idle', pending: null, error: null,
    }
    /** Test seam only: the active-alias store created by the latest apply(). */
    var testActiveAliasStore = null

    /* ───────────────────────────── copy ───────────────────────────── */

    var zh = {
      'settings.title': '自定义模型',
      'settings.intro': '把现有模型显示成你喜欢的名字。这里只保存显示别名；每次请求仍使用绑定的真实来源与模型，推理等级也由真实模型决定。删除只会移除别名，不会删除真实模型。',
      'settings.groupLabel': '下拉分组标题',
      'settings.groupHint': '模型列表里自定义分组的标题。',
      'settings.groupSave': '保存标题',
      'settings.groupRequired': '请填写分组标题。',
      'settings.loading': '正在读取自定义模型…',
      'settings.unavailable': '无法读取自定义模型设置：Host 没有提供对应的配置项。',
      'settings.readOnly': '当前设置文档为只读，暂时不能修改自定义模型。',
      'settings.empty': '还没有自定义模型。点击下面按钮添加一个；它会出现在模型列表的「{group}」分组里。',
      'settings.add': '新增自定义模型',
      'settings.formAddTitle': '新增自定义模型',
      'settings.formEditTitle': '编辑自定义模型',
      'settings.name': '自定义名称',
      'settings.namePlaceholder': 'test',
      'settings.nameHint': '显示在输入框模型按钮和自定义列表里。',
      'settings.tag': '自定义小标签（可选）',
      'settings.tagPlaceholder': 'number123',
      'settings.tagHint': '留空就不显示蓝底标签。',
      'settings.target': '底层来源与真实模型',
      'settings.targetHint': '只影响显示。点选这个自定义项时，仍会提交这里的真实来源、真实模型和该模型自己的推理等级。',
      'settings.targetPlaceholder': '请选择底层来源与真实模型',
      'settings.targetUnavailable': '{model}（当前不可用）',
      'settings.targetMissing': '这个别名绑定的真实模型当前不在可用目录中；仍可编辑，但选择时会失败，直到模型恢复。',
      'settings.catalogLoading': '正在读取当前可用的真实模型…',
      'settings.catalogEmpty': '当前没有可用的真实模型。请先在模型设置中登录账号或配置提供商。',
      'settings.catalogError': '读取可用模型失败：{message}',
      'settings.retry': '重试',
      'settings.save': '保存',
      'settings.saving': '保存中…',
      'settings.cancel': '取消',
      'settings.edit': '编辑',
      'settings.delete': '删除',
      'settings.deleteConfirm': '确认删除',
      'settings.deleteHint': '仅删除这个显示别名，不会删除真实模型或来源。',
      'settings.nameRequired': '请填写自定义名称。',
      'settings.targetRequired': '请选择底层来源与真实模型。',
      'settings.saveFailed': '保存失败：配置可能已被其他修改更新，请重试。',
      'settings.saveFailedDetail': '保存失败：{message}',
      'settings.saved': '已保存',
      'settings.deleted': '已删除',
      'settings.sourcePrefix': '来源：{source}',
      'settings.missingFlag': '不可用',
      'settings.source.account': 'DeepSeek 账号',
      'settings.source.api': 'DeepSeek API',
      'menu.groupFallback': 'My Models',
      'menu.loading': '正在读取自定义模型…',
      'menu.unavailable': '自定义模型设置不可用。',
      'menu.empty': '还没有自定义模型。可在「设置 → 模型 → 自定义模型」中添加。',
      'menu.active': '当前',
      'menu.paneHint': '选择后会使用它绑定的真实模型。',
      'menu.unavailableOption': '不可用',
      'error.selectAction': '选择模型失败：{message}',
      'error.sessionInUse': '当前会话已被占用，可能是其他正在运行的 DSH 导致的。请退出其他正在运行的 DSH 后重试。',
    }

    var en = {
      'settings.title': 'Custom models',
      'settings.intro': 'Display existing models under a name you choose. Only the display alias is stored here; every request still uses the bound real source and model, and reasoning levels still come from that real model. Deleting removes only the alias, never the real model.',
      'settings.groupLabel': 'Menu group title',
      'settings.groupHint': 'Title of the custom group in the model list.',
      'settings.groupSave': 'Save title',
      'settings.groupRequired': 'Enter a group title.',
      'settings.loading': 'Loading custom models…',
      'settings.unavailable': 'Custom model settings are unavailable: the Host did not provide the matching configuration entry.',
      'settings.readOnly': 'The settings document is read-only; custom models cannot be changed right now.',
      'settings.empty': 'No custom models yet. Add one below; it appears in the “{group}” group in the model list.',
      'settings.add': 'Add custom model',
      'settings.formAddTitle': 'Add custom model',
      'settings.formEditTitle': 'Edit custom model',
      'settings.name': 'Custom name',
      'settings.namePlaceholder': 'test',
      'settings.nameHint': 'Shown in the composer model button and the custom list.',
      'settings.tag': 'Custom tag (optional)',
      'settings.tagPlaceholder': 'number123',
      'settings.tagHint': 'Leave empty to hide the blue tag.',
      'settings.target': 'Real source and model',
      'settings.targetHint': 'Display only. Choosing this custom item still submits the real source, real model, and that model’s own reasoning levels.',
      'settings.targetPlaceholder': 'Choose a real source and model',
      'settings.targetUnavailable': '{model} (currently unavailable)',
      'settings.targetMissing': 'The real model bound to this alias is not in the current catalog. You can still edit it, but selecting it will fail until the model returns.',
      'settings.catalogLoading': 'Loading currently available real models…',
      'settings.catalogEmpty': 'No real models are available right now. Sign in or configure a provider in model settings first.',
      'settings.catalogError': 'Could not load available models: {message}',
      'settings.retry': 'Retry',
      'settings.save': 'Save',
      'settings.saving': 'Saving…',
      'settings.cancel': 'Cancel',
      'settings.edit': 'Edit',
      'settings.delete': 'Delete',
      'settings.deleteConfirm': 'Confirm delete',
      'settings.deleteHint': 'Removes only this display alias. The real model and source are not deleted.',
      'settings.nameRequired': 'Enter a custom name.',
      'settings.targetRequired': 'Choose a real source and model.',
      'settings.saveFailed': 'Save failed: the configuration may have changed elsewhere. Try again.',
      'settings.saveFailedDetail': 'Save failed: {message}',
      'settings.saved': 'Saved',
      'settings.deleted': 'Deleted',
      'settings.sourcePrefix': 'Source: {source}',
      'settings.missingFlag': 'Unavailable',
      'settings.source.account': 'DeepSeek Account',
      'settings.source.api': 'DeepSeek API',
      'menu.groupFallback': 'My Models',
      'menu.loading': 'Loading custom models…',
      'menu.unavailable': 'Custom model settings are unavailable.',
      'menu.empty': 'No custom models yet. Add one in Settings → Models → Custom models.',
      'menu.active': 'Current',
      'menu.paneHint': 'Choosing an alias uses the real model bound to it.',
      'menu.unavailableOption': 'Unavailable',
      'error.selectAction': 'Model selection failed: {message}',
      'error.sessionInUse': 'This session is already in use, possibly by another running DSH instance. Quit other running DSH instances and try again.',
    }

    /* ───────────────────────── pure helpers ───────────────────────── */

    function normalizeAliasConfig(value) {
      var root = value !== null && typeof value === 'object' ? value : {}
      var rawGroup = typeof root.groupName === 'string' ? root.groupName.trim() : ''
      var groupName = rawGroup || DEFAULT_GROUP_NAME
      var aliases = []
      var seen = Object.create(null)
      var rawAliases = Array.isArray(root.aliases) ? root.aliases : []
      for (var i = 0; i < rawAliases.length; i += 1) {
        var raw = rawAliases[i]
        if (raw === null || typeof raw !== 'object') continue
        var id = typeof raw.id === 'string' ? raw.id.trim() : ''
        var name = typeof raw.name === 'string' ? raw.name.trim() : ''
        var provider = typeof raw.provider === 'string' ? raw.provider.trim() : ''
        var model = typeof raw.model === 'string' ? raw.model.trim() : ''
        var tag = typeof raw.tag === 'string' ? raw.tag.trim() : ''
        if (!id || !name || !provider || !model) continue
        if (seen[id] === true) continue
        seen[id] = true
        aliases.push({ id: id, name: name, tag: tag, provider: provider, model: model })
      }
      return { groupName: groupName, aliases: aliases }
    }

    /** The explicitly selected alias for this session when it still binds the
     * current real provider/model. A native-model selection has no active id
     * (even when an alias binds the same route), so only one row is checked. */
    function findActiveAlias(aliases, activeId, providerId, modelId) {
      if (typeof activeId !== 'string') return null
      for (var i = 0; i < aliases.length; i += 1) {
        var alias = aliases[i]
        if (alias.id === activeId && alias.provider === providerId && alias.model === modelId) return alias
      }
      return null
    }

    function orderedGroups(groups) {
      function rank(group) {
        if (group.id === ACCOUNT_PROVIDER) return 0
        if (group.id === API_PROVIDER) return 1
        return 2
      }
      return (Array.isArray(groups) ? groups.slice() : []).sort(function (a, b) {
        return rank(a) - rank(b)
      })
    }

    function providerDisplayName(providerId, groups, t) {
      if (providerId === ACCOUNT_PROVIDER) return t('settings.source.account')
      if (providerId === API_PROVIDER) return t('settings.source.api')
      for (var i = 0; i < groups.length; i += 1) {
        if (groups[i].id === providerId) return groups[i].name
      }
      return providerId
    }

    function findCatalogModel(groups, providerId, modelId) {
      for (var i = 0; i < groups.length; i += 1) {
        if (groups[i].id !== providerId) continue
        var models = groups[i].models || []
        for (var j = 0; j < models.length; j += 1) {
          if (models[j].id === modelId) return models[j]
        }
      }
      return null
    }

    function encodeTarget(providerId, modelId) {
      return JSON.stringify([providerId, modelId])
    }

    function decodeTarget(value) {
      if (typeof value !== 'string' || value.length === 0) return null
      try {
        var parsed = JSON.parse(value)
        if (Array.isArray(parsed) && parsed.length === 2 && typeof parsed[0] === 'string' && typeof parsed[1] === 'string') {
          return { provider: parsed[0], model: parsed[1] }
        }
      } catch (error) {
        /* not a target value */
      }
      return null
    }

    function normalizeTone(tone) {
      if (tone === undefined || tone === null) return 'outline'
      return TAG_TONES.indexOf(tone) >= 0 ? tone : 'outline'
    }

    function makeId() {
      try {
        if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
      } catch (error) {
        /* crypto is optional in some test environments */
      }
      return 'alias-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
    }

    function safeErrorMessage(error) {
      return error instanceof Error ? error.message : String(error)
    }

    /* ─────────────────────── small presentational pieces ─────────────────────── */

    function CheckIcon() {
      return h('svg', {
        viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', 'aria-hidden': 'true', focusable: 'false',
      }, h('path', {
        d: 'M3.2 8.4l3 3 6.6-6.8', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
      }))
    }

    function ChevronRightIcon(props) {
      return h('svg', {
        className: props.className, viewBox: '0 0 16 16', width: 12, height: 12, fill: 'none',
        'aria-hidden': 'true', focusable: 'false',
      }, h('path', {
        d: 'M6 3.5l4.5 4.5L6 12.5', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
      }))
    }

    function PlusIcon() {
      return h('svg', {
        viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', 'aria-hidden': 'true', focusable: 'false',
      }, h('path', { d: 'M8 3.2v9.6M3.2 8h9.6', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }))
    }

    function Field(props) {
      return h('div', { className: 'dsh-ma-field' },
        h('label', { className: 'dsh-ma-fieldLabel', htmlFor: props.htmlFor }, props.label),
        props.children,
        props.hint === undefined ? null : h('p', { className: 'dsh-ma-hint' }, props.hint))
    }

    /* ───────────────────────────── styles ───────────────────────────── */

    var CSS = `
/* Inline model label (conversation.input.model.label) */
.dsh-ma-label { display: inline-flex; align-items: center; gap: 4px; max-width: 100%; min-width: 0; vertical-align: baseline; white-space: nowrap; }
.dsh-ma-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-ma-chip { flex: none; display: inline-flex; align-items: center; border-radius: 999px; padding: 1px 8px; font-size: 11px; line-height: 17px; font-weight: 500; white-space: nowrap; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent); color: var(--dsw-alias-state-business-primary); }
.dsh-ma-tag { flex: none; display: inline-flex; align-items: center; border-radius: 999px; padding: 1px 8px; font-size: 11px; line-height: 17px; font-weight: 500; white-space: nowrap; }
.dsh-ma-tag[data-tone='outline'] { border: 0.5px solid var(--dsw-alias-border-l4); color: var(--dsw-alias-label-tertiary); }
.dsh-ma-tag[data-tone='solid'] { background: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-layer-3); }
.dsh-ma-tag[data-tone='neutral'] { background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-label-secondary); }
.dsh-ma-tag[data-tone='quiet'] { color: var(--dsw-alias-label-tertiary); }
.dsh-ma-tag[data-tone='success'] { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, transparent); color: var(--dsw-alias-state-success-primary); }
.dsh-ma-tag[data-tone='info'] { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent); color: var(--dsw-alias-state-business-primary); }
.dsh-ma-tag[data-tone='warning'] { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent); color: var(--dsw-alias-state-warn-primary); }
.dsh-ma-tag[data-tone='danger'] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color: var(--dsw-alias-state-error-primary); }

/* Additional root-menu row: mirrors the official .cell rhythm. */
.dsh-ma-rootRow { box-sizing: border-box; display: flex; align-items: center; gap: 6px; width: auto; min-width: 100%; height: 34px; padding: 0 8px; border: none; border-radius: var(--dsw-radius-md); outline: none; background: transparent; color: inherit; text-align: left; font: inherit; font-size: 13px; line-height: 20px; cursor: pointer; }
.dsh-ma-rootRow:focus-visible { background: var(--dsw-alias-interactive-bg-hover); }
@media (hover: hover) { .dsh-ma-rootRow:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); } }
.dsh-ma-rootRow:disabled { color: var(--dsw-alias-label-dimmed); cursor: default; }
.dsh-ma-rootLabel { flex: 0 0 auto; white-space: nowrap; }
.dsh-ma-rootValue { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: right; color: var(--dsw-alias-label-tertiary); font-size: 13px; }
.dsh-ma-rootRow .dsh-ma-chevron { flex: 0 0 auto; width: 12px; height: 12px; color: var(--dsw-alias-label-tertiary); }

/* Model-menu detail pane (conversation.input.model.pane, key dsh-fake-modulename). */
.dsh-ma-pane { display: flex; flex-direction: column; gap: 2px; width: 100%; min-width: 0; }
.dsh-ma-paneHeader { display: flex; flex-direction: column; gap: 2px; padding: 6px 8px 4px; }
.dsh-ma-paneTitle { font-size: 12px; line-height: 18px; font-weight: 600; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.dsh-ma-paneHint { font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-tertiary); }
.dsh-ma-paneList { display: flex; flex-direction: column; }
.dsh-ma-option { box-sizing: border-box; display: flex; align-items: center; gap: 6px; width: auto; min-width: 100%; min-height: 34px; padding: 5px 7px; border: none; border-radius: var(--dsw-radius-md); outline: none; background: transparent; color: inherit; text-align: left; font: inherit; cursor: pointer; }
.dsh-ma-option:focus-visible { background: var(--dsw-alias-interactive-bg-hover); }
@media (hover: hover) { .dsh-ma-option:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); } }
.dsh-ma-option:disabled { color: var(--dsw-alias-label-dimmed); cursor: default; }
.dsh-ma-option:disabled .dsh-ma-chip { opacity: 0.6; }
.dsh-ma-optionNote { flex: none; font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-tertiary); white-space: nowrap; }
.dsh-ma-optionCopy { display: inline-flex; align-items: center; gap: 4px; flex: 1 1 auto; min-width: 0; }
.dsh-ma-optionName { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; line-height: 18px; font-weight: 400; }
.dsh-ma-check { display: grid; place-items: center; flex: 0 0 14px; width: 14px; height: 18px; color: var(--dsw-alias-label-primary); }
.dsh-ma-emptyMenu { margin: 0; padding: 8px; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }

/* Custom group inside the official model list (portaled into the role=menu scroller). */
[data-dsh-ma-model-group-host] { display: contents; }
.dsh-ma-modelGroup { position: relative; margin-top: 3px; }
.dsh-ma-groupStart { position: absolute; top: 0; left: 0; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.dsh-ma-groupHeading { position: sticky; top: 0; z-index: 1; padding: 4px 7px 2px; background: transparent; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; font-weight: 500; overflow-wrap: anywhere; }
.dsh-ma-groupHeading[data-stuck] { background: var(--dsw-alias-menu-group-header-fill); }
html:not([data-platform='darwin']) .dsh-ma-groupHeading { border-radius: var(--dsw-radius-md); }
.dsh-ma-groupError { margin: 3px 4px 4px; padding: 6px 8px; border-radius: var(--dsw-radius-md); background: var(--dsw-alias-interactive-bg-hover-danger); color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
/* An active alias owns the single check mark; its native option row keeps its layout but hides its trailing check. */
button[data-dsh-ma-check-hidden] > span:last-child { visibility: hidden; }

/* Settings → Models → Custom models (settings.models.footer). */
.dsh-ma-settings { display: flex; flex-direction: column; gap: 16px; max-width: 720px; min-width: 0; color: var(--dsw-alias-label-primary); }
.dsh-ma-sectionHead { display: flex; flex-direction: column; gap: 4px; }
.dsh-ma-sectionTitle { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.dsh-ma-sectionIntro { margin: 0; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-tertiary); }
.dsh-ma-hint { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); overflow-wrap: anywhere; }
.dsh-ma-error { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-state-error-primary); overflow-wrap: anywhere; }
.dsh-ma-notice { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-state-warn-label, var(--dsw-alias-label-tertiary)); }
.dsh-ma-status { margin: 0; min-height: 18px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-state-success-primary); }
.dsh-ma-input { box-sizing: border-box; width: 100%; height: 32px; padding: 0 10px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-md); font: inherit; font-size: 14px; line-height: 22px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); }
.dsh-ma-input:focus { outline: none; border-color: var(--dsw-alias-state-business-primary); }
.dsh-ma-input::placeholder { color: var(--dsw-alias-label-tertiary); }
.dsh-ma-input:disabled { opacity: 0.6; cursor: default; }
select.dsh-ma-input { cursor: pointer; }
.dsh-ma-groupRow { display: flex; flex-direction: column; gap: 6px; }
.dsh-ma-groupControl { display: flex; align-items: center; gap: 8px; max-width: 440px; }
.dsh-ma-groupInput { flex: 1 1 auto; min-width: 0; }
.dsh-ma-btn { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; gap: 4px; height: 36px; padding: 0 14px; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-md); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 14px; line-height: 22px; white-space: nowrap; cursor: pointer; }
@media (hover: hover) { .dsh-ma-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); } }
.dsh-ma-btn:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); }
.dsh-ma-btn:disabled { opacity: 0.4; cursor: default; }
.dsh-ma-btnSmall { height: 28px; padding: 0 10px; border-radius: var(--dsw-radius-sm); font-size: 12px; line-height: 18px; }
.dsh-ma-btnPrimary { border: none; background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); }
@media (hover: hover) { .dsh-ma-btnPrimary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); } }
.dsh-ma-btnDanger { border: none; background: transparent; color: var(--dsw-alias-state-error-primary); }
@media (hover: hover) { .dsh-ma-btnDanger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-danger); } }
.dsh-ma-aliasArea { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.dsh-ma-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.dsh-ma-item { display: flex; align-items: flex-start; gap: 12px; border: 0.5px solid var(--dsw-alias-settings-card-stroke); background: var(--dsw-alias-settings-card-fill); border-radius: var(--dsw-radius-xl); padding: 12px 14px; }
.dsh-ma-itemMain { display: flex; flex-direction: column; gap: 4px; min-width: 0; flex: 1 1 auto; }
.dsh-ma-itemTitle { display: inline-flex; align-items: center; gap: 5px; min-width: 0; font-size: 14px; line-height: 22px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.dsh-ma-itemName { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-ma-itemSource { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); overflow-wrap: anywhere; }
.dsh-ma-itemMissing { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-state-warn-primary); }
.dsh-ma-itemActions { display: inline-flex; align-items: center; gap: 4px; margin-left: auto; flex: 0 0 auto; }
.dsh-ma-editor { display: flex; flex-direction: column; gap: 14px; border-radius: var(--dsw-radius-xl); background: var(--dsw-alias-bg-module-platform); padding: 14px 16px; }
.dsh-ma-editorTitle { margin: 0; font-size: 14px; line-height: 22px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.dsh-ma-field { display: flex; flex-direction: column; gap: 6px; }
.dsh-ma-fieldLabel { display: inline-flex; align-items: center; gap: 10px; font-size: 12px; line-height: 18px; font-weight: 500; color: var(--dsw-alias-label-secondary); }
.dsh-ma-editorActions { display: flex; align-items: center; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
.dsh-ma-emptyCard { border: 1px dashed var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-xl); padding: 14px 16px; color: var(--dsw-alias-label-tertiary); font-size: 13px; line-height: 20px; overflow-wrap: anywhere; }
.dsh-ma-add { box-sizing: border-box; flex: 1 1 0; width: 100%; min-width: 180px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 54px; padding: 0 18px; border: 1px dashed var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-xl); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 14px; line-height: 22px; white-space: nowrap; cursor: pointer; }
@media (hover: hover) { .dsh-ma-add:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); } }
.dsh-ma-add:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); }
.dsh-ma-add:disabled { opacity: 0.4; cursor: default; }
@media (max-width: 560px) {
  .dsh-ma-item { flex-wrap: wrap; }
  .dsh-ma-itemActions { margin-left: 0; }
  .dsh-ma-groupControl { max-width: none; }
}
`

    /* ───────────────────────────── stores ───────────────────────────── */

    function createActiveAliasStore() {
      var version = 0
      var bySession = new Map()
      var listeners = new Set()
      function emit() {
        version += 1
        Array.from(listeners).forEach(function (listener) {
          try { listener() } catch (error) { /* a listener must not break the store */ }
        })
      }
      return {
        subscribe: function (listener) {
          listeners.add(listener)
          return function () { listeners.delete(listener) }
        },
        getVersion: function () { return version },
        get: function (sessionId) { return bySession.get(sessionId) },
        set: function (sessionId, aliasId) {
          if (bySession.get(sessionId) === aliasId) return
          bySession.set(sessionId, aliasId)
          emit()
        },
        clear: function (sessionId) {
          if (bySession.delete(sessionId)) emit()
        },
      }
    }

    function createCatalogStore(ctx) {
      var snapshot = { status: 'idle', catalog: null, error: null }
      var listeners = new Set()
      var ticket = 0
      function publish(next) {
        snapshot = next
        Array.from(listeners).forEach(function (listener) {
          try { listener() } catch (error) { /* a listener must not break the store */ }
        })
      }
      function load() {
        if (snapshot.status === 'loading') return Promise.resolve()
        return runLoad()
      }
      function refresh() {
        return runLoad()
      }
      function runLoad() {
        var mine = ++ticket
        publish({ status: 'loading', catalog: snapshot.catalog, error: null })
        return ctx.remote.models.catalog().then(function (response) {
          if (mine !== ticket) return
          if (!response || response.ok !== true) {
            var detail = response && response.error ? String(response.error.message || response.error.code) : 'unknown error'
            throw new Error(detail)
          }
          publish({ status: 'ready', catalog: response.value, error: null })
        }).catch(function (error) {
          if (mine !== ticket) return
          publish({ status: 'error', catalog: snapshot.catalog, error: safeErrorMessage(error) })
        })
      }
      return {
        getSnapshot: function () { return snapshot },
        subscribe: function (listener) {
          listeners.add(listener)
          return function () { listeners.delete(listener) }
        },
        load: load,
        refresh: refresh,
        invalidate: function () { ticket += 1 },
      }
    }

    /* ───────────────────────────── plugin ───────────────────────────── */

    var inject = [
      'slots',
      'locale',
      'sessions',
      'modelDirectories',
      'remote',
      'remote.session',
      'remote.models',
      'configForms',
    ]

    function apply(ctx) {
      ctx.effect(function () {
        return ctx.locale.register(NS, { zh: zh, en: en })
      }, 'dsh-fake-modulename: locale dictionaries')

      ctx.effect(function () {
        var style = document.createElement('style')
        style.setAttribute('data-plugin-css', PACKAGE_ID)
        style.textContent = CSS
        document.head.appendChild(style)
        return function () { style.remove() }
      }, 'dsh-fake-modulename: styles')

      var form = ctx.configForms.get(ENTRY_ID)
      var catalogStore = createCatalogStore(ctx)
      var activeAliases = createActiveAliasStore()
      testActiveAliasStore = activeAliases

      function subscribeForm(listener) { return form.subscribe(listener) }
      function getFormSnapshot() { return form.getSnapshot() }
      function subscribeCatalog(listener) { return catalogStore.subscribe(listener) }
      function getCatalogSnapshot() { return catalogStore.getSnapshot() }
      function getActiveVersion() { return activeAliases.getVersion() }

      function tryDirectory(sessionId) {
        if (sessionId === undefined || sessionId === null) return null
        try { return ctx.modelDirectories.directoryFor(sessionId) } catch (error) { return null }
      }

      function resolveBadgeText(badge) {
        try { return ctx.locale.resolveText(badge.text) } catch (error) {
          return typeof badge.text === 'string' ? badge.text : ''
        }
      }

      function useAliasFormState() {
        var snapshot = React.useSyncExternalStore(subscribeForm, getFormSnapshot)
        var config = normalizeAliasConfig(snapshot.value)
        return { snapshot: snapshot, config: config }
      }

      function useCatalogState() {
        return React.useSyncExternalStore(subscribeCatalog, getCatalogSnapshot)
      }

      function useActiveAliasVersion() {
        return React.useSyncExternalStore(activeAliases.subscribe, getActiveVersion)
      }

      /* ── inline model label: only the composer trigger shows an alias ── */

      function ModelLabel(props) {
        var placement = props.placement
        var provider = props.provider
        var model = props.model
        var sessionId = props.sessionId
        var formState = useAliasFormState()
        useActiveAliasVersion()
        var alias = null
        if (placement === 'trigger') {
          alias = findActiveAlias(formState.config.aliases, activeAliases.get(sessionId), provider.id, model.id)
        }
        if (alias !== null) {
          return h('span', { className: 'dsh-ma-label', title: alias.name },
            alias.tag ? h('span', { className: 'dsh-ma-chip' }, alias.tag + TEXT_GUARD) : null,
            alias.tag ? ' ' : null,
            h('span', { className: 'dsh-ma-name' }, alias.name + TEXT_GUARD))
        }
        if (model.badge === undefined || model.badge === null) return model.name
        var badge = h('span', {
          className: 'dsh-ma-tag', 'data-tone': normalizeTone(model.badge.tone),
        }, resolveBadgeText(model.badge))
        var name = h('span', { className: 'dsh-ma-name' }, model.name)
        if (placement === 'trigger') {
          return h('span', { className: 'dsh-ma-label' }, badge, ' ', name)
        }
        return h('span', { className: 'dsh-ma-label' }, name, ' ', badge)
      }

      /* ── extra root-menu row that opens the custom-model pane ── */

      function AliasMenuRow(props) {
        var t = props.t
        var formState = useAliasFormState()
        useActiveAliasVersion()
        var directory = tryDirectory(props.sessionId)
        var subscribeDirectory = React.useCallback(function (listener) {
          return directory === null ? function () {} : directory.store.subscribe(listener)
        }, [directory])
        var getDirectorySnapshot = React.useCallback(function () {
          return directory === null ? EMPTY_DIRECTORY_STATE : directory.store.getSnapshot()
        }, [directory])
        var directoryState = React.useSyncExternalStore(subscribeDirectory, getDirectorySnapshot)
        // Only a routable saved selection is the current choice. While the
        // catalog is still unknown, or after the bound model disappears, the
        // official trigger falls back to its placeholder; do not claim an
        // alias is current in those states.
        var selection = directoryState.routable === true ? directoryState.current : null
        var activeAlias = selection !== null && selection !== undefined
          ? findActiveAlias(formState.config.aliases, activeAliases.get(props.sessionId), selection.provider, selection.model)
          : null
        var groupName = formState.config.groupName || t('menu.groupFallback')
        return h('button', {
          type: 'button',
          role: 'menuitem',
          className: 'dsh-ma-rootRow',
          'data-model-menu-pane': PANE_KEY,
          disabled: props.locked === true,
          onClick: function () { props.openPane({ key: PANE_KEY, title: groupName }) },
        },
          h('span', { className: 'dsh-ma-rootLabel' }, groupName),
          activeAlias === null ? null : h('span', { className: 'dsh-ma-rootValue' }, activeAlias.name),
          h(ChevronRightIcon, { className: 'dsh-ma-chevron' })
        )
      }

      /* ── pane listing every custom alias; choosing one uses the real route ── */

      function AliasMenuPane(props) {
        var t = props.t
        var sessionId = props.sessionId
        var formState = useAliasFormState()
        useActiveAliasVersion()
        var directory = tryDirectory(sessionId)
        var subscribeDirectory = React.useCallback(function (listener) {
          return directory === null ? function () {} : directory.store.subscribe(listener)
        }, [directory])
        var getDirectorySnapshot = React.useCallback(function () {
          return directory === null ? EMPTY_DIRECTORY_STATE : directory.store.getSnapshot()
        }, [directory])
        var directoryState = React.useSyncExternalStore(subscribeDirectory, getDirectorySnapshot)
        var pendingState = React.useState(null)
        var pendingId = pendingState[0]
        var setPendingId = pendingState[1]
        var busy = props.locked === true || pendingId !== null
        var routesKnown = directoryState.routable !== null

        function routeAvailable(alias) {
          if (!routesKnown) return true
          return findCatalogModel(directoryState.groups, alias.provider, alias.model) !== null
        }

        async function choose(alias) {
          if (busy) return
          if (!routeAvailable(alias)) {
            props.reportFailure(t('error.selectAction', { message: t('menu.unavailableOption') }))
            return
          }
          if (directory === null) {
            props.reportFailure(t('menu.unavailable'))
            return
          }
          var current = directoryState.current
          if (current !== null && current !== undefined
            && current.provider === alias.provider && current.model === alias.model) {
            activeAliases.set(sessionId, alias.id)
            props.dismiss()
            return
          }
          setPendingId(alias.id)
          var settled = false
          try {
            var result = await directory.select({ provider: alias.provider, model: alias.model })
            if (result && result.ok === true) {
              settled = true
              activeAliases.set(sessionId, alias.id)
              props.dismiss()
              return
            }
            var error = result && result.error ? result.error : { code: 'unknown', message: t('menu.unavailable') }
            props.reportFailure(error.code === 'session/writer-held'
              ? t('error.sessionInUse')
              : t('error.selectAction', { message: String(error.code) + ': ' + String(error.message) }))
          } catch (error) {
            props.reportFailure(t('error.selectAction', { message: safeErrorMessage(error) }))
          } finally {
            if (!settled) setPendingId(null)
          }
        }

        if (formState.snapshot.status === 'loading') {
          return h('div', { className: 'dsh-ma-pane' }, h('p', { className: 'dsh-ma-emptyMenu' }, t('menu.loading')))
        }
        if (formState.snapshot.status === 'unavailable') {
          return h('div', { className: 'dsh-ma-pane' }, h('p', { className: 'dsh-ma-emptyMenu' }, t('menu.unavailable')))
        }

        var aliases = formState.config.aliases
        var groupName = formState.config.groupName || t('menu.groupFallback')
        var currentSelection = directoryState.routable === true ? directoryState.current : null
        var activeId = null
        if (currentSelection !== null && currentSelection !== undefined) {
          var active = findActiveAlias(aliases, activeAliases.get(sessionId), currentSelection.provider, currentSelection.model)
          if (active !== null) activeId = active.id
        }
        var firstAvailableId = null
        for (var aliasIndex = 0; aliasIndex < aliases.length; aliasIndex += 1) {
          if (routeAvailable(aliases[aliasIndex])) {
            firstAvailableId = aliases[aliasIndex].id
            break
          }
        }
        var initialFocusId = activeId !== null ? activeId : firstAvailableId

        return h('div', { className: 'dsh-ma-pane' },
          h('div', { className: 'dsh-ma-paneHeader' },
            h('span', { className: 'dsh-ma-paneTitle' }, groupName),
            h('span', { className: 'dsh-ma-paneHint' }, t('menu.paneHint'))),
          aliases.length === 0
            ? h('p', { className: 'dsh-ma-emptyMenu' }, t('menu.empty'))
            : h('div', { className: 'dsh-ma-paneList' },
              aliases.map(function (alias) {
                var isActive = activeId === alias.id
                var available = routeAvailable(alias)
                var disabled = busy || !available
                var optionTitle = alias.name + ' → ' + alias.provider + ' / ' + alias.model
                if (!available) optionTitle += ' · ' + t('menu.unavailableOption')
                return h('button', {
                  key: alias.id,
                  type: 'button',
                  role: 'menuitemradio',
                  'aria-checked': isActive && available,
                  className: 'dsh-ma-option' + (available ? '' : ' dsh-ma-optionUnavailable'),
                  disabled: disabled,
                  autoFocus: alias.id === initialFocusId,
                  title: optionTitle,
                  onClick: function () { void choose(alias) },
                },
                  h('span', { className: 'dsh-ma-optionCopy' },
                    alias.tag ? h('span', { className: 'dsh-ma-chip' }, alias.tag) : null,
                    alias.tag ? ' ' : null,
                    h('span', { className: 'dsh-ma-optionName' }, alias.name)),
                  available ? null : h('span', { className: 'dsh-ma-optionNote' }, t('menu.unavailableOption')),
                  h('span', { className: 'dsh-ma-check', 'aria-hidden': 'true' },
                    pendingId === alias.id ? '…' : isActive ? h(CheckIcon) : null))
              })))
      }

      /* ── custom group mounted inside the official model submenu ── */

      function AliasModelGroup(props) {
        var t = props.t
        var sessionId = props.sessionId
        var closeMenu = props.closeMenu
        var formState = useAliasFormState()
        useActiveAliasVersion()
        var directory = tryDirectory(sessionId)
        var subscribeDirectory = React.useCallback(function (listener) {
          return directory === null ? function () {} : directory.store.subscribe(listener)
        }, [directory])
        var getDirectorySnapshot = React.useCallback(function () {
          return directory === null ? EMPTY_DIRECTORY_STATE : directory.store.getSnapshot()
        }, [directory])
        var directoryState = React.useSyncExternalStore(subscribeDirectory, getDirectorySnapshot)
        var pendingState = React.useState(null)
        var pendingId = pendingState[0]
        var setPendingId = pendingState[1]
        var errorState = React.useState('')
        var error = errorState[0]
        var setError = errorState[1]
        var headingId = React.useId()
        var headingRef = React.useRef(null)
        var sectionRef = React.useRef(null)
        var aliases = formState.config.aliases
        var groupName = formState.config.groupName || t('menu.groupFallback')
        var routesKnown = directoryState.routable !== null
        var busy = pendingId !== null || directoryState.pending !== null || directoryState.status === 'selecting'
        var currentSelection = directoryState.routable === true ? directoryState.current : null
        var activeAlias = currentSelection === null || currentSelection === undefined
          ? null
          : findActiveAlias(aliases, activeAliases.get(sessionId), currentSelection.provider, currentSelection.model)
        var activeId = activeAlias === null ? null : activeAlias.id
        var syncOfficialRowsRef = React.useRef(null)

        function routeAvailable(alias) {
          if (!routesKnown) return true
          return findCatalogModel(directoryState.groups, alias.provider, alias.model) !== null
        }

        async function choose(alias) {
          if (busy) return
          if (!routeAvailable(alias)) {
            setError(t('error.selectAction', { message: t('menu.unavailableOption') }))
            return
          }
          if (directory === null) {
            setError(t('menu.unavailable'))
            return
          }
          var current = directoryState.current
          if (directoryState.routable === true && current !== null && current !== undefined
            && current.provider === alias.provider && current.model === alias.model) {
            activeAliases.set(sessionId, alias.id)
            setError('')
            closeMenu()
            return
          }
          setError('')
          setPendingId(alias.id)
          var settled = false
          try {
            var result = await directory.select({ provider: alias.provider, model: alias.model })
            if (result && result.ok === true) {
              settled = true
              activeAliases.set(sessionId, alias.id)
              closeMenu()
              return
            }
            var failure = result && result.error ? result.error : { code: 'unknown', message: t('menu.unavailable') }
            setError(failure.code === 'session/writer-held'
              ? t('error.sessionInUse')
              : t('error.selectAction', { message: String(failure.code) + ': ' + String(failure.message) }))
          } catch (failureError) {
            setError(t('error.selectAction', { message: safeErrorMessage(failureError) }))
          } finally {
            if (!settled) setPendingId(null)
          }
        }

        function syncOfficialRows() {
          var section = sectionRef.current
          if (section === null) return
          var container = section.closest('[role="menu"]')
          if (container === null) return
          var buttons = container.querySelectorAll('button[role="menuitemradio"]')
          for (var i = 0; i < buttons.length; i += 1) {
            var button = buttons[i]
            if (button.closest('.dsh-ma-modelGroup') !== null) continue
            var label = button.querySelector('[data-provider-id][data-model-id]')
            if (label === null) continue
            var providerId = label.getAttribute('data-provider-id')
            var modelId = label.getAttribute('data-model-id')
            var isOfficialCurrent = currentSelection !== null && currentSelection !== undefined
              && currentSelection.provider === providerId && currentSelection.model === modelId
            var hideCheck = activeAlias !== null
              && activeAlias.provider === providerId && activeAlias.model === modelId
            if (hideCheck) button.setAttribute('data-dsh-ma-check-hidden', '')
            else button.removeAttribute('data-dsh-ma-check-hidden')
            button.setAttribute('aria-checked', isOfficialCurrent && !hideCheck ? 'true' : 'false')
          }
        }
        syncOfficialRowsRef.current = syncOfficialRows

        React.useLayoutEffect(function () {
          if (syncOfficialRowsRef.current !== null) syncOfficialRowsRef.current()
        })

        React.useEffect(function () {
          var id = activeAliases.get(sessionId)
          if (typeof id !== 'string') return
          for (var i = 0; i < aliases.length; i += 1) {
            if (aliases[i].id === id) return
          }
          activeAliases.clear(sessionId)
        }, [aliases, sessionId])

        React.useEffect(function () {
          var section = sectionRef.current
          var heading = headingRef.current
          if (section === null || heading === null) return undefined
          var container = section.closest('[role="menu"]')
          if (container === null) return undefined
          function update() {
            var containerRect = container.getBoundingClientRect()
            var headingRect = heading.getBoundingClientRect()
            var start = section.querySelector('[data-menu-group-start]')
            if (start === null) return
            var startRect = start.getBoundingClientRect()
            var stuck = startRect.top < containerRect.top - 0.5
              && headingRect.top <= containerRect.top + 0.5
              && headingRect.bottom > containerRect.top
            heading.toggleAttribute('data-stuck', stuck)
          }
          function onNativeRowClick(event) {
            var target = event.target
            if (target === null || target === undefined || typeof target.closest !== 'function') return
            var button = target.closest('button[role="menuitemradio"]')
            if (button === null || button === undefined) return
            if (!container.contains(button)) return
            if (button.closest('.dsh-ma-modelGroup') !== null) return
            // A native model row was chosen: the alias highlight is cleared even
            // when the underlying provider/model route stays the same.
            if (activeAliases.get(sessionId) !== undefined) activeAliases.clear(sessionId)
          }
          function syncAfterMutation() {
            var sync = syncOfficialRowsRef.current
            if (sync !== null) sync()
          }
          update()
          container.addEventListener('scroll', update, { passive: true })
          container.addEventListener('click', onNativeRowClick, true)
          window.addEventListener('resize', update)
          var domObserver = new MutationObserver(syncAfterMutation)
          domObserver.observe(container, { childList: true, subtree: true })
          var resizeObserver = null
          if (typeof ResizeObserver !== 'undefined') {
            resizeObserver = new ResizeObserver(update)
            resizeObserver.observe(container)
          }
          return function () {
            container.removeEventListener('scroll', update)
            container.removeEventListener('click', onNativeRowClick, true)
            window.removeEventListener('resize', update)
            domObserver.disconnect()
            if (resizeObserver !== null) resizeObserver.disconnect()
            heading.removeAttribute('data-stuck')
          }
        }, [groupName, aliases.length])

        function moveMenuFocus(offset) {
          var section = sectionRef.current
          if (section === null) return
          var container = section.closest('[role="menu"]')
          if (container === null) return
          var items = Array.prototype.slice.call(container.querySelectorAll(
            'button[role="menuitem"]:not([disabled]), button[role="menuitemradio"]:not([disabled]), button[role="switch"]:not([disabled])',
          ))
          if (items.length === 0) return
          var active = items.indexOf(document.activeElement)
          var next = active === -1
            ? (offset > 0 ? 0 : items.length - 1)
            : (active + offset + items.length) % items.length
          items[next].focus()
        }

        function onAliasKeyDown(event) {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            closeMenu()
            return
          }
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            event.stopPropagation()
            moveMenuFocus(event.key === 'ArrowDown' ? 1 : -1)
          }
        }

        if (formState.snapshot.status !== 'ready' || aliases.length === 0) return null

        return h('section', {
          ref: sectionRef,
          role: 'group',
          'aria-labelledby': headingId,
          'data-menu-group': '',
          className: 'dsh-ma-modelGroup',
        },
          h('span', {
            'aria-hidden': 'true',
            'data-menu-group-start': '',
            className: 'dsh-ma-groupStart',
          }),
          h('div', {
            id: headingId,
            ref: headingRef,
            'data-menu-group-heading': '',
            className: 'dsh-ma-groupHeading',
          }, groupName),
          aliases.map(function (alias) {
            var isActive = activeId === alias.id
            var available = routeAvailable(alias)
            var disabled = busy || !available
            var optionTitle = alias.name + ' → ' + alias.provider + ' / ' + alias.model
            if (!available) optionTitle += ' · ' + t('menu.unavailableOption')
            return h('button', {
              key: alias.id,
              type: 'button',
              role: 'menuitemradio',
              'aria-checked': isActive && available,
              className: 'dsh-ma-option' + (available ? '' : ' dsh-ma-optionUnavailable'),
              disabled: disabled,
              title: optionTitle,
              onClick: function () { void choose(alias) },
              onKeyDown: onAliasKeyDown,
            },
              h('span', { className: 'dsh-ma-optionCopy' },
                alias.tag ? h('span', { className: 'dsh-ma-chip' }, alias.tag) : null,
                alias.tag ? ' ' : null,
                h('span', { className: 'dsh-ma-optionName' }, alias.name)),
              available ? null : h('span', { className: 'dsh-ma-optionNote' }, t('menu.unavailableOption')),
              h('span', { className: 'dsh-ma-check', 'aria-hidden': 'true' },
                pendingId === alias.id ? '…' : isActive && available ? h(CheckIcon) : null))
          }),
          error === '' ? null : h('p', { className: 'dsh-ma-groupError', role: 'alert' }, error))
      }

      function ModelListPortalSentinel(props) {
        var t = props.t
        var sessionId = props.sessionId
        var anchorRef = React.useRef(null)
        var hostState = React.useState(null)
        var host = hostState[0]
        var setHost = hostState[1]

        var closeMenu = React.useCallback(function () {
          var anchor = anchorRef.current
          if (anchor === null) return
          var card = anchor.closest('[data-composer-card]')
          if (card === null) return
          var seats = card.querySelectorAll('button[aria-haspopup="menu"][aria-expanded="true"]')
          for (var i = 0; i < seats.length; i += 1) {
            var seat = seats[i]
            var id = seat.getAttribute('aria-controls')
            if (!id) continue
            var menu = document.getElementById(id)
            if (menu !== null && menu.hasAttribute('data-model-menu')) {
              seat.click()
              return
            }
          }
        }, [])

        React.useEffect(function () {
          var alive = true
          var scheduled = false
          var currentHost = null

          function findList() {
            var anchor = anchorRef.current
            if (anchor === null) return null
            var card = anchor.closest('[data-composer-card]')
            if (card === null) return null
            var seats = card.querySelectorAll('button[aria-haspopup="menu"][aria-expanded="true"]')
            for (var i = 0; i < seats.length; i += 1) {
              var seat = seats[i]
              var id = seat.getAttribute('aria-controls')
              if (!id) continue
              var menu = document.getElementById(id)
              if (menu === null || !menu.hasAttribute('data-model-menu')) continue
              var list = menu.querySelector('[role="menu"]')
              if (list !== null) return list
            }
            return null
          }

          function ensure() {
            if (!alive) return
            var list = findList()
            if (list === null) {
              if (currentHost !== null) {
                if (currentHost.parentNode !== null) currentHost.parentNode.removeChild(currentHost)
                currentHost = null
              }
              setHost(function (previous) { return previous === null ? previous : null })
              return
            }
            if (currentHost === null || currentHost.parentNode !== list) {
              if (currentHost !== null && currentHost.parentNode !== null) currentHost.parentNode.removeChild(currentHost)
              currentHost = document.createElement('div')
              currentHost.setAttribute('data-dsh-ma-model-group-host', '')
              list.appendChild(currentHost)
              setHost(currentHost)
            } else if (list.lastElementChild !== currentHost) {
              list.appendChild(currentHost)
            }
          }

          function schedule() {
            if (scheduled || !alive) return
            scheduled = true
            Promise.resolve().then(function () {
              scheduled = false
              ensure()
            })
          }

          ensure()
          var observer = new MutationObserver(schedule)
          observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['aria-expanded', 'aria-controls'],
          })
          return function () {
            alive = false
            observer.disconnect()
            if (currentHost !== null && currentHost.parentNode !== null) currentHost.parentNode.removeChild(currentHost)
            currentHost = null
          }
        }, [sessionId])

        return h(React.Fragment, null,
          h('span', {
            ref: anchorRef,
            hidden: true,
            'aria-hidden': 'true',
            'data-dsh-ma-model-list-anchor': '',
          }),
          host === null ? null : ReactDOM.createPortal(
            h(AliasModelGroup, { t: t, sessionId: sessionId, closeMenu: closeMenu }),
            host))
      }

      /* ── Settings → Models → Custom models management area ── */

      function ModelsAliasesSection(props) {
        var t = props.t
        var formSnapshot = React.useSyncExternalStore(subscribeForm, getFormSnapshot)
        var catalogSnapshot = useCatalogState()
        var config = normalizeAliasConfig(formSnapshot.value)
        var groups = orderedGroups(catalogSnapshot.catalog ? catalogSnapshot.catalog.groups : [])
        var hasCatalog = catalogSnapshot.catalog !== null
        var baseId = React.useId()
        var editorState = React.useState(null)
        var editor = editorState[0]
        var setEditor = editorState[1]
        var editorErrorState = React.useState('')
        var editorError = editorErrorState[0]
        var setEditorError = editorErrorState[1]
        var listErrorState = React.useState('')
        var listError = listErrorState[0]
        var setListError = listErrorState[1]
        var busyState = React.useState(false)
        var busy = busyState[0]
        var setBusy = busyState[1]
        var confirmState = React.useState(null)
        var confirmId = confirmState[0]
        var setConfirmId = confirmState[1]
        var groupDraftState = React.useState('')
        var groupDraft = groupDraftState[0]
        var setGroupDraft = groupDraftState[1]
        var groupTouchedState = React.useState(false)
        var groupTouched = groupTouchedState[0]
        var setGroupTouched = groupTouchedState[1]
        var noticeState = React.useState('')
        var notice = noticeState[0]
        var setNotice = noticeState[1]
        var timerRef = React.useRef(null)
        var addButtonRef = React.useRef(null)
        var confirmButtonRef = React.useRef(null)
        var deleteButtonRefs = React.useRef(new Map())
        var previousConfirmRef = React.useRef(null)
        var focusAddAfterDeleteRef = React.useRef(false)

        React.useEffect(function () {
          catalogStore.load()
          var refresh = function () { void catalogStore.refresh() }
          var offs = []
          try { offs.push(ctx.remote.$on('llm/adapters-updated', refresh)) } catch (error) { /* optional event */ }
          try { offs.push(ctx.remote.$on('llm/models-updated', refresh)) } catch (error) { /* optional event */ }
          try { offs.push(ctx.remote.$on('settings/document-updated', refresh)) } catch (error) { /* optional event */ }
          try { offs.push(ctx.remote.$on('credentials/record-updated', refresh)) } catch (error) { /* optional event */ }
          try { offs.push(ctx.remote.$on('credentials/reference-updated', refresh)) } catch (error) { /* optional event */ }
          try { offs.push(ctx.on('connection/reset', refresh)) } catch (error) { /* optional event */ }
          return function () {
            offs.forEach(function (off) {
              try { if (typeof off === 'function') off() } catch (error) { /* already gone */ }
            })
          }
        }, [])

        React.useEffect(function () {
          if (!groupTouched) setGroupDraft(config.groupName)
        }, [config.groupName, groupTouched])

        React.useEffect(function () {
          return function () {
            if (timerRef.current !== null) clearTimeout(timerRef.current)
          }
        }, [])

        React.useEffect(function () {
          var previous = previousConfirmRef.current
          previousConfirmRef.current = confirmId
          if (confirmId !== null) {
            if (confirmButtonRef.current !== null) confirmButtonRef.current.focus()
            return
          }
          if (previous !== null) {
            // Only restore when the control that had focus was unmounted;
            // opening an editor (its input autoFocuses) keeps its own focus.
            var activeElement = document.activeElement
            if (activeElement === null || activeElement === document.body || activeElement.isConnected === false) {
              var restore = deleteButtonRefs.current.get(previous)
              if (restore !== undefined) restore.focus()
              else if (focusAddAfterDeleteRef.current && addButtonRef.current !== null) addButtonRef.current.focus()
            }
            focusAddAfterDeleteRef.current = false
          }
        }, [confirmId])

        var writable = formSnapshot.status === 'ready' && formSnapshot.writable === true
        var groupDirty = groupDraft.trim() !== config.groupName
        var actionsLocked = busy || !writable || editor !== null

        function announce(message) {
          setNotice(message)
          if (timerRef.current !== null) clearTimeout(timerRef.current)
          timerRef.current = setTimeout(function () {
            timerRef.current = null
            setNotice('')
          }, 3000)
        }

        function openAdd() {
          if (busy || !writable) return
          setListError('')
          setEditorError('')
          setConfirmId(null)
          setEditor({ id: null, name: '', tag: '', provider: '', model: '' })
        }

        function openEdit(alias) {
          if (busy || !writable) return
          setListError('')
          setEditorError('')
          setConfirmId(null)
          setEditor({ id: alias.id, name: alias.name, tag: alias.tag, provider: alias.provider, model: alias.model })
        }

        function closeEditor() {
          if (busy) return
          setEditor(null)
          setEditorError('')
        }

        function patchEditor(patch) {
          setEditor(function (previous) {
            return previous === null ? previous : Object.assign({}, previous, patch)
          })
          setEditorError('')
        }

        async function submitEditor(event) {
          event.preventDefault()
          if (busy || editor === null) return
          if (!writable) {
            setEditorError(t('settings.saveFailed'))
            return
          }
          var name = typeof editor.name === 'string' ? editor.name.trim() : ''
          var tag = typeof editor.tag === 'string' ? editor.tag.trim() : ''
          if (!name) {
            setEditorError(t('settings.nameRequired'))
            return
          }
          if (!editor.provider || !editor.model) {
            setEditorError(t('settings.targetRequired'))
            return
          }
          var current = normalizeAliasConfig(form.getSnapshot().value).aliases
          if (editor.id && !current.some(function (alias) { return alias.id === editor.id })) {
            setEditorError(t('settings.saveFailed'))
            return
          }
          var item = {
            id: editor.id || makeId(), name: name, tag: tag, provider: editor.provider, model: editor.model,
          }
          var nextAliases = editor.id
            ? current.map(function (alias) { return alias.id === editor.id ? item : alias })
            : current.concat([item])
          setBusy(true)
          setEditorError('')
          try {
            var ok = await form.set('aliases', nextAliases)
            if (!ok) {
              setEditorError(t('settings.saveFailed'))
              return
            }
            setEditor(null)
            announce(t('settings.saved'))
          } catch (error) {
            setEditorError(t('settings.saveFailedDetail', { message: safeErrorMessage(error) }))
          } finally {
            setBusy(false)
          }
        }

        async function deleteAlias(alias) {
          if (busy || !writable) return
          var current = normalizeAliasConfig(form.getSnapshot().value).aliases
          var nextAliases = current.filter(function (item) { return item.id !== alias.id })
          setBusy(true)
          setListError('')
          try {
            var ok = await form.set('aliases', nextAliases)
            if (!ok) {
              setListError(t('settings.saveFailed'))
              return
            }
            focusAddAfterDeleteRef.current = true
            setConfirmId(null)
            if (editor !== null && editor.id === alias.id) setEditor(null)
            announce(t('settings.deleted'))
          } catch (error) {
            setListError(t('settings.saveFailedDetail', { message: safeErrorMessage(error) }))
          } finally {
            setBusy(false)
          }
        }

        async function saveGroupName() {
          if (busy || !writable) return
          var next = groupDraft.trim()
          if (!next) {
            setListError(t('settings.groupRequired'))
            return
          }
          if (next === config.groupName) return
          setBusy(true)
          setListError('')
          try {
            var ok = await form.set('groupName', next)
            if (!ok) {
              setListError(t('settings.saveFailed'))
              return
            }
            setGroupTouched(false)
            announce(t('settings.saved'))
          } catch (error) {
            setListError(t('settings.saveFailedDetail', { message: safeErrorMessage(error) }))
          } finally {
            setBusy(false)
          }
        }

        function onGroupKeyDown(event) {
          if (event.key === 'Enter') {
            event.preventDefault()
            if (groupDirty && !busy && writable) void saveGroupName()
          } else if (event.key === 'Escape') {
            setGroupDraft(config.groupName)
            setGroupTouched(false)
            setListError('')
          }
        }

        var head = h('div', { className: 'dsh-ma-sectionHead' },
          h('h2', { className: 'dsh-ma-sectionTitle' }, t('settings.title')),
          h('p', { className: 'dsh-ma-sectionIntro' }, t('settings.intro')))

        if (formSnapshot.status === 'loading') {
          return h('section', { className: 'dsh-ma-settings', 'aria-label': t('settings.title') },
            head,
            h('p', { className: 'dsh-ma-hint' }, t('settings.loading')))
        }
        if (formSnapshot.status === 'unavailable') {
          return h('section', { className: 'dsh-ma-settings', 'aria-label': t('settings.title') },
            head,
            h('p', { className: 'dsh-ma-notice' }, t('settings.unavailable')))
        }

        function renderCatalogHint() {
          if ((catalogSnapshot.status === 'loading' || catalogSnapshot.status === 'idle') && catalogSnapshot.catalog === null) {
            return h('p', { className: 'dsh-ma-hint' }, t('settings.catalogLoading'))
          }
          if (catalogSnapshot.status === 'error') {
            return h('p', { className: 'dsh-ma-error', role: 'alert' },
              t('settings.catalogError', { message: catalogSnapshot.error || '' }) + ' ',
              h('button', {
                type: 'button', className: 'dsh-ma-btn dsh-ma-btnSmall',
                onClick: function () { void catalogStore.load() },
              }, t('settings.retry')))
          }
          if (catalogSnapshot.catalog !== null && groups.length === 0) {
            return h('p', { className: 'dsh-ma-hint' }, t('settings.catalogEmpty'))
          }
          return null
        }

        function renderEditor() {
          var title = editor.id ? t('settings.formEditTitle') : t('settings.formAddTitle')
          var selectedTarget = editor.provider && editor.model ? encodeTarget(editor.provider, editor.model) : ''
          var targetInCatalog = selectedTarget !== '' && findCatalogModel(groups, editor.provider, editor.model) !== null
          var nameId = baseId + '-name'
          var tagId = baseId + '-tag'
          var targetId = baseId + '-target'
          var options = []
          groups.forEach(function (group) {
            var label = providerDisplayName(group.id, groups, t)
            var children = group.models.map(function (model) {
              return h('option', { key: model.id, value: encodeTarget(group.id, model.id) },
                label + ' - ' + model.name)
            })
            if (children.length > 0) options.push(h('optgroup', { key: group.id, label: label }, children))
          })
          var missingSelected = selectedTarget !== '' && !targetInCatalog
          if (missingSelected) {
            options.push(h('option', { key: '__missing__', value: selectedTarget },
              t('settings.targetUnavailable', {
                model: providerDisplayName(editor.provider, groups, t) + ' - ' + editor.model,
              })))
          }
          var catalogHint = renderCatalogHint()
          return h('form', { className: 'dsh-ma-editor', onSubmit: submitEditor, 'aria-label': title },
            h('h3', { className: 'dsh-ma-editorTitle' }, title),
            h(Field, { htmlFor: nameId, label: t('settings.name'), hint: t('settings.nameHint') },
              h('input', {
                id: nameId, className: 'dsh-ma-input', type: 'text', autoComplete: 'off', spellCheck: false,
                value: editor.name, maxLength: MAX_NAME_LENGTH, placeholder: t('settings.namePlaceholder'),
                disabled: busy, autoFocus: true,
                onChange: function (event) { patchEditor({ name: event.target.value }) },
              })),
            h(Field, { htmlFor: tagId, label: t('settings.tag'), hint: t('settings.tagHint') },
              h('input', {
                id: tagId, className: 'dsh-ma-input', type: 'text', autoComplete: 'off', spellCheck: false,
                value: editor.tag, maxLength: MAX_TAG_LENGTH, placeholder: t('settings.tagPlaceholder'),
                disabled: busy,
                onChange: function (event) { patchEditor({ tag: event.target.value }) },
              })),
            h(Field, { htmlFor: targetId, label: t('settings.target'), hint: t('settings.targetHint') },
              h('select', {
                id: targetId, className: 'dsh-ma-input', value: selectedTarget, disabled: busy,
                onChange: function (event) {
                  var target = decodeTarget(event.target.value)
                  if (target !== null) patchEditor({ provider: target.provider, model: target.model })
                },
              },
                h('option', { value: '', disabled: true }, t('settings.targetPlaceholder')),
                options),
              catalogHint,
              missingSelected
                ? h('p', { className: 'dsh-ma-itemMissing' }, t('settings.targetMissing'))
                : null),
            editorError ? h('p', { className: 'dsh-ma-error', role: 'alert' }, editorError) : null,
            h('div', { className: 'dsh-ma-editorActions' },
              h('button', {
                type: 'button', className: 'dsh-ma-btn', disabled: busy,
                onClick: closeEditor,
              }, t('settings.cancel')),
              h('button', {
                type: 'submit', className: 'dsh-ma-btn dsh-ma-btnPrimary', disabled: busy,
              }, busy ? t('settings.saving') : t('settings.save'))))
        }

        function renderItem(alias) {
          var model = hasCatalog ? findCatalogModel(groups, alias.provider, alias.model) : null
          var sourceName = providerDisplayName(alias.provider, groups, t)
          var modelName = model === null ? alias.model : model.name
          var source = sourceName + ' - ' + modelName
          var missing = hasCatalog && model === null
          var confirming = confirmId === alias.id
          return h('li', { key: alias.id, className: 'dsh-ma-item' },
            h('div', { className: 'dsh-ma-itemMain' },
              h('div', { className: 'dsh-ma-itemTitle' },
                alias.tag ? h('span', { className: 'dsh-ma-chip' }, alias.tag) : null,
                alias.tag ? ' ' : null,
                h('span', { className: 'dsh-ma-itemName' }, alias.name)),
              h('div', { className: 'dsh-ma-itemSource' }, t('settings.sourcePrefix', { source: source })),
              missing ? h('p', { className: 'dsh-ma-itemMissing' }, t('settings.targetMissing')) : null),
            h('div', { className: 'dsh-ma-itemActions' },
              confirming
                ? [
                  h('button', {
                    key: 'confirm', type: 'button', className: 'dsh-ma-btn dsh-ma-btnSmall dsh-ma-btnDanger',
                    ref: function (node) { confirmButtonRef.current = node },
                    disabled: busy || !writable,
                    'aria-label': t('settings.deleteConfirm') + ' ' + alias.name,
                    title: t('settings.deleteHint'),
                    onClick: function () { void deleteAlias(alias) },
                    onKeyDown: function (event) {
                      if (event.key !== 'Escape') return
                      event.preventDefault()
                      event.stopPropagation()
                      setConfirmId(null)
                    },
                  }, t('settings.deleteConfirm')),
                  h('button', {
                    key: 'cancel', type: 'button', className: 'dsh-ma-btn dsh-ma-btnSmall', disabled: busy,
                    onClick: function () { setConfirmId(null) },
                    onKeyDown: function (event) {
                      if (event.key !== 'Escape') return
                      event.preventDefault()
                      event.stopPropagation()
                      setConfirmId(null)
                    },
                  }, t('settings.cancel')),
                ]
                : [
                  h('button', {
                    key: 'edit', type: 'button', className: 'dsh-ma-btn dsh-ma-btnSmall',
                    disabled: actionsLocked, 'aria-label': t('settings.edit') + ' ' + alias.name,
                    onClick: function () { openEdit(alias) },
                  }, t('settings.edit')),
                  h('button', {
                    key: 'delete', type: 'button', className: 'dsh-ma-btn dsh-ma-btnSmall dsh-ma-btnDanger',
                    ref: function (node) {
                      if (node !== null) deleteButtonRefs.current.set(alias.id, node)
                      else deleteButtonRefs.current.delete(alias.id)
                    },
                    disabled: actionsLocked, 'aria-label': t('settings.delete') + ' ' + alias.name,
                    onClick: function () {
                      setListError('')
                      setEditorError('')
                      setConfirmId(alias.id)
                    },
                  }, t('settings.delete')),
                ]))
        }

        return h('section', { className: 'dsh-ma-settings', 'aria-label': t('settings.title') },
          head,
          writable ? null : h('p', { className: 'dsh-ma-notice' }, t('settings.readOnly')),
          h('div', { className: 'dsh-ma-groupRow' },
            h('label', { className: 'dsh-ma-fieldLabel', htmlFor: baseId + '-group' }, t('settings.groupLabel')),
            h('div', { className: 'dsh-ma-groupControl' },
              h('input', {
                id: baseId + '-group', className: 'dsh-ma-input dsh-ma-groupInput', type: 'text',
                autoComplete: 'off', spellCheck: false, maxLength: MAX_GROUP_LENGTH,
                value: groupDraft, disabled: busy || !writable,
                placeholder: t('menu.groupFallback'),
                onChange: function (event) {
                  setGroupDraft(event.target.value)
                  setGroupTouched(true)
                  setListError('')
                },
                onKeyDown: onGroupKeyDown,
              }),
              h('button', {
                type: 'button', className: 'dsh-ma-btn dsh-ma-btnSmall',
                disabled: busy || !writable || !groupDirty || groupDraft.trim() === '',
                onClick: function () { void saveGroupName() },
              }, t('settings.groupSave'))),
            h('p', { className: 'dsh-ma-hint' }, t('settings.groupHint'))),
          listError ? h('p', { className: 'dsh-ma-error', role: 'alert' }, listError) : null,
          h('div', { className: 'dsh-ma-aliasArea' },
            editor === null ? renderCatalogHint() : null,
            editor === null ? null : renderEditor(),
            config.aliases.length === 0
              ? (editor === null ? h('div', { className: 'dsh-ma-emptyCard' },
                t('settings.empty', { group: config.groupName })) : null)
              : h('ul', { className: 'dsh-ma-list' }, config.aliases.map(renderItem)),
            editor === null
              ? h('button', {
                type: 'button', className: 'dsh-ma-add', disabled: busy || !writable,
                ref: addButtonRef,
                onClick: openAdd,
              }, h(PlusIcon), t('settings.add'))
              : null),
          h('p', { className: 'dsh-ma-status', role: 'status', 'aria-live': 'polite' }, notice))
      }

      /* ── slot registrations ── */

      ctx.slots.inject('conversation.input.model.label', function () {
        return ctx.slots.register({
          name: 'conversation.input.model.label',
          locale: NS,
        }, ModelLabel)
      })

      ctx.slots.inject('conversation.input.left', function () {
        return ctx.slots.register({
          name: 'conversation.input.left',
          id: 'dsh-fake-modulename-portal',
          order: 1000,
          locale: NS,
        }, ModelListPortalSentinel)
      })

      ctx.slots.inject('settings.models.footer', function () {
        return ctx.slots.register({
          name: 'settings.models.footer',
          id: 'dsh-fake-modulename',
          order: 20,
          locale: NS,
        }, ModelsAliasesSection)
      })
    }

    return {
      inject: inject,
      apply: apply,
      __internals: {
        PACKAGE_ID: PACKAGE_ID,
        ENTRY_ID: ENTRY_ID,
        PANE_KEY: PANE_KEY,
        DEFAULT_GROUP_NAME: DEFAULT_GROUP_NAME,
        normalizeAliasConfig: normalizeAliasConfig,
        findActiveAlias: findActiveAlias,
        orderedGroups: orderedGroups,
        providerDisplayName: providerDisplayName,
        findCatalogModel: findCatalogModel,
        encodeTarget: encodeTarget,
        decodeTarget: decodeTarget,
        normalizeTone: normalizeTone,
        setActiveAlias: function (sessionId, aliasId) {
          if (testActiveAliasStore !== null) testActiveAliasStore.set(sessionId, aliasId)
        },
        clearActiveAlias: function (sessionId) {
          if (testActiveAliasStore !== null) testActiveAliasStore.clear(sessionId)
        },
        zh: zh,
        en: en,
        CSS: CSS,
      },
    }
  },
})
