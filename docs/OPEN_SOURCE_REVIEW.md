# 开源 Agent CLI 对比与借鉴清单

更新时间：2026-08-15

这份对比的目标不是把五个项目混成一个大杂烩，而是找出 Gavin Harness 最值得补的产品能力。当前代码仍以
DeepSeek Harness 的公开服务为底座；下列项目只用于功能设计与实现思路研究。真正复制代码前必须单独核对
目标文件的许可证、版权声明和依赖兼容性。

## 五个直接参考对象

| 项目 | 定位与核心能力 | 成本模式 | 强项 | 相对短板 | 我们应借鉴 |
|---|---|---|---|---|---|
| [OpenAI Codex CLI](https://learn.chatgpt.com/docs/codex/cli) | 本地编码 Agent；包含权限、沙箱、审批、项目指令、子代理、MCP、非交互执行和 SDK/App Server 等扩展面 | 客户端与模型访问分离，实际推理成本取决于 ChatGPT 方案或 API 用量 | 安全边界、自动化接口和产品化完成度高 | 完整云端协作体系不是当前项目一阶段能复制的 | 权限解释、MCP 管理、稳定 JSON/流式输出、脚本化退出码 |
| [Gemini CLI](https://github.com/google-gemini/gemini-cli) | 交互与非交互终端 Agent；支持会话恢复、Skills、Agents、Extensions 与 MCP 管理 | 客户端开源，模型额度或 API 成本随 Google 登录/API/Vertex 路径变化 | 修改前检查点与 `/restore` 非常实用；扩展重载体验清晰 | 功能面较大，照搬会把当前小项目迅速复杂化 | 文件修改前快照、恢复入口、MCP add/remove/reload |
| [OpenCode](https://opencode.ai/docs/) | 多模型 TUI/桌面/IDE Agent；Build、Plan 和子代理体系，工具权限可细分 | 客户端开源，模型由用户选择并承担对应成本 | 多 Provider、模式切换、细粒度 allow/ask/deny | 配置与产品面很宽，底层架构不同 | 面向命令/路径的权限规则、只读分析模式、Provider 就绪页 |
| [Aider](https://aider.chat/docs/) | 专注 Git 仓库的终端结对编程；code/ask/architect 模式、repo map、自动 lint/test | 客户端开源，通常由用户提供模型凭据 | 代码上下文选择、改后验证和 Git 工作流成熟 | 通用工作流、MCP、复杂 Agent 编排不是主要定位 | repo map、自动验证闭环、问答/执行分离 |
| [goose](https://github.com/aaif-goose/goose) | 本地通用 Agent，覆盖 CLI、桌面和 API；多 Provider、MCP Extensions、Recipes 与子代理 | 客户端开源，推理成本跟随所选 Provider 或订阅 | YAML Recipes 易分享，扩展和多模型覆盖广 | 产品范围很大，直接复制核心会显著提高维护成本 | 可复用任务配方、配置向导、Provider/MCP 状态页 |

## 有依据的关键差距

- Gemini CLI 会在 AI 文件修改前保存项目、会话和工具调用快照，并用 `/restore` 恢复。这比只依赖用户项目的
  Git 更稳健，适合列为下一阶段安全能力。来源：[Checkpointing](https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/checkpointing.md)。
- Aider 的 repo map 只把全仓库最相关的符号放入有限 token 预算；并能在每次修改后自动 lint/test、把失败
  反馈给模型修复。来源：[Repository map](https://aider.chat/docs/repomap.html)、[Linting and testing](https://aider.chat/docs/usage/lint-test.html)。
- OpenCode 把权限统一为 `allow`、`ask`、`deny`，还能针对工具、命令和路径写规则；Plan Agent 默认限制写文件
  和 shell。来源：[Permissions](https://opencode.ai/docs/permissions/)、[Agents](https://opencode.ai/docs/agents/)。
- Codex 把本地权限/沙箱、MCP、项目指令、子代理和非交互开发接口分成清晰的产品边界。来源：
  [Security](https://learn.chatgpt.com/docs/security)、[MCP](https://learn.chatgpt.com/docs/extend/mcp?surface=cli)、
  [Developer commands](https://learn.chatgpt.com/docs/developer-commands?surface=cli)。
- goose 明确把定制分成配置、Extension 和深度改核心三档，并用 Recipes 承担可复用工作流；这很适合我们
  控制改造成本。来源：[Custom distributions](https://github.com/aaif-goose/goose/blob/main/CUSTOM_DISTROS.md)。

## Gavin Harness 当前状态

| 维度 | 状态 | 说明 |
|---|---|---|
| 可替换 UI | 已有 | 品牌、颜色、标识和主要 Ink 组件已隔离 |
| 会话与恢复 | 已有 | 新建、搜索、恢复、改名、导出 |
| 模型与凭据 | 可用 | 有切换和安全凭据服务；启动缺失提示与 `/doctor` 能定位未配置状态 |
| 权限与审批 | 已有 | 复用 Harness permission preset 和审批面板 |
| Skills / 子代理 | 已有 | 能发现 Skills、列出 Provider 和子会话；交互深度仍可加强 |
| MCP | 已有 | `/mcp add/remove/test/reload` 管理 stdio 和 HTTP 客户端，密钥值不写入配置 |
| 安全回滚 | 已有 | 独立 Shadow Git 检查点、自动首工具快照、恢复前安全快照和新会话恢复 |
| 仓库理解 | 已有 | 有文件/符号提取、查询排序、体积预算和可选首轮注入的 repo map |
| 自动验证 | 已有 | 可检测或配置 lint/typecheck/test，支持改后运行、一次自动修复和复验 |
| 非交互自动化 | 已有 | `--json` / JSONL 事件流、结果对象和 0/1/2 退出码契约 |
| 多 Provider 引导 | 缺失 | 底层可扩展，终端没有统一 Provider 配置向导 |
| Recipes | 已有 | 内置/全局/项目三级 YAML Recipes，支持多步骤 prompt 和验证门禁 |

## 优先路线图

### P0：0.2.0 已完成

- 原样归档上游 README、中英文说明、变更史、命令、排错、截图与设计/实施文档。
- 启动时检查当前 DeepSeek 官方模型所需凭据，缺失时直接显示原因。
- 新增终端内 `/doctor`，同时核对模型、凭据和 MCP 客户端数量，并给出可执行修复命令。
- 新增 `/mcp`，显示实际配置路径及已加载客户端状态，不虚报服务器健康或工具发现结果。

### P1：0.3.0 已完成

1. **MCP 管理**：`/mcp add|remove|test|reload` 已使用结构化 sidecar，并保留手写 profile patch。
2. **安全检查点**：首个工具调用前建立外部快照；`/restore` 先建安全快照并切换到新会话。
3. **自动验证策略**：项目级配置 lint、typecheck、test；失败结果可回灌 Agent，并只自动修复一轮。
4. **机器可读模式**：`--json` / JSONL 事件流、确定退出码和最终结果对象已接入实际 profile。
5. **项目初始化**：`/init` 非破坏性生成版本化配置、权限策略和项目 Recipe。

### P2：0.3.0 已完成的基础能力

1. **repo map**：已提取文件和常见语言符号，在字符预算内按查询选择相关上下文；引用图仍是后续增强。
2. **Recipe 层**：已有可预览、可覆盖、可分享的 YAML 任务模板和验证门禁。
3. **细粒度权限**：已有全局/项目规则、通配符和 `allow/ask/deny`；受 Harness approval 事件字段限制。
4. **公开框架交付**：已有模块导出、完整示例、跨平台 CI、打包和发布说明。

### 下一阶段候选项（尚未实现）

1. **凭据向导**：`/setup` 逐步选择 Provider、模型和凭据来源；继续坚持不回显密钥。
2. **交互模式**：把“只问不改”“先计划”“直接执行”做成明确 UI 状态。
3. **运行可观测性**：子代理树、工具耗时、token/成本、MCP 工具目录和失败原因专门面板。
4. **附件体验**：支持的终端内预览图片，其他终端保留尺寸、格式和路径摘要。
5. **repo map 引用图**：在现有符号排序基础上增加语言服务器或语法树引用关系。

### P3：验证需求后再做

- 桌面端或网页端、插件市场、云端任务同步、多 worktree 并行、团队策略中心。
- 这些能力有价值，但会把项目从“可改 UI 的本地 Harness 终端”推向完整平台，维护成本会跳一个数量级。

## 不建议直接抄的部分

- 不复制任何项目的品牌、图标、截图、产品文案或未核对许可证的源文件。
- 不重复实现 DeepSeek Harness 已经提供的 Agent、会话、审批、工具和 Workflow 内核。
- 不在第一阶段引入桌面端、云端编排和扩展市场；先稳定凭据、MCP、回滚、验证四条现有主链路。
- 不把“插件已加载”表述成“MCP 服务器健康”，也不把“模型已选择”表述成“模型已可调用”。
