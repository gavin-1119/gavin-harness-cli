import type { ValidationCheckConfig } from './project-config.js';
export interface ValidationResult {
    readonly name: string;
    readonly command: string;
    readonly ok: boolean;
    readonly exitCode: number | null;
    readonly durationMs: number;
    readonly output: string;
    readonly timedOut: boolean;
}
export declare function detectValidationChecks(cwd: string): Promise<readonly ValidationCheckConfig[]>;
export declare function runValidationCheck(cwd: string, check: ValidationCheckConfig): Promise<ValidationResult>;
export declare function runValidation(cwd: string, configured: readonly ValidationCheckConfig[], requested?: readonly string[]): Promise<readonly ValidationResult[]>;
export declare function formatValidationResults(results: readonly ValidationResult[]): string;
//# sourceMappingURL=validation.d.ts.map