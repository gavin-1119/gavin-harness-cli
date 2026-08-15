export interface CheckpointRecord {
    readonly id: string;
    readonly commit: string;
    readonly createdAt: string;
    readonly cwd: string;
    readonly reason: string;
    readonly sessionId?: string;
}
export interface RestoreResult {
    readonly restored: CheckpointRecord;
    readonly safetyCheckpoint: CheckpointRecord;
}
export declare class CheckpointManager {
    private readonly maxEntries;
    readonly cwd: string;
    readonly root: string;
    private readonly gitDirectory;
    private readonly indexPath;
    constructor(cwd: string, maxEntries?: number, dshHome?: string);
    create(reason: string, sessionId?: string): CheckpointRecord;
    list(): readonly CheckpointRecord[];
    get(id: string): CheckpointRecord | undefined;
    hasChanges(id: string): boolean;
    restore(id: string, sessionId?: string): RestoreResult;
    private ensureStore;
    private git;
    private readIndex;
    private writeIndex;
}
export declare function formatCheckpointList(entries: readonly CheckpointRecord[]): string;
//# sourceMappingURL=checkpoints.d.ts.map