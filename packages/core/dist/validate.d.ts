import type { FormItem } from './types';
import type { EvaluateExpressionOptions } from './expression';
export interface ValidateInput {
    item: FormItem;
    value: any;
    /** 整个表单数据，供 logic 规则使用 */
    formValues?: Record<string, any>;
    /** 表达式求值策略；默认 trusted/legacy 兼容 */
    expressionOptions?: EvaluateExpressionOptions;
}
export interface ValidateResult {
    /** 阻止提交的错误信息 */
    errMsg: string;
    /** 仅提示但不阻止的警告信息 */
    popMsg: string;
    value: any;
}
/**
 * CollectionValidationIssue（集合校验问题）：
 * 以稳定的列表项字段路径承载集合规则错误；不创建第二套字段状态。
 */
export interface CollectionValidationIssue {
    path: string;
    listKey: string;
    itemIndex: number;
    fieldKey: string;
    message: string;
}
/**
 * isEmptyValue（空值判断）：复用 required（必填）校验当前已有的空值定义。
 * 不把空白字符串扩展为新的空值。
 */
export declare function isEmptyValue(value: any): boolean;
/**
 * validateCollectionRules（校验集合规则）：
 * 只执行当前列表的集合关系；普通字段规则继续由 validateControlValue（控件值校验器）执行。
 */
export declare function validateCollectionRules(item: FormItem, listKey: string, value: unknown, trigger?: 'blur' | 'submit', formValues?: Record<string, unknown>): CollectionValidationIssue[];
/**
 * 执行校验
 */
export declare function validateControlValue(input: ValidateInput): ValidateResult;
