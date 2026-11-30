"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.schemaToQuestionnaire = schemaToQuestionnaire;
// ─── 纯函数 ────────────────────────────────────────────────────
/**
 * 拼接非 required 规则的校验提示文案。
 * - 排除敏感词正则（regex 超 200 字符且含敏感词模式）
 * - 排除 type=required 的规则（已有 required 字段）
 * - 剩余规则的 message 用 "; " 拼接
 *
 * @returns 拼接后的校验提示字符串，无有效规则时返回 undefined
 */
function buildValidation(rules) {
    const isSensitiveWordRule = (r) => {
        if (r.type !== 'regex' || !r.regex)
            return false;
        return r.regex.length > 200 && /\(\?:.*2奶|4风.*\)/.test(r.regex);
    };
    const messages = rules
        .filter(r => !isSensitiveWordRule(r) && r.type !== 'required')
        .map(r => r.message);
    return messages.length > 0 ? messages.join('; ') : undefined;
}
/**
 * 将 FormSchema 转换为 AI 对话引擎所需的问卷结构。
 *
 * @param schema - 已解析的表单 schema
 * @returns 按 group 组织的问卷列表，每个 group 内包含其字段数组
 *
 * 使用示例:
 * ```ts
 * import schema from './schema.json'
 * const questionnaire = schemaToQuestionnaire(schema)
 * ```
 */
function schemaToQuestionnaire(schema) {
    const groups = [];
    let seq = 0;
    for (const group of schema.groups) {
        const fields = [];
        for (const item of group.items) {
            // 跳过协议勾选 — AI 对话引擎无需处理
            if (item.type === 'agreement')
                continue;
            seq++;
            const field = {
                key: item.key,
                question: item.label || item.key,
                question_seq: seq,
                type: item.type,
                required: item.required,
            };
            if (item.description) {
                field.description = item.description;
            }
            if (item.initOptions && item.initOptions.length > 0) {
                field.options = item.initOptions;
            }
            if (item.rules && item.rules.length > 0) {
                const validation = buildValidation(item.rules);
                if (validation) {
                    field.validation = validation;
                }
            }
            fields.push(field);
        }
        groups.push({
            key: group.key,
            title: group.title,
            description: group.description,
            fields,
        });
    }
    return groups;
}
