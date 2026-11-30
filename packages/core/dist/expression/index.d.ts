import { ConvertResult, EvaluateExpressionOptions, ExpressionClassifyResult } from './types';
export { ExpressionError, DEFAULT_MAX_DEPTH, DEFAULT_MAX_LENGTH, } from './types';
export type { ConvertResult, EvaluateExpressionOptions, ExpressionClassifyKind, ExpressionClassifyResult, ExpressionDialect, ExpressionTrust, } from './types';
export { isSafeV1Expression, parseSafeV1, tokenize } from './safeV1';
/**
 * 统一表达式求值 seam。
 * - untrusted / 默认 AI 路径：仅 safe-v1
 * - trusted + legacy：兼容既有 FormCore 消费者（new Function）
 */
export declare function evaluateExpression(expression: string, context?: Record<string, any>, options?: EvaluateExpressionOptions): any;
export declare function classifyExpression(expression: string): ExpressionClassifyResult;
/**
 * 尝试把简单 DX 风格表达式转为 safe-v1（空白规范化等）。
 * 复杂/危险结构直接失败，不做静默截断。
 */
export declare function tryConvertToSafeV1(expression: string): ConvertResult;
/** 扫描 Schema 中的逻辑表达式并分类（供 DX/AI 导入报告） */
export declare function classifySchemaExpressions(schema: any): Array<{
    path: string;
    expression: string;
    classification: ExpressionClassifyResult;
}>;
