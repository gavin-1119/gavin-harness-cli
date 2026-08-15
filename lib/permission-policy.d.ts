export type PolicyAction = 'allow' | 'ask' | 'deny';
export interface PermissionRule {
    readonly id: string;
    readonly tool: string;
    readonly action: PolicyAction;
    readonly reason?: string;
    readonly description?: string;
}
export interface PermissionPolicyFile {
    readonly version: 1;
    readonly default: PolicyAction;
    readonly rules: readonly PermissionRule[];
}
export interface PolicyDecision {
    readonly action: PolicyAction;
    readonly rule?: PermissionRule;
}
export declare class PermissionPolicyStore {
    readonly projectPath: string;
    readonly globalPath: string;
    constructor(cwd: string, dshHome?: string);
    effective(): Promise<PermissionPolicyFile>;
    decide(toolName: string, reason?: string): Promise<PolicyDecision>;
    setDefault(action: PolicyAction): Promise<PermissionPolicyFile>;
    add(action: PolicyAction, tool: string, reason?: string): Promise<PermissionRule>;
    remove(id: string): Promise<boolean>;
}
export declare function formatPermissionPolicy(policy: PermissionPolicyFile, projectPath: string, globalPath: string): string;
//# sourceMappingURL=permission-policy.d.ts.map