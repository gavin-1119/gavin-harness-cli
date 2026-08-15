# 模型 API 接入

Gavin Code 提供终端产品和 Harness 集成，但不会附带模型账号或 API 额度。目前维护最完整的默认接入方式是
DeepSeek 官方 Provider，对应凭据名称为 `DEEPSEEK_API_KEY`。

不要把 API Key 发到聊天里，也不要把它粘贴进任务、斜杠命令参数、`.env`、Git 文件、截图或 GitHub Issue。
Gavin Code 会从临时环境变量读取 Key，再交给 Harness 凭据服务保存到独立的 `gavin-harness` profile。

## 1. 安装并确认命令可用

在项目仓库中执行：

```bash
npm install --global @deepseek-ai/dsh@0.1.0-rc.6
corepack enable
pnpm install --frozen-lockfile
npm install --global .
gavin-harness --help
```

如果 zsh 仍然提示 `command not found`，执行一次 `rehash`，重新打开终端，再运行 `gavin-harness --help`。如果仍然失败，
按照[故障排查](troubleshooting.md)检查 npm 全局命令目录是否已经加入 `PATH`。

## 2. 安全输入 API Key

### macOS 或 zsh

```zsh
read -s "SOURCE_DEEPSEEK_KEY?请输入 DeepSeek API Key: "
export SOURCE_DEEPSEEK_KEY
echo
gavin-harness
```

### Bash

```bash
read -rsp "请输入 DeepSeek API Key: " SOURCE_DEEPSEEK_KEY
export SOURCE_DEEPSEEK_KEY
printf '\n'
gavin-harness
```

### PowerShell 7.1 及以上版本

```powershell
$env:SOURCE_DEEPSEEK_KEY = Read-Host "请输入 DeepSeek API Key" -MaskInput
gavin-harness
```

临时变量必须和 `gavin-harness` 在同一个终端会话中。上面的输入方式不会显示 Key，也不会把 Key 本身写进命令历史。

## 3. 保存凭据并选择模型

进入 Gavin Code 黑绿界面后执行：

```text
/credentials set DEEPSEEK_API_KEY SOURCE_DEEPSEEK_KEY
/models
/model deepseek-official deepseek-chat
/doctor
```

如果 `/models` 输出的 Provider 或模型标识不同，以它显示的准确名称为准。`/doctor` 应当显示模型元数据和凭据已经就绪；
它只显示是否配置成功，不会显示保存的 Key。

凭据服务会把 Key 保存到独立的 Harness profile。设置成功后可以退出 Gavin Code，并删除临时环境变量：

```zsh
unset SOURCE_DEEPSEEK_KEY
```

PowerShell 使用：

```powershell
Remove-Item Env:SOURCE_DEEPSEEK_KEY
```

以后正常启动通常不需要再次输入 Key，除非 profile 被重置、凭据被删除或你更换了 Provider Key。

## 4. 验证真实模型调用

`/doctor` 通过后，输入一条普通任务：

```text
请总结当前仓库，并指出最重要的三个模块。
```

收到模型回复，才代表 Provider、凭据、网络、API 账号和会话运行时整条链路都正常。`/doctor` 是就绪检查，本身不会向
远程模型发起一次完整对话请求。

## 常见问题

| 现象 | 处理方式 |
| --- | --- |
| `gavin-harness: command not found` | 在仓库中执行 `npm install --global .`，运行 `rehash`，重新打开终端，并确认 npm 全局命令目录已加入 `PATH`。 |
| `/credentials set` 提示找不到来源变量 | 退出程序，在同一个终端设置 `SOURCE_DEEPSEEK_KEY` 后重新启动。 |
| `/doctor` 提示缺少 `DEEPSEEK_API_KEY` | 重新执行凭据保存命令，再运行 `/doctor`。 |
| Provider 或模型不存在 | 运行 `/models`，把显示的准确标识复制到 `/model <provider> <model>`。 |
| 第一次真实请求返回 `401` 或认证失败 | 检查 Key 是否有效、是否属于正确的 DeepSeek 账号、复制时是否带有空格；如有泄露立即轮换。 |
| API 返回 `429` | 检查账号余额、额度、并发数和速率限制，稍后重试。 |

接入 OpenAI 兼容服务、OpenRouter、Gemini 或自托管模型时，不能只替换 `DEEPSEEK_API_KEY`；还需要安装兼容的 Harness
模型 Provider 插件，并添加该 Provider 对应的配置。这部分应和默认 DeepSeek 凭据流程分开处理。

