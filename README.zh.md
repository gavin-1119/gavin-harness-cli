# Gavin Code

一个黑色与荧光绿视觉的本地 AI 编程终端，同时也是可以直接放到 GitHub、供别人克隆使用的 Agent 框架。它以官方
[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 为运行内核，在其上提供独立 TUI、
安全检查点、仓库地图、自动验证、细粒度审批策略、MCP 管理、机器可读输出和 YAML Recipes。

> 这是独立社区项目，不是 DeepSeek 官方产品。npm 包名和兼容命令仍保留为 `gavin-harness-cli` / `gavin-harness`。

![Gavin Code 终端界面](docs/assets/terminal.png)

[API 接入](docs/API_SETUP.zh.md) · [命令手册](docs/commands.md) · [配置说明](docs/CONFIGURATION.md) ·
[系统架构](docs/ARCHITECTURE.md) · [安全说明](SECURITY.md) · [UI 改造](UI_DESIGN.md)

## 它现在已经具备什么

- Ink 交互式终端界面、可搜索 `/` 命令菜单、流式回复和工具执行记录。
- DeepSeek Harness 的会话、模型、凭据、审批、提问、Skills、子代理、后台任务和工作流。
- 修改前自动建立 Shadow Git 检查点，`/restore` 前再创建安全快照。
- 按查询排序的文件/符号仓库地图，并限制注入上下文的体积。
- 自动发现或手动配置 lint、typecheck、test，失败后可交给 Agent 修复并复验。
- 项目级和全局 `allow / ask / deny` 审批规则。
- 在终端内添加、更新、删除、测试、重载 stdio 和 Streamable HTTP MCP。
- `--json` 单结果和 `--jsonl` 事件流，适合脚本、CI 和其他产品调用。
- 内置、全局、项目三级 YAML Recipes，可组合多个 Agent 步骤和验证步骤。
- 品牌、主题、UI、控制器和功能模块分层，方便你后面设计完全不同的新 UI。

## 环境要求

- Node.js `22.13.0` 或更高版本
- Git
- 源码开发使用 pnpm
- `@deepseek-ai/dsh >=0.1.0-rc.6 <0.2.0`
- 一个可用模型凭据；默认 DeepSeek 模型通常需要 `DEEPSEEK_API_KEY`

## 从 GitHub 仓库安装

```bash
npm install --global @deepseek-ai/dsh@0.1.0-rc.6
corepack enable
git clone https://github.com/gavin-1119/gavin-harness-cli.git
cd gavin-harness-cli
pnpm install --frozen-lockfile
pnpm verify
npm install --global .
gavin-harness doctor
gavin-harness
```

以后发布到 npm 后，普通用户可以直接：

```bash
npm install --global gavin-harness-cli
gavin-harness
```

也可以直接安装 GitHub 当前版本：

```bash
npm install --global github:gavin-1119/gavin-harness-cli
```

第一次启动会自动创建独立的 `gavin-harness` DSH profile，并安装本框架和 MCP 客户端运行依赖；它不会修改
`dsh web` 使用的默认 profile。

## 配置模型能力

安装成功不等于已经有模型能力。模型调用仍需要有效 API Key。不要把 Key 粘贴进任务或斜杠命令；在 macOS/zsh
中使用隐藏输入，再从同一个终端启动 Gavin Code：

```zsh
read -s "SOURCE_DEEPSEEK_KEY?请输入 DeepSeek API Key: "
export SOURCE_DEEPSEEK_KEY
echo
gavin-harness
```

进入终端后执行：

```text
/credentials set DEEPSEEK_API_KEY SOURCE_DEEPSEEK_KEY
/models
/model deepseek-official deepseek-chat
/doctor
```

如果 `/models` 显示的标识不同，以它的准确输出为准。`/doctor` 通过后，再发送一条普通任务验证真实远程请求。
`/doctor` 和 `/credentials status` 都不会显示密钥内容。

Bash、PowerShell、环境变量清理和常见报错处理见[完整 API 接入说明](docs/API_SETUP.zh.md)。

## 在一个项目里开始使用

先 `cd` 到目标仓库再启动：

```bash
cd your-project
gavin-harness
```

进入终端后：

```text
/init
/config
/policy list
/recipes
/map
```

`/init` 会创建：

```text
.gavin-harness/
├── config.json          检查点、仓库地图和验证策略
├── permissions.json     项目审批规则
└── recipes/
    └── review.yaml      项目级示例工作流
```

已有文件不会被覆盖。希望团队共享时可以提交 `.gavin-harness`；只供自己使用时把它加入 `.gitignore`。

## 关键安全链路

- Agent 第一次准备执行工具时，会先在项目外创建 Shadow Git 检查点。
- `/checkpoint [说明]` 可手动保存；`/checkpoints` 查看；`/restore <id>` 恢复。
- 恢复前会再保存一次当前状态，因此误恢复也能找回来。
- `.env`、私钥、`node_modules`、构建产物等默认不进入检查点。
- 审批策略只作用于 Harness 实际发出的 approval 请求；不会让本来不触发审批的工具突然进入审批流程。

详细边界见 [docs/CHECKPOINTS.md](docs/CHECKPOINTS.md) 和
[docs/PERMISSIONS.md](docs/PERMISSIONS.md)。

## MCP 示例

```text
/mcp add filesystem stdio npx -y @modelcontextprotocol/server-filesystem .
/mcp test filesystem
/mcp list
/mcp remove filesystem
```

HTTP MCP 的 Header 只保存环境变量名，不保存密钥值：

```bash
export MCP_TOKEN="secret"
```

```text
/mcp add internal http https://example.com/mcp Authorization=MCP_TOKEN
```

完整说明见 [docs/MCP.md](docs/MCP.md)。

## 自动化调用

```bash
gavin-harness --json "总结这个仓库"
gavin-harness --jsonl "检查发布准备情况"
```

- `--json`：stdout 只输出一个 JSON 结果。
- `--jsonl`：逐行输出 phase、transcript 和最终 result 事件。
- 退出码 `0` 表示成功，`1` 表示模型或运行时失败，`2` 表示自动化参数错误。

见 [docs/AUTOMATION.md](docs/AUTOMATION.md)。

## 自己设计一个新 UI

可以，而且这正是当前分层的目的：

- `src/brand.ts`：名称、标识、文案和颜色 Token。
- `src/components/`：欢迎区、输入框、状态栏、菜单、对话记录、审批面板。
- `src/controller.ts`：把 Harness 会话状态转换成 UI 快照。
- `src/index.ts`：命令和 Harness 服务接入。
- `src/checkpoints.ts`、`repo-map.ts`、`validation.ts` 等：与 UI 无关的框架能力。

你可以只替换 React/Ink UI，也可以基于导出的核心模块再做桌面或网页外壳。改造入口见
[UI_DESIGN.md](UI_DESIGN.md) 和 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。

## 开发和验收

```bash
pnpm install --frozen-lockfile
pnpm verify
pnpm pack
```

`pnpm verify` 会依次执行类型检查、lint、隐私扫描、全部测试和正式构建。GitHub Actions 在 Linux、macOS、
Windows 的 Node 22.13 环境重复这套验证，并保存打包产物。

## 文档导航

- [完整命令](docs/commands.md)
- [项目配置](docs/CONFIGURATION.md)
- [检查点与恢复](docs/CHECKPOINTS.md)
- [权限策略](docs/PERMISSIONS.md)
- [MCP 管理](docs/MCP.md)
- [Recipes](docs/RECIPES.md)
- [JSON / JSONL 自动化](docs/AUTOMATION.md)
- [架构与扩展](docs/ARCHITECTURE.md)
- [排错](docs/troubleshooting.md)
- [发布 GitHub / npm](docs/RELEASE.md)
- [竞品研究与已落地路线](docs/OPEN_SOURCE_REVIEW.md)

## 来源与许可证

本项目基于 [Richard-Yang0130/deepseek-harness-cli](https://github.com/Richard-Yang0130/deepseek-harness-cli)
修改，保留 MIT 许可证与原版权说明。上游文档快照在 [docs/upstream](docs/upstream/UPSTREAM.md)，详细归属见
[NOTICE.md](NOTICE.md)。MIT 允许使用、修改、发布和商业化，但衍生发布必须保留许可证和版权声明。
