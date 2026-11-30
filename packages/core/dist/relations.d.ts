import type { FieldRelation } from './types';
import type { EvaluateExpressionOptions } from './expression';
export interface RelationInput {
    /** 当前字段 key */
    sourceKey: string;
    /** 当前字段的值 */
    value: any;
    /** 所有字段的状态快照 */
    formSnapshot: Record<string, {
        value: any;
        visible: boolean;
        disabled: boolean;
    }>;
    /** 联动配置列表 */
    relations: FieldRelation[];
    /** 表达式求值策略；默认 trusted/legacy 兼容 */
    expressionOptions?: EvaluateExpressionOptions;
}
export interface RelationEffect {
    /** 目标字段 key */
    target: string;
    /** 影响的属性 */
    effect: 'value' | 'visible' | 'disabled';
    /** 新值 */
    newValue: any;
}
/**
 * 处理联动：给定一个字段变更，计算所有受影响的目标字段
 */
export declare function resolveRelations(input: RelationInput): RelationEffect[];
/**
 * 获取需要级联处理的所有字段（B 变了影响 C，C 变了影响 D...）
 * 返回按拓扑排序的目标字段列表
 */
export declare function resolveRelationChain(sourceKey: string, value: any, allRelations: Record<string, FieldRelation[]>, formSnapshot: Record<string, {
    value: any;
    visible: boolean;
    disabled: boolean;
}>, expressionOptions?: EvaluateExpressionOptions): RelationEffect[];
