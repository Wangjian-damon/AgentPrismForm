export type ExpressionDialect = 'safe-v1' | 'legacy';
export type ExpressionTrust = 'trusted' | 'untrusted';
export type ExpressionClassifyKind = 'safe-v1' | 'legacy/untrusted' | 'legacy/convertible';
export interface EvaluateExpressionOptions {
    dialect?: ExpressionDialect;
    trust?: ExpressionTrust;
    maxLength?: number;
    maxDepth?: number;
}
export interface ExpressionClassifyResult {
    kind: ExpressionClassifyKind;
    convertible: boolean;
    reason?: string;
    safeExpression?: string;
}
export type ConvertResult = {
    ok: true;
    expression: string;
} | {
    ok: false;
    reason: string;
};
export declare class ExpressionError extends Error {
    code: string;
    constructor(code: string, message: string);
}
export declare const DEFAULT_MAX_LENGTH = 512;
export declare const DEFAULT_MAX_DEPTH = 32;
