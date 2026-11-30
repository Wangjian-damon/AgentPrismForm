/**
 * TaskRenderer — 平台无关的任务执行引擎
 * 对标 docs/form-schema-design.md §3.11
 */
import type { TaskContext, TaskHandler } from './types';
import { getTaskMeta } from './registry';
/** 注入 task 处理函数 */
export declare function setTaskHandlers(handlers: Record<string, TaskHandler>): void;
/** 获取已注册的 task 处理函数 */
export declare function getTaskHandlers(): Record<string, TaskHandler>;
export declare const TaskRenderer: {
    /**
     * 执行一个任务。
     * @param taskType - 任务类型
     * @param ctx - 任务上下文
     * @param resolveFn - 成功回调（写入表单值）
     * @param rejectFn - 失败回调
     * @param navigateFn - 页面跳转函数（平台注入：wx.navigateTo / Taro.navigateTo / router.push）
     * @param showActionSheetFn - ActionSheet 函数（平台注入）
     */
    execute(taskType: string, ctx: TaskContext, resolveFn: (value: any) => void, rejectFn: () => void, navigateFn: (url: string) => void, showActionSheetFn?: (items: Array<{
        label: string;
    }>) => Promise<number>): Promise<void>;
    /**
     * onShow 回调：处理任务返回结果
     * 消费方在页面 onShow 中调用此方法。
     */
    handleCallback(taskType: string, rawData: any, ctx: TaskContext): any;
    /** 获取 registry 元数据 */
    getMeta: typeof getTaskMeta;
};
