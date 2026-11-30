/**
 * Task 注册表 — 23 种 taskType 的元数据
 * 对标 docs/form-schema-design.md §3.10.4
 */
import type { TaskHandlerMeta } from './types';
export declare const SUB_FORM_PAGE = "/pages/dynamic-form/sub-form";
export declare const WEBVIEW_PAGE = "/packageSub/pages/web/web";
export declare const taskRegistry: Record<string, TaskHandlerMeta>;
/** 获取指定 taskType 的元数据 */
export declare function getTaskMeta(taskType: string): TaskHandlerMeta | undefined;
/** 判断是否为已知的 taskType */
export declare function isKnownTaskType(taskType: string): boolean;
