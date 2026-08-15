import type { Context } from '@deepseek-ai/cordis';
import { type Agent, type ModelSelectionRef } from '@deepseek-ai/dsh-agent';
import { TuiController } from './controller.js';
import { type TerminalIo } from './line-mode.js';
import type { TuiStartupValues } from './startup.js';
export declare const name = "tui-runner";
export declare const inject: string[];
export declare const TERMINAL_COMMANDS: readonly [{
    readonly name: "attach";
    readonly description: "为下一条任务添加图片";
    readonly source: "terminal";
    readonly hint: "<path>";
}, {
    readonly name: "checkpoint";
    readonly description: "创建安全的工作区检查点";
    readonly source: "terminal";
    readonly hint: "[label]";
}, {
    readonly name: "checkpoints";
    readonly description: "查看工作区检查点";
    readonly source: "terminal";
}, {
    readonly name: "config";
    readonly description: "查看当前项目配置";
    readonly source: "terminal";
}, {
    readonly name: "credentials";
    readonly description: "查看或更新凭据引用";
    readonly source: "terminal";
    readonly hint: "<status|set|unset> …";
}, {
    readonly name: "doctor";
    readonly description: "检查模型、凭据和 MCP 状态";
    readonly source: "terminal";
}, {
    readonly name: "exit";
    readonly description: "退出终端会话";
    readonly source: "terminal";
}, {
    readonly name: "export";
    readonly description: "将会话及子会话导出为 ZIP";
    readonly source: "terminal";
    readonly hint: "[path]";
}, {
    readonly name: "help";
    readonly description: "查看全部终端命令";
    readonly source: "terminal";
}, {
    readonly name: "init";
    readonly description: "创建项目配置、策略和 Recipe 示例";
    readonly source: "terminal";
}, {
    readonly name: "job-kill";
    readonly description: "停止后台任务";
    readonly source: "terminal";
    readonly hint: "<job-id>";
}, {
    readonly name: "job-read";
    readonly description: "查看后台任务输出";
    readonly source: "terminal";
    readonly hint: "<job-id>";
}, {
    readonly name: "jobs";
    readonly description: "查看后台任务";
    readonly source: "terminal";
}, {
    readonly name: "map";
    readonly description: "生成或配置仓库地图";
    readonly source: "terminal";
    readonly hint: "[query|inject on|off]";
}, {
    readonly name: "mcp";
    readonly description: "管理、测试或重载 MCP 客户端";
    readonly source: "terminal";
    readonly hint: "[list|add|remove|test|reload] …";
}, {
    readonly name: "model";
    readonly description: "查看或切换当前会话模型";
    readonly source: "terminal";
    readonly hint: "[provider model]";
}, {
    readonly name: "models";
    readonly description: "查看可用的模型提供方和模型";
    readonly source: "terminal";
}, {
    readonly name: "message-feedback";
    readonly description: "查看或更新模型消息反馈";
    readonly source: "terminal";
    readonly hint: "[list|put|delete] …";
}, {
    readonly name: "new";
    readonly description: "创建新的持久化会话";
    readonly source: "terminal";
}, {
    readonly name: "plugins";
    readonly description: "查看已加载的 Harness 插件";
    readonly source: "terminal";
}, {
    readonly name: "policy";
    readonly description: "查看或编辑细粒度审批规则";
    readonly source: "terminal";
    readonly hint: "[default|add|remove] …";
}, {
    readonly name: "preset";
    readonly description: "使用 Agent 预设创建新会话";
    readonly source: "terminal";
    readonly hint: "<preset-id>";
}, {
    readonly name: "presets";
    readonly description: "查看可用的 Agent 预设";
    readonly source: "terminal";
}, {
    readonly name: "rename";
    readonly description: "重命名当前会话";
    readonly source: "terminal";
    readonly hint: "<title>";
}, {
    readonly name: "recipe";
    readonly description: "查看或运行可复用 Recipe";
    readonly source: "terminal";
    readonly hint: "<id> [input]";
}, {
    readonly name: "recipes";
    readonly description: "查看可复用 Recipes";
    readonly source: "terminal";
}, {
    readonly name: "restore";
    readonly description: "恢复检查点并创建新会话";
    readonly source: "terminal";
    readonly hint: "<checkpoint-id>";
}, {
    readonly name: "resume";
    readonly description: "继续持久化会话";
    readonly source: "terminal";
    readonly hint: "<session-id>";
}, {
    readonly name: "sessions";
    readonly description: "查看或全文搜索历史会话";
    readonly source: "terminal";
    readonly hint: "[query]";
}, {
    readonly name: "settings";
    readonly description: "查看或编辑脱敏设置";
    readonly source: "terminal";
    readonly hint: "[show|set|unset] …";
}, {
    readonly name: "skills";
    readonly description: "查看可调用的 Skills";
    readonly source: "terminal";
}, {
    readonly name: "subagents";
    readonly description: "查看子 Agent 提供方";
    readonly source: "terminal";
}, {
    readonly name: "stats";
    readonly description: "查看会话用量和耗时统计";
    readonly source: "terminal";
}, {
    readonly name: "trajectory";
    readonly description: "查看持久化会话执行轨迹";
    readonly source: "terminal";
}, {
    readonly name: "validate";
    readonly description: "运行配置或自动发现的验证";
    readonly source: "terminal";
    readonly hint: "[check …]";
}, {
    readonly name: "workspace";
    readonly description: "在其他工作区中创建会话";
    readonly source: "terminal";
    readonly hint: "<path>";
}];
export declare const internals: {
    createIo(): TerminalIo;
    isInteractive(): boolean;
    runInk(controller: TuiController, startup: TuiStartupValues): Promise<void>;
};
export declare function restoredModelSelection(session: Pick<Agent['session'], 'requestHeader'>, fallback: NonNullable<ModelSelectionRef['current']>): NonNullable<ModelSelectionRef['current']>;
export declare function apply(ctx: Context, config: TuiStartupValues): void;
//# sourceMappingURL=index.d.ts.map