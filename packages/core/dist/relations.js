"use strict";
// ═══════════════════════════════════════════════════════════════
// 联动引擎 — 对标 legacy-form-core dealWithRelatedControls
// ═══════════════════════════════════════════════════════════════
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveRelations = resolveRelations;
exports.resolveRelationChain = resolveRelationChain;
const utils_1 = require("./utils");
function normalizeRelationLogic(logic, expressionOptions) {
    const isSafe = expressionOptions?.dialect === 'safe-v1' || expressionOptions?.trust === 'untrusted';
    if (!isSafe)
        return logic;
    // Safe-v1 forbids assignment, so strip the legacy FormSchema output prefix `value = <expr>`
    // and evaluate only the pure RHS expression strictly inside safe-v1.
    return logic.replace(/^\s*value\s*=\s*(?!=)/, '');
}
/**
 * 处理联动：给定一个字段变更，计算所有受影响的目标字段
 */
function resolveRelations(input) {
    const { sourceKey, value, formSnapshot, relations, expressionOptions } = input;
    const results = [];
    for (const rel of relations) {
        if (rel.type === 'remote')
            continue; // P2: remote 联动暂不处理
        const target = rel.target;
        if (!target || target === sourceKey)
            continue; // 防自引用
        // 构建 injects 上下文
        const targetSnapshot = formSnapshot[target] || { value: undefined, visible: true, disabled: false };
        const injects = {
            ...buildFormInject(formSnapshot),
            value,
            [sourceKey]: value,
            target: targetSnapshot.value,
        };
        // effect=value: 计算新值
        if (rel.effect === 'value') {
            if (rel.logic) {
                try {
                    const newVal = (0, utils_1.calculateValueFromLogicStr)(injects, normalizeRelationLogic(rel.logic, expressionOptions), expressionOptions);
                    if (newVal !== undefined) {
                        results.push({ target, effect: 'value', newValue: newVal });
                    }
                }
                catch { /* ignore */ }
            }
        }
        // effect=visible: 计算可见性
        if (rel.effect === 'visible') {
            if (rel.logic) {
                try {
                    const newVisible = (0, utils_1.calculateValueFromLogicStr)(injects, normalizeRelationLogic(rel.logic, expressionOptions), expressionOptions);
                    if (typeof newVisible === 'boolean') {
                        results.push({ target, effect: 'visible', newValue: newVisible });
                    }
                }
                catch { /* ignore */ }
            }
        }
        // effect=disabled: 计算禁用态
        if (rel.effect === 'disabled') {
            if (rel.logic) {
                try {
                    const newDisabled = (0, utils_1.calculateValueFromLogicStr)(injects, normalizeRelationLogic(rel.logic, expressionOptions), expressionOptions);
                    if (typeof newDisabled === 'boolean') {
                        results.push({ target, effect: 'disabled', newValue: newDisabled });
                    }
                }
                catch { /* ignore */ }
            }
        }
    }
    return results;
}
/**
 * 从 formSnapshot 构建注入上下文 { key1: value1, key2: value2, ... }
 */
function buildFormInject(snapshot) {
    const injects = {};
    for (const key of Object.keys(snapshot)) {
        const s = snapshot[key];
        injects[key] = s.value;
    }
    return injects;
}
/**
 * 获取需要级联处理的所有字段（B 变了影响 C，C 变了影响 D...）
 * 返回按拓扑排序的目标字段列表
 */
function resolveRelationChain(sourceKey, value, allRelations, formSnapshot, expressionOptions) {
    const allEffects = [];
    const visited = new Set();
    // 广度优先
    let queue = [{ key: sourceKey, value }];
    while (queue.length > 0) {
        const next = [];
        for (const item of queue) {
            const rels = allRelations[item.key] || [];
            const effects = resolveRelations({
                sourceKey: item.key,
                value: item.value,
                formSnapshot,
                relations: rels,
                expressionOptions,
            });
            for (const effect of effects) {
                // 去重
                const dedupKey = `${effect.target}.${effect.effect}`;
                if (visited.has(dedupKey))
                    continue;
                visited.add(dedupKey);
                allEffects.push(effect);
                // value 变更可能触发下一级联动
                if (effect.effect === 'value') {
                    next.push({ key: effect.target, value: effect.newValue });
                }
            }
        }
        queue = next;
    }
    return allEffects;
}
