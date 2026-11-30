import type { FormSchema } from '@agentprismform/core';
import type { ResolvedFormGroup } from './types';
import { type ResolveOptions } from './resolve';
export interface FormRenderState {
    groups: ResolvedFormGroup[];
}
/**
 * 创建表单渲染状态。
 *
 * 这是一个纯函数,一次性解析 Schema → 渲染配置。
 * 后续 fieldStates 变化时,调用方需自行调用 `update()` 刷新。
 *
 * ## 增量更新优化
 *
 * `update()` 在每次 afterChange 时触发,但并非所有字段变更都需要重新解析 groups:
 *   - resolveSchema 只消费 visible / disabled 两个状态字段
 *   - value / error 的变更不影响 groups 结构
 *   - 联动可能跨 group 影响多个字段,因此不做字段级增量,但做状态级过滤
 *
 * 优化策略:
 *   1. 缓存上次 fieldStates 快照
 *   2. 比较 visible / disabled 是否有变化（浅比较）
 *   3. 如果仅 value / error 变化 → 跳过 resolveSchema（纯计算跳过）
 *   4. 如果 visible / disabled 变化 → 全量 resolve（安全第一,联动跨 group）
 *
 * @param schema - 表单 Schema
 * @param fieldStates - 响应式字段状态对象（由 FormCore 提供）
 * @param options - 解析选项
 * @returns 包含 groups 和 update 的渲染状态
 */
export declare function createFormRenderState(schema: FormSchema, fieldStates?: Record<string, {
    disabled?: boolean;
    visible?: boolean;
}>, options?: ResolveOptions): FormRenderState & {
    update: (fs: typeof fieldStates) => void;
};
