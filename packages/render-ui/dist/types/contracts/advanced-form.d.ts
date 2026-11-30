/**
 * 阶段二（P2）跨端高阶表单契约（零框架依赖）：
 * 1. 异步校验防竞态守卫（Async Validation Race Guard）
 * 2. 可重复列表（list）子项级深度校验 + 唯一性校验（对齐 GJ-003）
 * 3. 声明式派生数值汇总计算（Computed / Derived Summary）
 */
import { type ModernLocale } from './i18n';
export interface AsyncValidationGuard {
    /** 执行一次字段级异步校验；若期间有更新的请求触发，则旧结果返回 stale=true */
    run<T>(fieldKey: string, task: () => Promise<T>): Promise<{
        stale: boolean;
        seq: number;
        value?: T;
        error?: unknown;
    }>;
    /** 取消某字段当前进行中的异步校验结果 */
    invalidate(fieldKey: string): void;
    /** 查询某字段是否正在异步校验中 */
    isValidating(fieldKey: string): boolean;
    /** 查询当前进行中校验的所有字段 key */
    getValidatingKeys(): string[];
}
export declare function createAsyncValidationGuard(): AsyncValidationGuard;
export interface ListSubItemLike {
    key: string;
    type?: string;
    label?: string;
    required?: boolean;
    rules?: Array<{
        type?: string;
        regex?: string;
        message?: string;
    }>;
}
export interface ListItemLike {
    key: string;
    label?: string;
    subItems?: ListSubItemLike[];
    listMeta?: {
        minItems?: number;
        maxItems?: number;
        uniqueKeys?: string[];
    };
    props?: {
        subItems?: ListSubItemLike[];
        listMeta?: {
            minItems?: number;
            maxItems?: number;
            uniqueKeys?: string[];
        };
    };
}
export interface ListValidationResult {
    valid: boolean;
    listError: string;
    /** rowErrors[rowIdx][subKey] = 错误提示文本 */
    rowErrors: Record<number, Record<string, string>>;
    firstErrorPath: {
        rowIndex: number;
        subKey: string;
    } | null;
}
/**
 * 可重复 list 深度校验：
 * - minItems / maxItems 条数校验
 * - 每行 subItems 必填与正则校验
 * - 唯一性校验（显式 listMeta.uniqueKeys 或自动检测重复手机号/证件号）
 */
export declare function validateListSubItems(item: ListItemLike, rows: Array<Record<string, any>> | unknown, locale?: ModernLocale): ListValidationResult;
export interface DerivedSummarySpec {
    id: string;
    label: string;
    op: 'sum' | 'avg' | 'ratio' | 'listSum';
    /** 参与计算的字段 key 列表（ratio 时取 [分子, 分母]；listSum 时取 [listKey, subKey]） */
    keys: string[];
    unit?: string;
    precision?: number;
}
export interface DerivedSummaryItem {
    id: string;
    label: string;
    value: number | null;
    formatted: string;
}
/**
 * 声明式派生数值汇总（支持跨字段求和、均值、比率与可重复 list 列汇总）。
 */
export declare function evaluateDerivedSummaries(specs: DerivedSummarySpec[], fields: Record<string, {
    value?: unknown;
    visible?: boolean;
} | undefined>): DerivedSummaryItem[];
