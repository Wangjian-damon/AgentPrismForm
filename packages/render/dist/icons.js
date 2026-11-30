"use strict";
// ═══════════════════════════════════════════════════════════════
// 右侧图标映射 — 控件类型 → 图标类型
// ═══════════════════════════════════════════════════════════════
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRightIcon = getRightIcon;
/**
 * 根据控件类型返回右侧应展示的图标类型。
 * null 表示无图标。
 */
function getRightIcon(type) {
    switch (type) {
        case 'select':
        case 'cascader':
            return 'arrow';
        case 'address':
        case 'address5':
        case 'addressPinyin':
            return 'location';
        case 'search':
            return 'search';
        default:
            return null;
    }
}
