export interface InitResult {
    readonly created: readonly string[];
    readonly existing: readonly string[];
}
export declare function initializeProject(cwd: string): Promise<InitResult>;
//# sourceMappingURL=project-init.d.ts.map