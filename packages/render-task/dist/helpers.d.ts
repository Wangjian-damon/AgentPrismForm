/**
 * Task 分类工具
 * 从 registry 读取 uiCategory，消除硬编码 Set 的冗余
 */
import type { TaskUICategory } from './types';
/**
 * 根据 FormItem 的 props.taskType / props.taskCategory 返回 UI 分类。
 * 用于 TaskControl 选择渲染哪个子组件。
 *
 * 分类逻辑：优先从 taskRegistry 读取 uiCategory；
 * 未命中则根据 taskCategory 回退，最后默认 subForm。
 */
export declare function classifyTask(props: Record<string, any> | null | undefined): TaskUICategory;
/**
 * 检查 key 是否命中 TaskType 枚举值。
 * 命中时返回对应的 UI 分类，供渲染层覆盖控件类型为 task。
 */
export declare function resolveTaskByKey(key: string): TaskUICategory | null;
export declare const TASK_TYPE_LABELS: Record<string, string>;
export declare const TASK_CATEGORY_LABELS: Record<string, string>;
/** 任务完成后将结果写回 FormCore */
export declare function completeTask(formCore: any, key: string, result: any): void;
