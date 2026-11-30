import { type EvaluateExpressionOptions } from './expression';
/**
 * 从形参名数组 + 表达式字符串生成可执行函数
 * 对标原系统的 generateFunctionFromStr
 *
 * @deprecated 新代码请使用 evaluateExpression；AI/不可信路径禁止调用本函数。
 */
export declare function generateFunctionFromStr(args: string[], body: string): (...values: any[]) => any;
/**
 * 根据 injects 对象执行逻辑表达式
 * 对标原系统的 calculateValueFromLogicStr
 *
 * 默认 trust=trusted + dialect=legacy，保持既有运行时兼容。
 * Studio / AI / 不可信预览应显式传入 { trust: 'untrusted' } 或直接调用 evaluateExpression。
 */
export declare function calculateValueFromLogicStr(injects: Record<string, any>, logic: string, options?: EvaluateExpressionOptions): any;
export { evaluateExpression } from './expression';
export type { EvaluateExpressionOptions } from './expression';
/**
 * 字符串字节长度（中文算2字节）
 */
export declare function getByteLen(str: any): number;
/**
 * 深度克隆
 */
export declare function cloneObj<T>(obj: T): T;
/**
 * 判断是否有效值（非 null/undefined，非空数组）
 */
export declare function isValidValue(value: any): boolean;
/**
 * 类型转换 — 对标 adjustValueType
 */
export declare function adjustValueType(value: any, valueType?: string): any;
/**
 * 从树结构中按 code 查找路径
 */
export declare function findNodePath(data: any[], targetCode: string): any[];
