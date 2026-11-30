"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaskRenderer = void 0;
exports.setTaskHandlers = setTaskHandlers;
exports.getTaskHandlers = getTaskHandlers;
const registry_1 = require("./registry");
// ═══════════════════════════════════════════════════════════════
// 消费者注入的 handler（由 setTaskHandlers 设置）
// ═══════════════════════════════════════════════════════════════
let _handlers = {};
/** 注入 task 处理函数 */
function setTaskHandlers(handlers) {
    _handlers = { ...handlers };
}
/** 获取已注册的 task 处理函数 */
function getTaskHandlers() {
    return { ..._handlers };
}
/** 获取某个 taskType 的 handler（合并 registry 元数据 + 消费方业务逻辑） */
function getHandler(taskType) {
    const meta = (0, registry_1.getTaskMeta)(taskType);
    if (!meta)
        return null;
    const handler = _handlers[taskType] || {};
    return { meta, handler };
}
// ═══════════════════════════════════════════════════════════════
// TaskRenderer
// ═══════════════════════════════════════════════════════════════
exports.TaskRenderer = {
    /**
     * 执行一个任务。
     * @param taskType - 任务类型
     * @param ctx - 任务上下文
     * @param resolveFn - 成功回调（写入表单值）
     * @param rejectFn - 失败回调
     * @param navigateFn - 页面跳转函数（平台注入：wx.navigateTo / Taro.navigateTo / router.push）
     * @param showActionSheetFn - ActionSheet 函数（平台注入）
     */
    async execute(taskType, ctx, resolveFn, rejectFn, navigateFn, showActionSheetFn) {
        const entry = getHandler(taskType);
        if (!entry) {
            console.error(`[TaskRenderer] Unknown taskType: ${taskType}`);
            rejectFn();
            return;
        }
        const { meta, handler } = entry;
        // 1. guard check
        if (handler.guard) {
            const ok = await handler.guard(ctx);
            if (!ok)
                return;
        }
        // 2. beforeJump → 构建 URL
        let url = meta.page;
        if (handler.beforeJump) {
            try {
                url = (await handler.beforeJump(ctx)) || url;
            }
            catch (e) {
                console.error(`[TaskRenderer] beforeJump error:`, e);
                return;
            }
        }
        // 3. save task
        ctx.saveTask({ type: taskType, resolveFn, rejectFn });
        // 4. execute jump
        await executeJump(meta.jumpMode, url, ctx, handler, navigateFn, showActionSheetFn);
    },
    /**
     * onShow 回调：处理任务返回结果
     * 消费方在页面 onShow 中调用此方法。
     */
    handleCallback(taskType, rawData, ctx) {
        const entry = getHandler(taskType);
        if (!entry)
            return rawData;
        const { handler } = entry;
        if (handler.callback) {
            return handler.callback(rawData, ctx);
        }
        return rawData;
    },
    /** 获取 registry 元数据 */
    getMeta: registry_1.getTaskMeta,
};
// ═══════════════════════════════════════════════════════════════
// executeJump — 根据 jumpMode 执行不同行为
// ═══════════════════════════════════════════════════════════════
async function executeJump(jumpMode, url, ctx, handler, navigateFn, showActionSheetFn) {
    switch (jumpMode) {
        case 'navigate':
        case 'subForm':
        case 'webview':
            if (url)
                navigateFn(url);
            break;
        case 'inline': {
            if (!handler.action) {
                console.warn('[TaskRenderer] inline task missing action handler');
                return;
            }
            const result = await handler.action(ctx);
            ctx.saveTask({ type: 'inline_done', resolveFn: () => { }, rejectFn: () => { } });
            break;
        }
        case 'actionSheet': {
            if (!showActionSheetFn) {
                console.warn('[TaskRenderer] actionSheet not supported on this platform');
                return;
            }
            const meta = (0, registry_1.getTaskMeta)(ctx.key);
            const actions = meta?.actions || [];
            const idx = await showActionSheetFn(actions.map(a => ({ label: a.label })));
            if (idx < 0)
                return;
            const item = actions[idx];
            if (item.type === 'navigate' && item.page) {
                navigateFn(item.page);
            }
            break;
        }
    }
}
