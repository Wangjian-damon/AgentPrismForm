/**
 * 外跳任务与签名路由契约 — 供 Vue / Web / 小程序 TD 壳统一识别。
 *
 * 存量接口下发的外部任务常以 `type: "input" | "slider"` + `props.taskType`
 * 或已知任务字段 key（如 signature / business_agency / taxLink）出现。
 * 必须排除 `address / address5 / addressPinyin` 上附带的 `taskType: "map"` 快捷图标，
 * 避免误拦截地址控件。
 */
import { type ModernLocale } from './i18n';
export interface ResolvedTaskMeta {
    isTask: true;
    taskType: string;
    taskCategory: string;
    label: string;
}
export declare const TASK_TYPE_LABELS: Record<string, string>;
export declare const KNOWN_TASK_KEYS: Set<string>;
/**
 * 判断表单项是否应路由到外跳任务壳。
 * 返回 null 表示按常规 item.type 渲染。
 */
export declare function resolveTaskMeta(item: {
    key?: string;
    type?: string;
    props?: Record<string, any>;
} | null | undefined): ResolvedTaskMeta | null;
export declare function isTaskValueCompleted(field: {
    value?: any;
    showValue?: string;
} | null | undefined): boolean;
export declare function formatTaskStatusText(meta: ResolvedTaskMeta, field: {
    value?: any;
    showValue?: string;
} | null | undefined, locale?: ModernLocale): string;
