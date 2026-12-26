# dsh-fake-modulename

为 DeepSeek Harness 的模型增加**只影响显示**的自定义名称、可选小标签，以及模型列表里的自定义分组。它不会修改底层真实模型 ID、provider、API 路由或推理强度逻辑，并与 `dsh-codex-effort-slider` 共存。

- 作者：初墨_7v7（B站） / riluoluo531（GitHub）
- GitHub：https://github.com/riluoluo531 （占位，仓库名为 `dsh-fake-modulename`）
- 包名：`dsh-fake-modulename`
- 版本：`1.0.0`
- License：MIT（见 [LICENSE](LICENSE)）
- 插件显示名：**dsh-fake-modulename**
- 设置页区块标题：**自定义模型**

## 功能

- **设置 → 模型 → 自定义模型**（不新增左侧导航 tab）
  - 新增、编辑、删除多个别名；删除前需要确认。
  - 每项包含：自定义名称、可选小标签、底层来源与真实模型。
  - 真实模型选项每次打开设置区时从当前模型目录动态读取；来源以「DeepSeek 账号」「DeepSeek API」等真实提供方区分，不写死模型 ID。
  - 配置写入 DSH 的设置文档（当前 profile 的 `cordis.patch.yml`），完整重启 Harness 后仍保留。
  - 可修改模型列表中自定义分组的标题，默认值为 `My Models`。
- **主界面模型下拉列表**
  - 点开模型按钮，进入最上面「模型 … >」的模型列表；在官方 `DeepSeek 账号` / `DeepSeek API` 分组之后，追加一个与官方同款的分组标题 `My Models`，下面列出全部自定义别名。
  - 根菜单不会多出单独的一行；「智能体团队协作」保持原样。
  - 点选别名后通过 DSH 官方的 `ctx.modelDirectories.directoryFor(sessionId).select(...)` 提交**真实 `provider` + `model`**，与官方模型列表走完全相同的路径。
  - 不替换官方 `conversation.input.model` 选择器。
- **输入框右下角模型按钮**
- 当前模型激活了自定义别名时显示：`[number123] test`；没有标签时只显示 `test`。
  - 推理等级后缀（`Max`、`Low` 等）仍由官方 `ModelSelect` 追加，并由 `dsh-codex-effort-slider` 上色/接管为紫色滑条。
  - 点开菜单后，最上面一行「模型 … >」始终显示**真实底层模型**（含真实目录角标，如 `1214`），不会伪装成别名。
- **只有一个「当前选中」对勾**
  - 当前会话显式选中的是自定义别名时：只在对应别名行画勾；同一真实 `provider + model` 的原生模型行隐藏勾（保留布局）。
  - 当前会话选中的是原生模型时：只在原生模型行画勾；别名行不画勾。
  - 点击原生模型行会立刻清除当前会话的别名选中态；即使它和别名绑定同一个真实路由，也会正常切回。
  - 是否激活/画勾都会用当前会话真实的 `directory.store.current`（provider + model）校验；别名只记录本会话最后显式点选了哪个别名 id，不会改真实路由。
- **推理等级仍按真实模型**
  - 选中别名只调用官方目录的 `select({ provider, model })`；不传自定义 `reasoningEffort`，不复制/替换滑条的档位逻辑。
  - 支持哪些推理等级、默认档位、Auto/Off 等仍由绑定的真实模型目录提供。

## 安装

- **DSH Desktop**：打开「设置 → 插件 → 添加插件」，选择发布目录 `dsh-fake-modulename` 或安装包 `dsh-fake-modulename-1.0.0.tgz`。安装后按界面提示重启 DSH。
- **命令行**：将发布目录（或 `.tgz`）作为本地包加入 profile，例如 `dsh plugin --profile <profile> add <本地路径>`；以你当前 DSH 版本的插件安装说明为准。
- 依赖：`engines.dsh` 为 `^0.3.0-rc.5`，Node `>=22`。运行时不依赖网络；Host Config 使用的 schemastery/cosmokit 已随包放入 `vendor/`（MIT，含原 LICENSE）。

## 使用方法

1. 插件安装并启用后，打开 **设置 → 模型**，向下滚动到提供商列表和「添加模型提供商」按钮下方，找到 **自定义模型**。
2. 点击 **新增自定义模型**：
   - 填写 **自定义名称**，例如 `test`。
   - 可选填写 **自定义小标签（可选）**，例如 `number123`；留空就不会显示蓝底标签。
   - 在 **底层来源与真实模型** 中选择真实来源与模型，例如 `DeepSeek 账号 - DeepSeek-V4.1-Flash`、`DeepSeek API - DeepSeek-V4-Pro`。
   - 点击 **保存**。列表里会立即出现这一项。
3. 回到会话，点击输入框右下角的模型按钮，点击最上面的「模型 … >」行进入模型列表；在官方分组之后找到 `My Models` 分组，然后点选刚创建的 `test`。
4. 此时按钮显示为 `[number123] test` 加原有推理等级后缀（例如 `Max`）；再次打开菜单可以看到顶部的「模型」行仍显示真实模型信息。可继续拖动紫色推理等级滑条。
5. 再次进入 **设置 → 模型 → 自定义模型** 可编辑或删除；删除前需要再点一次 **确认删除**。

> 说明：多个自定义别名可以绑定同一个真实来源与模型。本次会话里最后显式点选的别名会显示在模型按钮上并获得对勾；点选原生模型行会切回原生显示。刷新页面、新会话或重启后没有会话内的别名选中态，会按真实模型选择显示原生名称与原生对勾，直到再次点选某个别名。别名配置本身保存在设置里，不会因重启丢失。

## 与 dsh-codex-effort-slider 共存

- 公开扩展槽：
  - `conversation.input.model.label`：只覆盖触发器上的文字；菜单当前值与官方模型行仍返回真实名称。别名文字带不可见零宽守卫，避免被滑条误认成档位。
  - `settings.models.footer`：设置 → 模型页的底部区块；没有 `settings.section`，所以不新增左侧导航。
  - `conversation.input.left` 里一个 `hidden` 哨兵：只负责找到当前会话打开的官方模型菜单，再通过 `ReactDOM.createPortal` 把自定义分组追加到官方模型列表的 `role="menu"` 滚动容器末尾。
- 不替换 `conversation.input.model`（官方 `ModelSelect`）；不注册 `conversation.input.model.options` 或 `conversation.input.model.pane`；不碰 `conversation.input.right`（滑条的入口）。
- 不读写滑条的 DOM、样式、配置或 localStorage；不修改 `reasoningEffort`。
- 追加的分组镜像官方 `MenuGroup` 的语义结构（`section[role="group"]`、`data-menu-group`、`data-menu-group-heading`、`data-menu-group-start`），使用同一组主题 token 与 11/16 的分组标题字号。
- 别名行使用 `role="menuitemradio"`；portal 的 React 事件树独立，因此别名行自己处理方向键与 Escape（方向键遍历官方 + 自定义的全部可选项，Escape 通过官方触发器关闭菜单）。
- 隐藏哨兵监听 `aria-expanded` / `aria-controls` 和模型菜单 DOM；菜单关闭或切换到其他面板时自动移除自定义分组 host。官方模型菜单通过 `data-model-menu` 和 `aria-controls` 识别，不读取或改写官方模型数据。
- 当别名激活时，插件给同真实路由的原生模型行加 `data-dsh-ma-check-hidden`（CSS 只隐藏末尾的勾，不删行、不改字体或布局），同时把这些原生行的 `aria-checked` 设为 `false`；别名行是唯一的 `aria-checked="true"`。状态变化或菜单列表重绘后由 layout effect + MutationObserver 重新对齐。`conversation.input.left` 哨兵在捕获阶段监听原生模型行点击并清除别名选中态。
- 滑条会扫描输入框模型按钮内所有 `span` 的精确文本寻找真实档位名。如果自定义标签或名称本身叫 `Max` / `Low`，普通文本会被误当成档位；因此别名标签/名称文本带一个不可见的非空白零宽守卫（U+200B），让滑条只命中真实的 `triggerEffort`。已使用已安装滑条的 `findSeatEffort` / `findEffortRow` 做过离线回归。

## 旧开发命名空间迁移

旧开发版本使用包名 `dsh-model-aliases`、row id 和配置命名空间 `model-aliases`。新版本包名、row id（插件 ID）、配置命名空间统一为 `dsh-fake-modulename`。

- Host 侧 `index.js` 带有一个简单的首次迁移：当新命名空间仍为默认值（`groupName = My Models`、`aliases = []`）且旧 `model-aliases` 命名空间仍可读取时，通过 DSH 配置编辑器把旧的**真实用户配置**（别名列表和自定义分组标题）写入新命名空间一次。
- 旧配置里仍是旧默认标题 `DeepSeek newver` 且没有别名时，不会复制；新默认值 `My Models` 生效。
- 迁移完成后请移除旧插件 `dsh-model-aliases`；旧 ID 的 profile 覆盖项也应一并清理，避免残留。新包的 `configEditor` 命名空间和所有槽位 id 都只使用 `dsh-fake-modulename`（例如哨兵条目的 id 为 `dsh-fake-modulename-portal`）。

## 已知限制

- 官方 `conversation.input.model.label` 只替换按钮里的可见内联内容；触发按钮的无障碍名称 / `title` 仍由官方 `ModelSelect` 按真实模型名生成（官方扩展契约如此）。因此屏幕阅读器读到的仍是真实底层模型名，而不是显示别名。根菜单当前值按需求也保持真实模型名。
- 模型菜单的官方搜索框只在可用官方模型超过 4 个时出现；显示搜索框时，官方键盘上下键/回车只遍历官方模型（`ModelSelect` 内部逻辑）。此时自定义别名分组仍可通过鼠标点选，但键盘焦点不会自动进入它；没有搜索框时方向键可以走到别名行。这个限制来自官方模型菜单没有公开的「追加分组」插槽，本插件不替换官方选择器以免破坏滑条。
- 自定义分组通过 portal 挂进官方模型列表，依赖官方 `ModelSelect` 的 `data-model-menu`、`aria-controls` / `aria-haspopup` 和内部 `role="menu"` 结构（与本 DSH 0.3.0-rc.5 一致）。若未来官方改掉这些语义属性，分组可能不再出现（官方模型列表本身仍正常）。
- 不可用模型绑定的别名会在自定义分组里禁用并标注「不可用」；设置页列表同时给出绑定已不可用的提示。可用模型目录改变后会自动刷新。

## 实现说明

- Host 半边（`index.js`）声明带两个 `volatile()` 字段的 Config：`groupName` 和 `aliases`，用于同一份设置文档；另含旧命名空间的一次性迁移逻辑。设置保存走 DSH 自带的 `configForms` / `settings`，不是 localStorage。
- Client 半边（`client.js`）由 DSH 的 `window.__ModuleLoader__` 加载，只 `require('react')` 与 `require('react-dom')`（后者只用于 `createPortal`）；不导入 `@deepseek-ai/dsh-client-*` 组件包。
- `vendor/` 内附与当前 DSH 版本一致的 MIT 许可 `@deepseek-ai/schemastery` 3.20.1 与 `@deepseek-ai/cosmokit` 1.10.1 运行文件（原样复制，含 LICENSE）。
- 离线检查（源码目录）：`node tests/internals.test.cjs`。测试覆盖纯逻辑、manifest、Config、slot 接线、旧命名空间迁移与 CSS 范围；UI 行为与真实滑条函数的回归测试在工作区开发阶段另行运行，不随发布包分发（npm 安装包同样不含 `tests/`）。

## 文件

| 文件 | 作用 |
|---|---|
| `index.js` | Host Config schema、关闭通用设置页、旧命名空间迁移 |
| `client.js` | 浏览器端插槽注册、管理区、官方模型列表里的自定义分组 portal、别名标签 |
| `cordis.patch.yml` | 插入 `id: dsh-fake-modulename` 的 profile 行 |
| `locale/zh.json`, `locale/en.json` | 插件管理页标题与说明 |
| `icon.svg` | 原创标签 + 重命名笔图标 |
| `vendor/` | MIT 的 schemastery / cosmokit 运行文件与许可证 |
| `tests/internals.test.cjs` | 离线纯逻辑、manifest、Config、slot 接线与 CSS 范围测试 |
