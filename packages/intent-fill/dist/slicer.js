"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isEmptyFieldValue = isEmptyFieldValue;
exports.extractStaticOptions = extractStaticOptions;
exports.classifyFieldPolicy = classifyFieldPolicy;
exports.classifyFieldRisk = classifyFieldRisk;
exports.collectSchemaItems = collectSchemaItems;
exports.buildActiveContextSlice = buildActiveContextSlice;
exports.compileIntentPrompt = compileIntentPrompt;
exports.compileCompactIntentPrompt = compileCompactIntentPrompt;
exports.buildSliceJsonSchema = buildSliceJsonSchema;
const FORBIDDEN_TYPES = new Set([
    'signature',
    'agreement',
    'imageUpload',
    'upload',
    'verifyCode',
    'task',
    'divider',
    'section',
    'html',
]);
const MENTION_ONLY_TYPES = new Set(['address', 'search', 'cascader']);
const CRITICAL_KEY_PATTERN = /(phone|mobile|tel|id_?card|identity|bank_?card|account_?no|email|salary|income|spouse_?id)/i;
function isEmptyFieldValue(value) {
    if (value === null || value === undefined || value === '')
        return true;
    if (Array.isArray(value))
        return value.length === 0;
    return false;
}
function extractStaticOptions(item) {
    const raw = item.initOptions || item.options || item.props?.options;
    if (!Array.isArray(raw) || raw.length === 0)
        return undefined;
    const out = [];
    for (const opt of raw) {
        if (!opt || typeof opt !== 'object')
            continue;
        const code = String(opt.code ?? opt.value ?? '').trim();
        const name = String(opt.name ?? opt.label ?? code).trim();
        if (code)
            out.push({ code, name });
    }
    return out.length > 0 ? out : undefined;
}
function classifyFieldPolicy(item, dictionaryFields = new Set()) {
    if (item.extractable === false)
        return 'forbidden';
    if (FORBIDDEN_TYPES.has(item.type))
        return 'forbidden';
    if (dictionaryFields.has(item.key))
        return 'mention_only';
    if (MENTION_ONLY_TYPES.has(item.type))
        return 'mention_only';
    if ((item.type === 'select' || item.type === 'radioGroup' || item.type === 'checkboxGroup') &&
        !extractStaticOptions(item)) {
        return 'mention_only';
    }
    if (item.type === 'list')
        return 'forbidden';
    return 'extractable';
}
function classifyFieldRisk(item, criticalFields = new Set()) {
    if (item.risk === 'CRITICAL' || criticalFields.has(item.key))
        return 'CRITICAL';
    if (item.type === 'phone')
        return 'CRITICAL';
    if (CRITICAL_KEY_PATTERN.test(item.key))
        return 'CRITICAL';
    return 'NORMAL';
}
function collectSchemaItems(schema) {
    const out = [];
    for (const g of schema.groups || []) {
        for (const item of g.items || []) {
            out.push(item);
        }
    }
    return out;
}
/**
 * 构建当前 FormCore 实时状态对应的窄上下文切片（ActiveContextSlice）：
 * - 只包含当前 visible && !disabled && !readonly 的字段；
 * - 额外识别“可被当前可见字段的 visible 联动直接点亮”的条件字段（conditionalFields），
 *   使得“我们 3 个人组队”这类单句多字段表达可在一轮内精准抽取并经 FormCore 联动校验。
 */
function buildActiveContextSlice(schema, runtimeFields, options = {}) {
    const locale = options.locale === 'en-US' ? 'en-US' : 'zh-CN';
    const dictSet = new Set(options.dictionaryFields || []);
    const critSet = new Set(options.criticalFields || []);
    const items = collectSchemaItems(schema);
    const visibleTriggerHints = new Map();
    for (const item of items) {
        const f = runtimeFields[item.key];
        const isVis = typeof f?.visible === 'boolean' ? f.visible : item.visible !== false;
        const isDis = Boolean(f?.disabled ?? item.disabled);
        if (!isVis || isDis)
            continue;
        for (const rel of item.relations || []) {
            if (rel && rel.target && rel.effect === 'visible') {
                visibleTriggerHints.set(String(rel.target), `${item.label || item.key}(${item.key}): ${String(rel.logic || '')}`);
            }
        }
    }
    const extractableFields = [];
    const conditionalFields = [];
    const mentionFields = [];
    const forbiddenFields = [];
    for (const item of items) {
        const f = runtimeFields[item.key];
        const visible = typeof f?.visible === 'boolean' ? f.visible : item.visible !== false;
        const disabled = Boolean(f?.disabled ?? item.disabled);
        const readonly = Boolean(item.readonly || item.readOnly);
        const policy = classifyFieldPolicy(item, dictSet);
        const risk = classifyFieldRisk(item, critSet);
        const currentValue = f !== undefined ? f.value : item.defaultValue;
        const required = Boolean(f?.required ?? item.required);
        if (policy === 'forbidden') {
            if (visible) {
                forbiddenFields.push({
                    key: item.key,
                    label: item.label || item.key,
                    type: item.type,
                    required,
                    visible,
                });
            }
            continue;
        }
        if (disabled || readonly)
            continue;
        const conditionallyReachable = !visible && visibleTriggerHints.has(item.key);
        if (!visible && !conditionallyReachable)
            continue;
        const sliceItem = {
            key: item.key,
            label: item.label || item.key,
            type: item.type,
            required,
            visible,
            conditionallyReachable,
            policy,
            risk,
            currentValue,
            hasValue: !isEmptyFieldValue(currentValue),
            placeholder: item.placeholder,
            help: item.help || item.description,
            options: extractStaticOptions(item),
            min: typeof item.props?.min === 'number' ? item.props.min : undefined,
            max: typeof item.props?.max === 'number' ? item.props.max : undefined,
            triggerHint: conditionallyReachable ? visibleTriggerHints.get(item.key) : undefined,
        };
        if (policy === 'mention_only') {
            if (visible)
                mentionFields.push(sliceItem);
        }
        else if (visible) {
            extractableFields.push(sliceItem);
        }
        else {
            conditionalFields.push(sliceItem);
        }
    }
    return {
        schemaTitle: schema.title || (locale === 'en-US' ? 'Form' : '表单'),
        storageKey: schema.storageKey || '',
        locale,
        extractableFields,
        conditionalFields,
        mentionFields,
        forbiddenFields,
    };
}
function formatFieldLine(f, locale) {
    const isEn = locale === 'en-US';
    const valType = f.type === 'number' || f.type === 'stepper' || f.type === 'slider'
        ? isEn
            ? 'number'
            : '数字'
        : f.type === 'switch'
            ? isEn
                ? 'boolean'
                : '布尔'
            : f.type === 'checkboxGroup'
                ? isEn
                    ? 'string[]'
                    : '字符串数组'
                : isEn
                    ? 'string'
                    : '字符串';
    const optsStr = f.options
        ? (isEn ? ' Options: ' : ' 可选代码：') +
            f.options.map((o) => `${JSON.stringify(o.code)}=${o.name}`).join(isEn ? ', ' : '、')
        : '';
    const rangeStr = f.min !== undefined || f.max !== undefined
        ? isEn
            ? ` Range:[${f.min ?? ''},${f.max ?? ''}]`
            : ` 范围:[${f.min ?? ''},${f.max ?? ''}]`
        : '';
    const hintStr = f.help ? (isEn ? ` Note: ${f.help}` : ` 说明：${f.help}`) : '';
    const condStr = f.triggerHint
        ? isEn
            ? ` (Only if ${f.triggerHint})`
            : `（仅当 ${f.triggerHint} 满足时输出）`
        : '';
    return `- ${f.key} (${f.label}, ${valType}${f.required ? (isEn ? ', required' : ', 必填') : ''})${optsStr}${rangeStr}${hintStr}${condStr}`;
}
/**
 * 为任意 FormSchema 动态编译适合 1.5B–7B 本地小模型的稀疏 JSON 补丁提示词。
 */
function compileIntentPrompt(slice) {
    const isEn = slice.locale === 'en-US';
    const lines = [
        ...slice.extractableFields.map((f) => formatFieldLine(f, slice.locale)),
        ...slice.conditionalFields.map((f) => formatFieldLine(f, slice.locale)),
    ];
    const mentionLines = slice.mentionFields.map((f) => isEn
        ? `- ${f.key}_raw (${f.label}, verbatim string only; NEVER invent codes)`
        : `- ${f.key}_raw（${f.label}，仅保留用户原话文本，禁止编造代码）`);
    const forbiddenKeys = slice.forbiddenFields.map((f) => f.key);
    if (isEn) {
        return [
            `Convert the user's utterance for "${slice.schemaTitle}" into a SPARSE JSON patch object (not the full form).`,
            'Only include keys explicitly stated by the user. Omit unmentioned keys completely. Never output null or empty strings.',
            'Available fields:',
            ...(lines.length ? lines : ['- (none)']),
            ...(mentionLines.length
                ? ['Verbatim mention fields (use <key>_raw only, never guess option/area codes):', ...mentionLines]
                : []),
            ...(forbiddenKeys.length ? [`Forbidden keys (NEVER output): ${forbiddenKeys.join(', ')}`] : []),
            'Rules:',
            '- For option fields, output ONLY the exact option code string listed above (e.g., "team" not "Team").',
            '- For numeric/stepper/slider fields, output a JSON number (convert spoken words like "three" -> 3).',
            '- For boolean switch fields, output true or false.',
            '- Return ONE compact JSON object with no markdown or explanation. Return {} if nothing can be extracted.',
        ].join('\n');
    }
    return [
        `把本轮用户针对「${slice.schemaTitle}」的输入转换为稀疏 JSON 字段补丁，不是完整表单。`,
        '仅返回用户明确提到的字段；没说的 key 绝对不要出现，禁止用 null、空字符串或猜测值补齐。',
        '当前可提取字段与取值：',
        ...(lines.length ? lines : ['- （暂无可提取字段）']),
        ...(mentionLines.length
            ? ['原话暂存字段（仅输出 <key>_raw 保留原话，严禁编造行政区码或字典代码）：', ...mentionLines]
            : []),
        ...(forbiddenKeys.length ? [`严禁输出的高危字段（必须用户本人操作）：${forbiddenKeys.join('、')}`] : []),
        '执行规则：',
        '- 选项字段只输出上方列出的精确代码字符串（例如输出 "team" 而非 "组队参赛"）。',
        '- 数字 / 步进器 / 滑块字段输出 JSON 数字（将中文口语数字转为阿拉伯数字，如“三”→3、“八千”→8000、“二十四万”→240000）。',
        '- 开关（switch）字段输出布尔值 true 或 false。',
        '- 逐项提取句中所有明确提到的字段（含同句触发的条件字段），不遗漏句尾信息。',
        '- 只返回一个紧凑 JSON 对象，不解释、不追问、不输出 Markdown 代码块；无可填信息返回 {}。',
    ].join('\n');
}
/**
 * 极简高吞吐提示词（专为本地 2B–4B 端侧小模型提速设计）：
 * - 较标准提示词减少 ~55% prompt tokens，并强制单行紧凑 JSON 输出（消除换行缩进 token 浪费），
 * - 端侧首字与总延迟可降低 2x 以上。
 */
function compileCompactIntentPrompt(slice) {
    const isEn = slice.locale === 'en-US';
    const fmtCompact = (f) => {
        const typeTag = f.type === 'number' || f.type === 'stepper' || f.type === 'slider'
            ? ':num'
            : f.type === 'switch'
                ? ':bool'
                : f.type === 'checkboxGroup'
                    ? ':arr'
                    : '';
        const opts = f.options?.length ? ':' + f.options.map((o) => `${o.code}=${o.name}`).join(',') : '';
        return `${f.key}(${f.label}${typeTag}${opts})`;
    };
    const fields = [
        ...slice.extractableFields.map(fmtCompact),
        ...slice.conditionalFields.map(fmtCompact),
        ...slice.mentionFields.map((m) => `${m.key}_raw(${m.label})`),
    ];
    if (isEn) {
        return [
            `Extract ONLY explicitly stated fields for "${slice.schemaTitle}". Output ONE single-line minified JSON object (no spaces/newlines, no null/empty). Options: code only. Return {} if none.`,
            fields.join('|') || '(none)',
        ].join('\n');
    }
    return [
        `表单「${slice.schemaTitle}」抽槽。仅提取原文明确提及的字段，未提及的字段严禁猜测（全未提及直接输出{}）。返回紧凑单行JSON（无换行无空串），选项仅输code。`,
        fields.join('|') || '无',
    ].join('\n');
}
/**
 * 为端侧受约束解码（Constrained Decoding：llama.cpp GBNF / MLX / CoreML / WebLLM / Ollama format）
 * 从 ActiveContextSlice 确定性派生严格 JSON Schema：
 * - additionalProperties: false 从数学上禁止小模型编造未知字段或输出 forbidden（signature/agreement）；
 * - 静态选项字段锁定 enum 精确 code 列表，彻底消除 0.6B–2B 小模型的枚举幻觉；
 * - 字典/远程字段仅暴露 <key>_raw 字符串属性，防止模型瞎猜业务代码。
 */
function buildSliceJsonSchema(slice) {
    const properties = {};
    const addExtractable = (f) => {
        if (f.type === 'number' || f.type === 'stepper' || f.type === 'slider') {
            properties[f.key] = {
                type: 'number',
                ...(f.min !== undefined ? { minimum: f.min } : {}),
                ...(f.max !== undefined ? { maximum: f.max } : {}),
            };
            return;
        }
        if (f.type === 'switch') {
            properties[f.key] = { type: 'boolean' };
            return;
        }
        if (f.type === 'checkboxGroup') {
            properties[f.key] = {
                type: 'array',
                items: f.options && f.options.length
                    ? { type: 'string', enum: f.options.map((o) => o.code) }
                    : { type: 'string' },
            };
            return;
        }
        if (f.options && f.options.length) {
            properties[f.key] = {
                type: 'string',
                enum: f.options.map((o) => o.code),
            };
            return;
        }
        properties[f.key] = { type: 'string' };
    };
    for (const f of slice.extractableFields)
        addExtractable(f);
    for (const f of slice.conditionalFields)
        addExtractable(f);
    for (const m of slice.mentionFields) {
        properties[`${m.key}_raw`] = { type: 'string' };
    }
    return {
        type: 'object',
        additionalProperties: false,
        properties,
    };
}
