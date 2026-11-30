import type { FormItem } from '@agentprismform/core';
/**
 * 是否隐藏左侧标签区域：
 * - task 类型（外跳任务）
 * - agreement 类型（协议勾选）
 * - label 为空
 */
export declare function shouldHideLabel(item: FormItem): boolean;
/**
 * 过滤可见表单项
 */
export declare function filterVisibleItems(items: FormItem[], fields: Record<string, {
    visible: boolean;
}>): FormItem[];
