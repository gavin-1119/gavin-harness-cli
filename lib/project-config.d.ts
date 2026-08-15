export interface ValidationCheckConfig {
    readonly name: string;
    readonly command: string;
    readonly timeoutMs?: number;
}
export interface HarnessProjectConfig {
    readonly version: 1;
    readonly checkpoints: {
        readonly enabled: boolean;
        readonly maxEntries: number;
    };
    readonly repoMap: {
        readonly autoInject: boolean;
        readonly maxChars: number;
    };
    readonly validation: {
        readonly afterTurn: boolean;
        readonly autoRepair: boolean;
        readonly checks: readonly ValidationCheckConfig[];
    };
}
export declare const DEFAULT_PROJECT_CONFIG: HarnessProjectConfig;
export declare function projectStateDirectory(cwd: string): string;
export declare function projectConfigPath(cwd: string): string;
export declare function normalizeProjectConfig(value: unknown): HarnessProjectConfig;
export declare function loadProjectConfig(cwd: string): Promise<HarnessProjectConfig>;
export declare function writeProjectConfig(cwd: string, config: HarnessProjectConfig): Promise<void>;
export declare function updateProjectConfig(cwd: string, update: (current: HarnessProjectConfig) => HarnessProjectConfig): Promise<HarnessProjectConfig>;
//# sourceMappingURL=project-config.d.ts.map