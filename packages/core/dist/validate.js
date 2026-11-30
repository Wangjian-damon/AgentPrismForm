"use strict";
// ═══════════════════════════════════════════════════════════════
// 校验引擎 — 对标 legacy-form-core validateControlValue
// ═══════════════════════════════════════════════════════════════
Object.defineProperty(exports, "__esModule", { value: true });
exports.isEmptyValue = isEmptyValue;
exports.validateCollectionRules = validateCollectionRules;
exports.validateControlValue = validateControlValue;
const utils_1 = require("./utils");
/**
 * isEmptyValue（空值判断）：复用 required（必填）校验当前已有的空值定义。
 * 不把空白字符串扩展为新的空值。
 */
function isEmptyValue(value) {
    return (value === undefined ||
        value === null ||
        (typeof value === 'string' && value === '') ||
        (Array.isArray(value) && value.length === 0));
}
function isCollectionRule(rule) {
    return rule.type === 'collection' && rule.collectionType === 'unique-within-items';
}
function isRepeatableRelationRule(rule) {
    return (rule.type === 'logic' &&
        (rule.repeatableRelation?.type === 'not-equal' ||
            rule.repeatableRelation?.type === 'unique-within-items'));
}
function collectionValueKey(value) {
    if (typeof value === 'number' && Number.isNaN(value))
        return 'number:NaN';
    try {
        return `${typeof value}:${JSON.stringify(value)}`;
    }
    catch {
        return `${typeof value}:${String(value)}`;
    }
}
/**
 * validateCollectionRules（校验集合规则）：
 * 只执行当前列表的集合关系；普通字段规则继续由 validateControlValue（控件值校验器）执行。
 */
function validateCollectionRules(item, listKey, value, trigger = 'submit', formValues = {}) {
    if (item.type !== 'list' || !Array.isArray(value))
        return [];
    const rules = (item.rules ?? []).filter((rule) => isCollectionRule(rule) && (trigger === 'submit' || rule.trigger !== 'submit'));
    const issues = [];
    for (const rule of rules) {
        const target = item.subItems?.find((subItem) => subItem.key === rule.fieldKey);
        if (!target)
            continue;
        const groups = new Map();
        value.forEach((entry, itemIndex) => {
            if (!entry || typeof entry !== 'object' || Array.isArray(entry))
                return;
            const fieldValue = entry[rule.fieldKey];
            // Empty values（空值）不参与唯一性比较；required（必填）由字段规则独立负责。
            if (isEmptyValue(fieldValue))
                return;
            if (target.required === false && rule.includeOptionalFields === false)
                return;
            if (target.visible === false && rule.includeHiddenFields !== true)
                return;
            const key = collectionValueKey(fieldValue);
            const indexes = groups.get(key) ?? [];
            indexes.push(itemIndex);
            groups.set(key, indexes);
        });
        for (const indexes of groups.values()) {
            if (indexes.length < 2)
                continue;
            for (const itemIndex of indexes) {
                issues.push({
                    path: `${listKey}[${itemIndex}].${rule.fieldKey}`,
                    listKey,
                    itemIndex,
                    fieldKey: rule.fieldKey,
                    message: rule.message,
                });
            }
        }
    }
    // not-equal（不相等）是列表子字段上的关系规则，仍由列表容器提供 item context（列表项上下文）。
    for (const target of item.subItems ?? []) {
        const relationRules = (target.rules ?? []).filter((rule) => isRepeatableRelationRule(rule) &&
            (trigger === 'submit' || rule.trigger !== 'submit'));
        for (const rule of relationRules) {
            const relation = rule.repeatableRelation;
            if (relation.type === 'unique-within-items') {
                const groups = new Map();
                value.forEach((entry, itemIndex) => {
                    if (!entry || typeof entry !== 'object' || Array.isArray(entry))
                        return;
                    const fieldValue = entry[relation.fieldKey];
                    if (isEmptyValue(fieldValue))
                        return;
                    if (target.required === false && relation.includeOptionalFields === false)
                        return;
                    if (target.visible === false && relation.includeHiddenFields !== true)
                        return;
                    const valueKey = collectionValueKey(fieldValue);
                    groups.set(valueKey, [...(groups.get(valueKey) ?? []), itemIndex]);
                });
                for (const indexes of groups.values()) {
                    if (indexes.length < 2)
                        continue;
                    for (const itemIndex of indexes) {
                        issues.push({
                            path: `${listKey}[${itemIndex}].${relation.fieldKey}`,
                            listKey,
                            itemIndex,
                            fieldKey: relation.fieldKey,
                            message: rule.message,
                        });
                    }
                }
                continue;
            }
            value.forEach((entry, itemIndex) => {
                if (!entry || typeof entry !== 'object' || Array.isArray(entry))
                    return;
                const leftValue = entry[relation.fieldKey];
                if (isEmptyValue(leftValue))
                    return;
                const right = relation.right;
                const rightValue = right.scope === 'form'
                    ? formValues[right.runtimeKey ?? right.businessFieldId]
                    : entry[right.fieldKey];
                if (isEmptyValue(rightValue))
                    return;
                if (collectionValueKey(leftValue) !== collectionValueKey(rightValue))
                    return;
                issues.push({
                    path: `${listKey}[${itemIndex}].${relation.fieldKey}`,
                    listKey,
                    itemIndex,
                    fieldKey: relation.fieldKey,
                    message: rule.message,
                });
            });
        }
    }
    return [...new Map(issues.map((issue) => [`${issue.path}:${issue.message}`, issue])).values()];
}
/**
 * 执行校验
 */
function validateControlValue(input) {
    const { item, value, formValues = {}, expressionOptions } = input;
    let errMsg = '';
    let popMsg = '';
    const empty = isEmptyValue(value);
    // 1. required（空字符串、null、undefined、空数组 都算空）
    if (item.required) {
        if (empty) {
            errMsg = item.rules?.find(r => r.type === 'required')?.message || '字段不能为空';
        }
    }
    // 2. optional empty value（可选空值）允许缺席，跳过全部字段值校验。
    if (item.required === false && empty) {
        return { errMsg, popMsg, value };
    }
    // 3. frontValidate rules
    if (!errMsg && item.rules) {
        for (const rule of item.rules) {
            if (rule.type === 'required')
                continue; // already handled above
            const msg = checkRule(rule, value, formValues, expressionOptions);
            if (msg) {
                errMsg = msg;
                break;
            }
        }
    }
    // 4. warningValidate rules
    if (item.warningRules) {
        for (const rule of item.warningRules) {
            const msg = checkRule(rule, value, formValues, expressionOptions);
            if (msg) {
                popMsg = msg;
                break;
            }
        }
    }
    return { errMsg, popMsg, value };
}
function checkRule(rule, value, formValues, expressionOptions) {
    switch (rule.type) {
        case 'regex': {
            if (!rule.regex)
                return null;
            const str = value != null ? String(value) : '';
            const re = new RegExp(rule.regex);
            if (!re.test(str))
                return rule.message || '格式不正确';
            return null;
        }
        case 'logic': {
            if (!rule.logic)
                return null;
            try {
                const injects = { ...formValues, value };
                const result = (0, utils_1.calculateValueFromLogicStr)(injects, rule.logic, expressionOptions);
                if (!result)
                    return rule.message || '校验不通过';
                return null;
            }
            catch {
                return rule.message || '校验异常';
            }
        }
        case 'byteLength': {
            if (!rule.byteLength)
                return null;
            const len = (0, utils_1.getByteLen)(value);
            if (len > rule.byteLength)
                return rule.message || `不得超过${rule.byteLength}字节`;
            return null;
        }
        default:
            return null;
    }
}
