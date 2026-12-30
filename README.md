# 腾讯乐享知识库 for DeepSeek Harness

通过**腾讯乐享官方 MCP 服务**把企业知识库接入 DeepSeek Harness（DSH），并在 DSH 设置页里可视化完成全部配置，不需要手写 MCP 配置或修改任何文件。

> 社区插件，非腾讯或 DeepSeek 官方产品。乐享 MCP 服务及其可用工具由腾讯乐享提供，本插件只负责把连接配置好并注册给 DSH。

> **路由准入说明**：本插件目前注册了设置页使用的 DSH `webServer` HTTP 路由，但尚未声明 `engines.dsh >=0.2.3`，也未接入 DSH 的路由准入（`connection.requestRejection` / `admit`）。因此插件市场条目的描述末尾带有「注册了未接入 DSH 路由准入的 HTTP 路由」的说明；后续完成适配后会移除该说明。

## 功能

- **可视化配置**：在 DSH 设置页填写企业标识、粘贴访问令牌、选择工具范围，一键保存并连接。
- **官方 MCP 服务**：通过 Streamable HTTP 连接乐享官方端点，默认 `https://mcp.lexiang-app.com/mcp`。
- **安全保存令牌**：令牌交给 DSH 凭据服务保管，引用名为 `LEXIANG_TOKEN`，不会写入插件配置文件，也不再显示在页面上。
- **工具范围可选**：完整知识库、知识条目、知识库、文件、在线文档块、团队，或自动模式（由乐享返回元工具）。
- **连接自检**：内置连接测试（探测可用工具）与重新连接按钮，展示状态和可读的错误说明。
- **中英文界面**：跟随 DSH 显示语言。
- **无第三方运行时依赖**：只使用 DSH 提供的宿主能力，安装时无需编译原生模块。

## 截图

![腾讯乐享知识库插件设置页](assets/screenshot-settings.png)

## 安装

需要已安装 DeepSeek Harness（DSH，桌面端或 Web 端）。本插件在 DSH `0.4.0-rc.1` 上开发并验证；不需要单独安装 Node.js 或乐享 MCP 包。

**从插件市场安装**

本插件已收录到 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 市场清单（[PR #27227](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/27227)）。在 DSH 的插件市场搜索「腾讯乐享知识库」或 `dsh-lexiang-mcp`，点击安装，然后刷新页面（如需要可重启 DSH）。

**从本仓库安装**

```sh
git clone https://github.com/Ericbmc/DSH-LEXIANG.git dsh-lexiang-mcp
dsh plugin --profile desktop add ./dsh-lexiang-mcp
```

`desktop` 是桌面端使用的 profile；如果你用的是 `dsh web`，把 `desktop` 换成 `web`（或你的实际 profile 名）。安装完成后刷新页面；如果设置页没有立即出现，重启一次 DSH。

**从 npm 安装（npm 发布后）**

```sh
dsh plugin --profile desktop add dsh-lexiang-mcp
# 需要立即安装刚发布不足 24 小时的版本时，固定写出版本号：
dsh plugin --profile desktop add dsh-lexiang-mcp@0.1.0
```

## 配置

1. 登录腾讯乐享，打开乐享 MCP 接入页面（[lexiangla.com/mcp](https://lexiangla.com/mcp)），获取你的 `company_from` 企业标识和以 `lxmcp_` 开头的访问令牌。
2. 在 DSH 左侧导航打开 **插件**，选择 **腾讯乐享知识库**。
3. 填写：
   - **企业标识（company_from）**：必填，来自乐享 MCP 页面，例如 `www`。
   - **访问令牌**：粘贴乐享 MCP 页面的 `lxmcp_…` 令牌。保存后页面只显示「已配置」；留空表示保持原令牌不变。
   - **工具范围（preset）**：按需选择，默认「完整知识库」。详见下表。
   - **连接开关**：关闭后保留配置和令牌，但不再把 MCP 服务注册给 DSH。
   - **MCP 服务地址**：高级选项，通常留空使用官方地址 `https://mcp.lexiang-app.com/mcp`。仅支持 HTTPS，本地回环调试允许 HTTP。
4. 点击 **保存并连接**。保存成功后，在「连接测试」区域点击 **测试连接**；页面会显示连接状态和探测到的工具数量/名称（最多列出 20 个）。
5. 回到对话，让 DSH 使用刚接入的乐享工具即可。

### 工具范围

| preset | 说明 |
| --- | --- |
| `knowledge`（默认） | 完整知识库：条目、知识库、文件、文档编辑、搜索、团队与连接器。 |
| `knowledge.entry` | 创建、编辑、删除和搜索知识条目。 |
| `knowledge.space` | 创建与列出知识库。 |
| `knowledge.file` | 上传、下载文件并读取文件信息。 |
| `knowledge.block` | 创建、更新、删除与移动在线文档块。 |
| `teamspace.team` | 查看当前账号可访问的团队。 |
| `auto`（自动） | 不向乐享传 `preset`，由乐享默认返回 4 个元工具，再按需发现和调用其他工具。 |

## 常见问题

- **提示 `lexiang` 已存在**：连接器里已经有一个名为 `lexiang` 的 MCP 服务。请先在连接器（Connectors/MCP）中停用或删除它，再回到本插件保存配置。插件固定使用 `lexiang` 作为 MCP 服务名，避免同时出现两个同名连接。
- **提示需要访问令牌**：只有开启连接时才要求令牌；请确认已粘贴有效令牌，或检查该令牌是否已被移除。
- **测试连接失败**：确认 `company_from` 与令牌来自同一个乐享企业、令牌未过期、当前网络可以访问 `https://mcp.lexiang-app.com`。测试超时为 15 秒。
- **令牌保存在哪里，如何撤销**：令牌保存在 DSH 凭据服务，引用为 `LEXIANG_TOKEN`；可从插件页「移除令牌」，或直接在 DSH 凭据管理中删除。乐享侧的令牌撤销请到乐享 MCP 页面操作。
- **更换服务地址**：标准乐享服务无需修改。若使用企业私有网关或其他区域端点，填写完整的 HTTPS MCP Streamable HTTP 地址即可；插件会把 `company_from`、`preset` 作为查询参数附加，并通过 `Authorization: Bearer …` 发送令牌。
- **卸载**：在 DSH 插件管理中卸载本插件即可；已保存的令牌可通过插件页先移除。

## 工作原理与隐私

- 宿主插件通过 DSH 的 MCP 管理器注册名为 `lexiang` 的 Streamable HTTP 服务，地址由官方端点（或你填写的自定义端点）加上 `company_from`、`preset` 查询参数组成。
- 令牌不会进入 URL，而是以 DSH 凭据模板 `Bearer ${credential:LEXIANG_TOKEN}` 交给 MCP 管理器；插件设置页的接口只返回「是否已配置」，不读取或回传令牌明文。
- 插件自己的设置接口位于 `/plugins/dsh-lexiang-mcp/api`，使用 DSH 的登录鉴权，只供当前 DSH 页面调用。
- 该设置接口通过 DSH `webServer` 注册；当前版本未声明 `engines.dsh >=0.2.3`，也未接入 DSH 的路由准入（`connection.requestRejection` / `admit`）。插件市场条目的中英文描述已注明这一点。
- 除了连接你指定的乐享 MCP 服务，本插件不会向其他服务器发送企业知识或令牌内容。

## 开发

```sh
npm test        # 31 个测试：配置校验、URL 构建、HTTP 接口、设置页、发布资源
npm run check   # 语法检查
npm pack        # 生成可安装的 tarball
```

目录结构：

- `lib/index.js`：DSH 宿主插件（注册 MCP 服务、设置页 API）。
- `lib/shared.js`：配置校验、URL 构建、共享常量。
- `lib/client.js`：DSH 设置页（React，通过 DSH 客户端模块加载器提供）。
- `assets/`：插件图标（SVG 与市场用 PNG）和界面截图。
- `screenshots.json`：插件市场展示截图的声明文件。
- `cordis.patch.yml`：DSH 插件包清单补丁。
- `locale/`：插件市场元数据的中英文文案。
- `test/`：Node 内置测试运行器的测试。
- `publishing/`：提交到 awesome-dsh-plugin 收录清单的 YAML 模板。
- `PUBLISHING.md`：发布到 npm、GitHub 与插件市场的完整步骤。

## 发布

插件已按 DSH 插件包格式准备：包含 `dsh.bundle` 清单补丁、`dsh.client` 设置页、PNG 市场图标、界面截图、`screenshots.json` 和收录清单模板，并已收录到 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 清单（[PR #27227](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/27227)）。后续发布到 npm、更新仓库说明或调整收录条目的步骤见 [PUBLISHING.md](PUBLISHING.md)。

## 许可证

Apache-2.0
