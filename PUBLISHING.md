# 发布到插件市场

本插件的代码、截图、市场图标、`screenshots.json` 和收录条目都已准备好，GitHub 仓库已创建：

<https://github.com/Ericbmc/DSH-LEXIANG>

真正把插件放到所有人面前，还需要完成下面两步：

1. 发布 npm 包（让用户能通过 npm 安装，也让插件市场能关联版本）。
2. 等 GitHub 仓库创建满 1 天后，向 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 提交一个 YAML 收录条目。

条目合并后，DSH 的插件市场（`dshmarket`）会自动读取收录清单，通常一天内可搜到。

> `dshmarket` 本身不是收录清单。不要向 `dsh-market/dsh-market` 提交插件条目。市场只展示 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 收录清单里的插件。

## 1. 验证包内容

```sh
npm test
npm run check
npm pack --dry-run
```

应看到全部 31 个测试通过。打包内容应包含 `lib/`、`assets/`、`locale/`、`cordis.patch.yml`、`screenshots.json`、`README.md`、`PUBLISHING.md`、`LICENSE`，不应包含 `.screenshot-home/`。

## 2. GitHub 仓库

仓库已创建并关联：

```text
https://github.com/Ericbmc/DSH-LEXIANG
```

默认分支为 `main`，本地远程地址为 `origin`。如果还没设置仓库 topic，请在仓库的 **About** 中添加 `dsh-plugin`（贡献指南要求）。

收录 CI 要求仓库创建至少满 1 天；刚创建的仓库需要等待后再提交收录 PR。

## 3. 发布到 npm

没有 npm 账号时先在 [npmjs.com](https://www.npmjs.com/signup) 注册，并完成邮箱验证：

```sh
npm login --registry=https://registry.npmjs.org/
npm whoami --registry=https://registry.npmjs.org/
npm publish --registry=https://registry.npmjs.org/ --access public
```

发布后核对 registry 里的版本和 tarball 确实可下载：

```sh
npm view dsh-lexiang-mcp@0.1.0 version dist.tarball dist-tags.latest repository --json --registry=https://registry.npmjs.org/
```

新包首次发布时可能出现两种短暂状态：`dist-tags.latest` 仍指向 `0.0.0-stage` 占位，或者 tarball 暂时 404。等几分钟后重新查询；必要时再次 `npm publish` 同版本，或让镜像重新同步。确认 `dist-tags.latest` 已经是 `0.1.0` 且 tarball 可下载后再提交收录。

npm 镜像（`registry.npmmirror.com`）可能比官方源晚同步。用户如果刚发布就安装失败，可以固定版本或先用官方 registry 验证：

```sh
dsh plugin --profile desktop add dsh-lexiang-mcp@0.1.0
```

`dsh plugin` 会把参数转发给 pnpm；刚发布不足 24 小时的版本不会自动选到 `latest`，所以显式写版本号。

## 4. 提交 awesome-dsh-plugin 收录 PR

先 fork [awesome-dsh-plugin/awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)。收录内容只有**一个新增文件**，不要手改仓库里的 README：

```text
data/plugins/Ericbmc__DSH-LEXIANG.yml
```

文件内容就是本仓库的 [`publishing/Ericbmc__DSH-LEXIANG.yml`](publishing/Ericbmc__DSH-LEXIANG.yml)：

```yaml
url: https://github.com/Ericbmc/DSH-LEXIANG
name: Ericbmc/DSH-LEXIANG
category: tools
description:
  en: Connects DeepSeek Harness to Tencent Lexiang Knowledge Base through its official MCP server with visual setup and secure credential storage.
  zh: 通过乐享官方 MCP 服务连接腾讯乐享知识库，提供可视化配置、安全凭据存储和连接测试。
icon: https://raw.githubusercontent.com/Ericbmc/DSH-LEXIANG/main/assets/icon-180.png
```

检查点：

- 文件名必须由 `url` 推导出来：`Ericbmc__DSH-LEXIANG.yml`，中间是**两个下划线**。
- `icon` 必须是 GitHub 托管的位图（这里是仓库里的 PNG）；SVG 不被收录清单接受。
- YAML 里不要写注释。`description.en` 必须是单行且以句号结尾。
- 只提交你自己的这一个文件，不要改动其他插件条目或生成的 README。
- 截图不需要写进收录 YAML；市场会从仓库的 `screenshots.json` 读取 `assets/screenshot-settings.png`。

提交 PR 后，CI 会检查 `dsh.bundle`、仓库年龄、描述格式等。维护者合并后，站点和市场会自动更新。维护者让你修改时，直接把修复推到同一个分支即可。

## 5. 之后如何升级

1. 同时更新 `package.json` 的 `version` 和 `lib/shared.js` 的 `PACKAGE_VERSION`。
2. 运行 `npm test && npm run check`。
3. 提交并推送 GitHub，打 tag（如 `v0.1.1`）并再次 `npm publish --access public`。
4. 收录条目不需要改；npm 映射和版本会自动更新。截图可以直接推送到自己的仓库，不需要修改 awesome-dsh-plugin。
