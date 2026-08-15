export interface StdioMcpServer {
    readonly name: string;
    readonly transport: 'stdio';
    readonly command: string;
    readonly args: readonly string[];
}
export interface HttpMcpServer {
    readonly name: string;
    readonly transport: 'streamable-http';
    readonly url: string;
    /** Header name to environment-variable name. Values are never stored here. */
    readonly headers: Readonly<Record<string, string>>;
}
export type ManagedMcpServer = StdioMcpServer | HttpMcpServer;
export interface LoaderEntryLike {
    readonly id: string;
    readonly options: {
        readonly name: string;
        readonly config?: unknown;
    };
    update(options: {
        readonly config?: unknown;
        readonly disabled?: boolean;
    }, create?: boolean, force?: boolean): Promise<void>;
}
export interface LoaderLike {
    readonly store: Readonly<Record<string, LoaderEntryLike>>;
    create(options: {
        readonly name: string;
        readonly config?: unknown;
        readonly disabled?: boolean;
    }): Promise<string>;
    remove(id: string): Promise<void>;
    await(): Promise<void>;
}
export declare class McpManager {
    private readonly loader?;
    readonly profileDirectory: string;
    readonly patchPath: string;
    readonly storePath: string;
    constructor(loader?: LoaderLike | undefined, dshHome?: string);
    list(): Promise<readonly ManagedMcpServer[]>;
    add(server: ManagedMcpServer): Promise<'added' | 'updated'>;
    remove(name: string): Promise<boolean>;
    reload(): Promise<string>;
    test(name: string): Promise<string>;
    private runtimeEntries;
    private persist;
}
export declare function parseHeaderEnv(values: readonly string[]): Readonly<Record<string, string>>;
export declare function formatManagedMcp(servers: readonly ManagedMcpServer[], patchPath: string, storePath: string): string;
//# sourceMappingURL=mcp-manager.d.ts.map