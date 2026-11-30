"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shouldHideLabel = shouldHideLabel;
exports.filterVisibleItems = filterVisibleItems;
// ═══════════════════════════════════════════════════════════════
// 渲染辅助判断
// ═══════════════════════════════════════════════════════════════
/**
 * 是否隐藏左侧标签区域：
 * - task 类型（外跳任务）
 * - agreement 类型（协议勾选）
 * - label 为空
 */
function shouldHideLabel(item) {
    return item.type === 'task' || item.type === 'agreement' || !item.label;
}
/**
 * 过滤可见表单项
 */
function filterVisibleItems(items, fields) {
    return items.filter(item => {
        const field = fields[item.key];
        return !field || field.visible;
    });
}
