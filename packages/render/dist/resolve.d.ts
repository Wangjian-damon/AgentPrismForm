import type { FormItem, FormSchema } from '@agentprismform/core';
import type { ResolvedFormItem, ResolvedFormGroup } from './types';
/** resolveSchema 可选参数 */
export interface ResolveOptions {
    /** 是否排除 task + agreement + 合同相关字段（AI 卡片模式默认开启，全量表单关闭） */
    excludeTaskAndAgreement?: boolean;
}
/**
 * 将原始 FormItem 解析为平台无关的渲染配置。
 * 消费方可以直接把 ResolvedFormItem 传给平台控件组件。
 */
export declare function resolveItemConfig(item: FormItem, fieldState?: {
    disabled?: boolean;
    visible?: boolean;
}): ResolvedFormItem;
/**
 * 将 FormSchema 的所有 groups 解析为渲染配置。
 * fieldStates 为当前表单字段状态（由 FormCore 管理）。
 */
export declare function resolveSchema(schema: FormSchema, fieldStates?: Record<string, {
    disabled?: boolean;
    visible?: boolean;
}>, options?: ResolveOptions): ResolvedFormGroup[];
