import type { TuiControllerPort } from './controller.js';
import type { TerminalIo } from './line-mode.js';
import type { TuiStartupValues } from './startup.js';
export interface MachineResult {
    readonly ok: boolean;
    readonly sessionId?: string;
    readonly cwd: string;
    readonly provider?: string;
    readonly model?: string;
    readonly result?: string;
    readonly deliverables: readonly string[];
    readonly notice?: string;
    readonly error?: string;
}
export declare function runMachineMode(controller: TuiControllerPort, io: TerminalIo, startup: TuiStartupValues): Promise<number>;
//# sourceMappingURL=machine-mode.d.ts.map