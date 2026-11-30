"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveItemConfig = resolveItemConfig;
exports.resolveSchema = resolveSchema;
const icons_1 = require("./icons");
const helpers_1 = require("./helpers");
const render_task_1 = require("@agentprismform/render-task");
/** AI 卡片模式下需要过滤的 item key（合同相关等） */
const AI_CARD_EXCLUDE_KEYS = [/contract/i];
/** 判断某个 FormItem 是否应在 AI 卡片中隐藏 */
function shouldExclude(item) {
    if (item.type === 'agreement')
        return true;
    if ((0, render_task_1.isKnownTaskType)(item.key))
        return true;
    if (AI_CARD_EXCLUDE_KEYS.some(p => p.test(item.key)))
        return true;
    return false;
}
/**
 * 将原始 FormItem 解析为平台无关的渲染配置。
 * 消费方可以直接把 ResolvedFormItem 传给平台控件组件。
 */
function resolveItemConfig(item, fieldState) {
    return {
        key: item.key,
        type: item.type,
        label: item.label || item.key,
        required: item.required === true,
        placeholder: item.placeholder || '',
        disabled: fieldState?.disabled === true,
        visible: fieldState?.visible !== false,
        rightIcon: (0, icons_1.getRightIcon)(item.type),
        hideLabel: (0, helpers_1.shouldHideLabel)(item),
        raw: item,
    };
}
/**
 * 将 FormSchema 的所有 groups 解析为渲染配置。
 * fieldStates 为当前表单字段状态（由 FormCore 管理）。
 */
function resolveSchema(schema, fieldStates, options) {
    const filter = options?.excludeTaskAndAgreement !== false;
    return schema.groups.map((group) => ({
        key: group.key,
        title: group.title,
        items: group.items
            .filter((item) => !filter || !shouldExclude(item))
            .map((item) => resolveItemConfig(item, fieldStates?.[item.key])),
    }));
}
