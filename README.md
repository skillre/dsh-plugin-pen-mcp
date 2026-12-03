# @skillre/dsh-plugin-pen-mcp

> 状态：experimental

把 DSH 接到本机 Pen 桌面应用（[pen.dev](https://pen.dev)）自带的 MCP 服务，让智能体用自然语言在**当前已打开的 Pen 画布**里读取、设计和保存 `.pen` 文档——网页与移动端应用界面。

## 这是什么

本包是一个**纯 composition（组合型）Bundle**，自身不含业务逻辑，也不启动任何常驻进程。
它做的唯一一件事，是在 profile 里插入两行：

| Row ID | 包 | 作用 |
|---|---|---|
| `skillre-pen-mcp` | `@skillre/dsh-plugin-pen-mcp`（本包） | 让插件管理器能归属、禁用、卸载整个 bundle |
| `skillre-pen-mcp-server` | `@deepseek-ai/dsh-mcp-client` | 通过 stdio 连接 Pen 的 MCP 服务，注册 `mcp__pen__<tool>` 工具 |

`src/index.ts` 的 `apply()` 是空实现，这是**有意设计**，不是未完成的占位代码：MCP 连接由
`cordis.patch.yml` 里的 row 拥有，它的配置在组合后的 profile 里可见可改。如果这里再 `mount()`
一次，`pen` 这个 serverName 会被预留两次，加载直接失败。

所以本仓库的"业务实现"就是那个 patch 文件本身。改动它等价于改插件行为。

## 工具

Pen 的 MCP 服务暴露 7 个工具，模型看到的是 `mcp__pen__<tool>`：

| 工具 | 作用 |
|---|---|
| `get_app_state` | 列出已打开的 `.pen` 文档及其 uri |
| `execute` | 读取和修改画布 |
| `get_style` | 加载视觉风格原型 |
| `browser` | 在画布里打开文档或页面 |
| `comments` | 回复文档上的评审评论 |
| `save` | 把 `.pen` 文件写回磁盘 |
| `read_skill` | 返回 Pen 自带的绘制规范 |

## 前置条件

**Pen 必须在本机运行。**

`mcp-server-darwin-arm64` 是 Pen 随应用附带的 stdio 服务端二进制，不是 PATH 上的可执行文件，
所以 patch 里用的是绝对路径：

```
/Applications/Pen.app/Contents/Resources/app.asar.unpacked/out/mcp-server-darwin-arm64
```

该二进制通过本机 socket（`~/.pencil/socket/pencil-desktop.sock`）与 Pen 通信，因此
**只有 macOS + Apple silicon 可用**，并且 Pen 装的必须是默认的 `/Applications/Pen.app`。
换机器或换架构需要改 patch 里的这一行。

Pen 关闭时：

- DSH **照常启动**，不会因此中断（`failOnStartupError: false`）；
- `mcp__pen__*` 工具暂时不可用；
- Pen 重新打开后，客户端会自动重连，工具自动出现。

`.pen` 文件是加密的，必须通过这些工具读写，不能用文件工具直接打开。

## 安装

**由用户**在 DSH Desktop Client 或 Web UI 的 **Plugins/插件管理** 界面里选择来源并确认安装。
开发者或 agent 不代替用户在 profile 中安装。

发布后输入 npm 包名（推荐，见下节「更新」）：

```
@skillre/dsh-plugin-pen-mcp@<version>
```

## 更新

**务必用 npm 包名安装。** 只有从 registry 安装的 bundle 才会在详情页出现「版本 / Versions」
区块，可查看更新并一键原地升级；从 `github:`、`git+`、本地目录或 tarball 安装的不会出现该
区块，只能卸载重装。

## 配置

当前没有用户配置。唯一的配置在 `cordis.patch.yml` 的两行里：服务端二进制路径、
`serverName: pen`、`startupTimeoutMs: 30000`，以及 `failOnStartupError: false`。

- `serverName` 决定工具名（`mcp__pen__<tool>`），改它会让历史会话里的工具调用记录失配。
- `startupTimeoutMs` 是**启动 Pen 进程并同步 7 个工具**的预算。Pen 冷启动可能接近这个量级，
  调小会让首次连接更容易超时。
- `maxInstructionBytes` 保持默认：Pen 只发送约 4 KB 指令，远低于 32,768 字节的默认上限。

## 开发

```sh
npm install
npm run check      # typecheck + test + pack
npm pack           # 生成可安装的 tarball
```

本地测试用一次性的隔离 profile，不要装进你自己的 DSH：

```sh
dsh plugin --profile dev-test add ./<package>-<version>.tgz
dsh --profile dev-test --dump-config
```

测完停掉进程、卸载测试 bundle、删除隔离 profile。不要用 `dsh plugin add .` ——
把源码目录交给包管理器会建立符号链接，掩盖插件与宿主之间的 API 漂移。

## 兼容性

| DSH 版本 | 结果 | 日期 |
|---|---|---|
| 0.2.3-alpha.3 | dump-config + bounded startup + 7 个工具注册全部通过 | 2026-12-03 |

`engines.dsh` 只是安装声明，不是兼容性证据。`compatibility.json` 记录实际验证过的证据；
每次发布前必须在真实挂载的隔离 profile 里验证一次，并同时更新两处。

验证方式：把发布包从 registry 装进一次性 `DSH_HOME`，确认 `--dump-config` 组合出
`skillre-pen-mcp` 与 `skillre-pen-mcp-server` 两行，再用真实
`@deepseek-ai/dsh-mcp-client` 加载 patch 里的配置，确认 7 个 `mcp__pen__*` 工具被注册。

## 权限

- **进程**：stdio 启动 Pen 附带的 `mcp-server-darwin-arm64` 子进程。
- **本机 socket**：该子进程连接 `~/.pencil/socket/pencil-desktop.sock` 与 Pen 通信。
- **文件**：通过 Pen 的 `save` 工具写回 `.pen` 文件；插件自身不直接读写用户文件。
- **网络/凭据**：本插件不发起任何外部网络请求，也不需要任何 API Key。

## 卸载

```sh
dsh plugin --profile <name> remove @skillre/dsh-plugin-pen-mcp
```

用户数据不会被删除。回滚时卸载故障版本，再装回一个已验证的版本。

## License

MIT
