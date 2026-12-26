# dsh-fake-modulename

本插件不会修改底层真实模型 ID、provider、API 路由或推理强度逻辑。
本插件代码由AI生成。
`包名中的 fake 仅指“显示层自定义别名”，不代表伪造模型或冒充官方版本。`

## ！！！！非官方声明与使用限制！！！！
本项目是非官方 UI 显示别名插件，与 DeepSeek 官方无任何关联、合作或背书。

禁止以下行为：
- 使用本项目截图、录屏或衍生内容冒充官方 DeepSeek V5 / V5 Max 等模型；
- 将显示别名用于宣传、评测、商业推广或误导他人认为实际模型为对应版本；

DeepSeek 名称及相关商标归其权利人所有。本项目不授予任何 DeepSeek 商标使用权。作者不对第三方滥用、误导性传播或违反 DeepSeek 官方条款的行为负责。具体服务与商标使用规则以 DeepSeek 官方条款为准。

<img width="797" height="768" alt="image" src="https://github.com/user-attachments/assets/9e72e31d-a349-4e8f-8d83-4c0a330d4228" />
<img width="788" height="431" alt="image" src="https://github.com/user-attachments/assets/548fdd94-66a4-4c07-9a6e-cb5f67b5e845" />
<img width="365" height="411" alt="image" src="https://github.com/user-attachments/assets/d35ae4e5-0a45-439f-91b9-db47e6d95364" />


- 作者：初墨_7v7（B站） / riluoluo531（GitHub）
- GitHub：https://github.com/riluoluo531/dsh-fake-modulename
- 包名：`dsh-fake-modulename`
- 版本：`1.0.0`
- License：MIT（见 [LICENSE](LICENSE)）
- 插件显示名：**dsh-fake-modulename**
- 设置页区块标题：**自定义模型**

## ⚠️ 仅修改 UI 显示（不改动模型本身）
本插件**只修改界面上的文字显示**，本质上是给模型加一个本地“昵称/备注/标签”，**不会对模型本身做任何修改或替换**：
- 只改变**模型名称文字、蓝色小标签、下拉列表分组标题**等纯前端 UI 展示。
- **不修改**底层真实模型 ID、provider、API 路由、鉴权、请求参数和配置文件。
- **不伪造、不代理、不转发、不魔改**任何模型请求；点选别名后依然通过 DSH 官方路径提交真实的 `provider` + `model`。
- **不影响**模型本身的推理能力、思考等级档位（Low / High / Max 等）、上下文长度、额度与计费逻辑。
- 删除别名或卸载插件后，界面直接恢复官方原始显示，不会影响任何已有模型和配置。

## 功能

- **设置 → 模型 → 自定义模型**
  - 新增、编辑、删除多个别名。
  - 每项包含：自定义名称、可选小标签、底层来源与真实模型。
  - 真实模型选项每次打开设置区时从当前模型目录动态读取；来源以「DeepSeek 账号」「DeepSeek API」等真实提供方区分。
  - 可修改模型列表中自定义分组的标题，默认为 `My Models`。
- **主界面模型下拉列表**
  - 点开模型按钮，进入最上面「模型 … >」的模型列表；在官方 `DeepSeek 账号` / `DeepSeek API` 分组之后，追加一个与官方同款的分组标题 `My Models`，下面列出全部自定义别名。
  - 点选别名后通过 DSH 官方的 `ctx.modelDirectories.directoryFor(sessionId).select(...)` 提交**真实 `provider` + `model`**，与官方模型列表走完全相同的路径。
- **输入框右下角模型按钮**
  - 当前模型激活了自定义别名时显示：`[xxxx] (你的自定义名称)`；没有标签时只显示 `(你的自定义名称）`。
  - 推理等级后缀（`Max`、`Low` 等）仍由官方 `ModelSelect` 追加。
- **推理等级仍按真实模型**
  - 支持哪些推理等级、默认档位、Auto/Off 等仍由绑定的真实模型目录提供。

## 安装

- **DSH Desktop**：打开「设置 → 插件 → 添加插件」，搜索dsh-fake-modulename@1.0.0，点击安装。
- **命令行**：将发布目录（或 `.tgz`）作为本地包加入 profile，例如 `dsh plugin --profile <profile> add <本地路径>`；以当前 DSH 版本的插件安装说明为准。

## 使用方法

1. 插件安装并启用后，打开 **设置 → 模型**，向下滚动到提供商列表和「添加模型提供商」按钮下方，找到 **自定义模型**。
2. 点击 **新增自定义模型**：
   - 填写 **自定义名称**，例如 `the module for work`。
   - 可选填写 **自定义小标签（可选）**，例如 `work`；留空则不会显示蓝底标签。
   - 在 **底层来源与真实模型** 中选择真实来源与模型，例如 `DeepSeek 账号 - DeepSeek-V4.1-Flash`、`DeepSeek API - DeepSeek-V4-Pro`等。
   - 点击 **保存**。列表里会立即出现这一项。
3. 回到会话，点击输入框右下角的模型按钮，点击最上面的「模型 … >」行进入模型列表；在官方分组之后找到 `My Models` 分组，然后点选刚创建的 `自定义名称`。
4. 此时按钮显示为 `[xxxx] (你的自定义名称）` 加原有推理等级后缀（例如 `Max`）；再次打开菜单可以看到顶部的「模型」行仍显示真实模型信息。
5. 再次进入 **设置 → 模型 → 自定义模型** 可编辑或删除。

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
| `THIRD_PARTY_NOTICES.md` | 第三方依赖声明与许可证说明 |
