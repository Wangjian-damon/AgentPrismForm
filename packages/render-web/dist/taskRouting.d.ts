/**
 * React Web 外跳任务与签名识别器（与 form-render-ui task-routing 对齐）。
 * 排除 address / address5 / addressPinyin 上附带的 map 快捷图标。
 */
export interface WebTaskMeta {
    isTask: true;
    taskType: string;
    taskCategory: string;
    label: string;
}
export declare const WEB_TASK_TYPE_LABELS: Record<string, string>;
export declare function resolveWebTaskMeta(item: {
    key?: string;
    type?: string;
    props?: Record<string, any>;
} | null | undefined): WebTaskMeta | null;
export declare function isWebTaskCompleted(field?: {
    value?: any;
    showValue?: string;
}): boolean;
export declare function formatWebTaskStatusText(meta: WebTaskMeta, field?: {
    value?: any;
    showValue?: string;
}): string;
