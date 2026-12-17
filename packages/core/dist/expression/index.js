"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tokenize = exports.parseSafeV1 = exports.isSafeV1Expression = exports.DEFAULT_MAX_LENGTH = exports.DEFAULT_MAX_DEPTH = exports.ExpressionError = void 0;
exports.evaluateExpression = evaluateExpression;
exports.classifyExpression = classifyExpression;
exports.tryConvertToSafeV1 = tryConvertToSafeV1;
exports.classifySchemaExpressions = classifySchemaExpressions;
const safeV1_1 = require("./safeV1");
const types_1 = require("./types");
/** legacy/trusted only — never used for untrusted AI/import paths */
function evalLegacyTrusted(expression, context) {
    const trimmed = String(expression).trim();
    const body = trimmed.startsWith('return') ? trimmed : `return ${trimmed}`;
    // Provide safe-v1 helpers as non-shadowing defaults so safe-v1 is a strict subset of legacy.
    const merged = { ...safeV1_1.SAFE_V1_HELPERS, ...context };
    const keys = Object.keys(merged);
    const values = Object.values(merged);
    // eslint-disable-next-line no-new-func
    const fn = new Function(...keys, body);
    return fn(...values);
}
var types_2 = require("./types");
Object.defineProperty(exports, "ExpressionError", { enumerable: true, get: function () { return types_2.ExpressionError; } });
Object.defineProperty(exports, "DEFAULT_MAX_DEPTH", { enumerable: true, get: function () { return types_2.DEFAULT_MAX_DEPTH; } });
Object.defineProperty(exports, "DEFAULT_MAX_LENGTH", { enumerable: true, get: function () { return types_2.DEFAULT_MAX_LENGTH; } });
var safeV1_2 = require("./safeV1");
Object.defineProperty(exports, "isSafeV1Expression", { enumerable: true, get: function () { return safeV1_2.isSafeV1Expression; } });
Object.defineProperty(exports, "parseSafeV1", { enumerable: true, get: function () { return safeV1_2.parseSafeV1; } });
Object.defineProperty(exports, "tokenize", { enumerable: true, get: function () { return safeV1_2.tokenize; } });
/**
 * 统一表达式求值 seam。
 * - untrusted / 默认 AI 路径：仅 safe-v1
 * - trusted + legacy：兼容既有 FormCore 消费者（new Function）
 */
function evaluateExpression(expression, context = {}, options = {}) {
    const trust = options.trust ?? 'untrusted';
    const dialect = options.dialect ?? (trust === 'untrusted' ? 'safe-v1' : 'legacy');
    if (trust === 'untrusted' && dialect === 'legacy') {
        throw new types_1.ExpressionError('UNTRUSTED_LEGACY', '不可信路径禁止执行 legacy 表达式；请转换为 safe-v1 或标记为可信环境');
    }
    if (dialect === 'safe-v1' || trust === 'untrusted') {
        return (0, safeV1_1.evalSafeV1)(expression, context, {
            maxLength: options.maxLength,
            maxDepth: options.maxDepth,
        });
    }
    // trusted legacy
    try {
        return evalLegacyTrusted(expression, context);
    }
    catch (e) {
        if (e instanceof types_1.ExpressionError)
            throw e;
        throw new types_1.ExpressionError('LEGACY_EVAL_FAILED', e?.message || 'legacy 表达式执行失败');
    }
}
function classifyExpression(expression) {
    if (typeof expression !== 'string' || !expression.trim()) {
        return { kind: 'legacy/untrusted', convertible: false, reason: '空表达式' };
    }
    if ((0, safeV1_1.isSafeV1Expression)(expression)) {
        return { kind: 'safe-v1', convertible: true, safeExpression: expression };
    }
    const converted = tryConvertToSafeV1(expression);
    if (converted.ok) {
        return {
            kind: 'legacy/convertible',
            convertible: true,
            safeExpression: converted.expression,
            reason: '可自动转换为 safe-v1',
        };
    }
    return {
        kind: 'legacy/untrusted',
        convertible: false,
        reason: converted.reason,
    };
}
/**
 * 尝试把简单 DX 风格表达式转为 safe-v1（空白规范化等）。
 * 复杂/危险结构直接失败，不做静默截断。
 */
function tryConvertToSafeV1(expression) {
    if (typeof expression !== 'string') {
        return { ok: false, reason: '表达式不是字符串' };
    }
    const trimmed = expression.trim();
    if (!trimmed)
        return { ok: false, reason: '空表达式' };
    // Hard reject known escapes before attempting parse
    const banned = /\b(Function|eval|globalThis|window|process|require|constructor|__proto__|prototype)\b|\=\>|new\s+|=>|\[[^\]]*\]|\.\s*[A-Za-z_$]/;
    if (banned.test(trimmed)) {
        return { ok: false, reason: '包含不可转换的危险或成员访问语法' };
    }
    // Normalize spaced operators commonly seen in DX
    const normalized = trimmed
        .replace(/\s*===\s*/g, ' === ')
        .replace(/\s*!==\s*/g, ' !== ')
        .replace(/\s*==\s*/g, ' == ')
        .replace(/\s*!=\s*/g, ' != ')
        .replace(/\s*&&\s*/g, ' && ')
        .replace(/\s*\|\|\s*/g, ' || ')
        .replace(/\s+/g, ' ')
        .trim();
    if (!(0, safeV1_1.isSafeV1Expression)(normalized)) {
        return { ok: false, reason: '无法解析为 safe-v1' };
    }
    try {
        (0, safeV1_1.parseSafeV1)(normalized);
    }
    catch (e) {
        return { ok: false, reason: e?.message || '解析失败' };
    }
    return { ok: true, expression: normalized };
}
/** 扫描 Schema 中的逻辑表达式并分类（供 DX/AI 导入报告） */
function classifySchemaExpressions(schema) {
    const out = [];
    if (!schema || !Array.isArray(schema.groups))
        return out;
    schema.groups.forEach((group, gi) => {
        const items = group?.items;
        if (!Array.isArray(items))
            return;
        items.forEach((item, ii) => {
            const base = `groups[${gi}].items[${ii}]`;
            if (item?.defaultValueMode !== 'literal' && typeof item?.defaultValue === 'string' && looksLikeExpr(item.defaultValue)) {
                out.push({
                    path: `${base}.defaultValue`,
                    expression: item.defaultValue,
                    classification: classifyExpression(item.defaultValue),
                });
            }
            if (typeof item?.showValueTemplate === 'string') {
                out.push({
                    path: `${base}.showValueTemplate`,
                    expression: item.showValueTemplate,
                    classification: classifyExpression(item.showValueTemplate),
                });
            }
            if (Array.isArray(item?.rules)) {
                item.rules.forEach((rule, ri) => {
                    if (rule?.type === 'logic' && typeof rule.logic === 'string') {
                        out.push({
                            path: `${base}.rules[${ri}].logic`,
                            expression: rule.logic,
                            classification: classifyExpression(rule.logic),
                        });
                    }
                });
            }
            if (Array.isArray(item?.relations)) {
                item.relations.forEach((rel, ri) => {
                    if (typeof rel?.logic === 'string') {
                        out.push({
                            path: `${base}.relations[${ri}].logic`,
                            expression: rel.logic,
                            classification: classifyExpression(rel.logic),
                        });
                    }
                });
            }
        });
    });
    return out;
}
function looksLikeExpr(value) {
    return /[!=<>]|&&|\|\||\?|:|return\s|function\s|\(/.test(value);
}
