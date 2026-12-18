"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IntentFillSession = void 0;
const dictionaries_1 = require("./dictionaries");
const fastPath_1 = require("./fastPath");
const planner_1 = require("./planner");
const slicer_1 = require("./slicer");
function formatDisplayValue(item, value, locale) {
    if ((0, slicer_1.isEmptyFieldValue)(value))
        return locale === 'en-US' ? 'Empty' : '未填写';
    if (typeof value === 'boolean') {
        return value ? (locale === 'en-US' ? 'Yes' : '是') : locale === 'en-US' ? 'No' : '否';
    }
    const opts = (0, slicer_1.extractStaticOptions)(item);
    if (opts) {
        if (Array.isArray(value)) {
            return value.map((v) => opts.find((o) => o.code === String(v))?.name || String(v)).join('、');
        }
        const hit = opts.find((o) => o.code === String(value));
        if (hit)
            return hit.name;
    }
    return Array.isArray(value) ? value.join(', ') : String(value);
}
function coerceAndValidateValue(item, rawValue) {
    const opts = (0, slicer_1.extractStaticOptions)(item);
    if (item.type === 'number' || item.type === 'stepper' || item.type === 'slider') {
        const num = typeof rawValue === 'number' ? rawValue : typeof rawValue === 'string' ? Number(rawValue.trim()) : NaN;
        if (!Number.isFinite(num)) {
            return { ok: false, code: 'INVALID_TYPE', message: `${item.label || item.key} 需要有效数字。` };
        }
        const min = typeof item.props?.min === 'number' ? item.props.min : -Infinity;
        const max = typeof item.props?.max === 'number' ? item.props.max : Infinity;
        if (num < min || num > max) {
            return {
                ok: false,
                code: 'VALIDATION_FAILED',
                message: `${item.label || item.key} 需在 [${min}, ${max}] 范围内。`,
            };
        }
        return { ok: true, value: num };
    }
    if (item.type === 'switch') {
        if (typeof rawValue === 'boolean')
            return { ok: true, value: rawValue };
        if (rawValue === 'true' || rawValue === 'Y' || rawValue === 1)
            return { ok: true, value: true };
        if (rawValue === 'false' || rawValue === 'N' || rawValue === 0)
            return { ok: true, value: false };
        return { ok: false, code: 'INVALID_TYPE', message: `${item.label || item.key} 需要布尔值。` };
    }
    if (item.type === 'checkboxGroup') {
        const arr = Array.isArray(rawValue) ? rawValue.map(String) : typeof rawValue === 'string' ? [rawValue] : null;
        if (!arr || arr.length === 0) {
            return { ok: false, code: 'INVALID_TYPE', message: `${item.label || item.key} 需要选项数组。` };
        }
        if (opts) {
            const mapped = arr.map((v) => opts.find((o) => o.code === v || o.name === v)?.code || '');
            if (mapped.some((m) => !m)) {
                return { ok: false, code: 'INVALID_OPTION', message: `${item.label || item.key} 包含无效选项代码。` };
            }
            return { ok: true, value: [...new Set(mapped)] };
        }
        return { ok: true, value: arr };
    }
    if (item.type === 'select' || item.type === 'radioGroup') {
        const str = String(rawValue ?? '').trim();
        if (!str)
            return { ok: false, code: 'INVALID_TYPE', message: `${item.label || item.key} 不能为空。` };
        if (opts) {
            const hit = opts.find((o) => o.code === str) || opts.find((o) => o.name === str);
            if (!hit) {
                return { ok: false, code: 'INVALID_OPTION', message: `${item.label || item.key} 选项「${str}」不在合法枚举内。` };
            }
            return { ok: true, value: hit.code };
        }
        return { ok: true, value: str };
    }
    const str = typeof rawValue === 'string' ? rawValue.trim() : typeof rawValue === 'number' ? String(rawValue) : '';
    if (!str) {
        return { ok: false, code: 'INVALID_TYPE', message: `${item.label || item.key} 需要有效文本。` };
    }
    const maxLen = typeof item.props?.maxlength === 'number' ? item.props.maxlength : 500;
    if (str.length > maxLen) {
        return { ok: false, code: 'VALIDATION_FAILED', message: `${item.label || item.key} 超出最大长度 ${maxLen}。` };
    }
    for (const rule of item.rules || []) {
        if (rule && rule.type === 'regex' && rule.regex) {
            try {
                if (!new RegExp(rule.regex).test(str)) {
                    return { ok: false, code: 'VALIDATION_FAILED', message: rule.message || `${item.label || item.key} 格式不符合要求。` };
                }
            }
            catch {
                // ignore invalid regex
            }
        }
    }
    return { ok: true, value: str };
}
/**
 * IntentFillSession：
 * 围绕真实 FormCore 的确定性语义填表会话：
 * 1) Revision-Ticket 并发竞态防覆写（源自 SLM FillSession）
 * 2) 三桶策略与风险矩阵（CRITICAL / 覆写保护强制 CONFIRM，源自 SLM form-runtime）
 * 3) 多趟 BFS 联动解锁（同句中触发字段 + 被展开字段一次完成）
 * 4) DictionaryMatcher 原话暂存与版本化字典解析
 * 5) 确定性缺口与下一步追问计算（inspectReadiness）
 */
class IntentFillSession {
    constructor(options) {
        this.itemsByKey = new Map();
        this.revision = 0;
        this.sequence = 0;
        this.activeTicket = null;
        this.pendingMap = new Map();
        this.touchedKeys = new Set();
        this.recentlyUpdatedKeys = new Set();
        this.schema = options.schema;
        this.core = options.core;
        this.adapter = options.adapter;
        this.mode = options.mode || 'smart';
        this.locale = options.locale === 'en-US' ? 'en-US' : 'zh-CN';
        this.dictionaryFieldSet = new Set(options.dictionaryFields || []);
        this.criticalFieldSet = new Set(options.criticalFields || []);
        this.reviewCritical = options.reviewCritical !== false;
        this.protectOverwrite = options.protectOverwrite !== false;
        this.enableFastPath = options.enableFastPath !== false;
        this.policyResolver = options.policyResolver;
        this.riskResolver = options.riskResolver;
        const items = (0, slicer_1.collectSchemaItems)(this.schema);
        const mentionKeys = [...this.dictionaryFieldSet];
        for (const item of items) {
            this.itemsByKey.set(item.key, item);
            if (this.classifyItemPolicy(item) === 'mention_only') {
                mentionKeys.push(item.key);
            }
        }
        this.dictionaries = new dictionaries_1.DictionaryMatcher(mentionKeys);
    }
    classifyItemPolicy(item) {
        return (0, slicer_1.classifyFieldPolicy)(item, this.dictionaryFieldSet, null, {
            runtimeField: this.core.fields[item.key],
            policyResolver: this.policyResolver,
            schema: this.schema,
        });
    }
    setMode(mode) {
        if (this.mode !== mode) {
            this.invalidate();
            this.mode = mode;
        }
    }
    setLocale(locale) {
        this.locale = locale === 'en-US' ? 'en-US' : 'zh-CN';
    }
    invalidate() {
        this.sequence++;
        this.activeTicket = null;
    }
    /**
     * 用户手动编辑某字段时调用：递增版本号，立刻作废所有在途的异步模型抽取结果。
     */
    manualEdit(key, value) {
        this.invalidate();
        this.pendingMap.delete(key);
        this.touchedKeys.add(key);
        this.recentlyUpdatedKeys = new Set([key]);
        this.revision++;
        this.core.setControlData(key, value);
    }
    /**
     * 焦点卡快捷芯片直达（1ms）：视为用户主动点选，直接写入 FormCore 并刷新 BFS 联动与 FillPlan。
     */
    applyQuickChip(key, value) {
        const started = Date.now();
        const item = this.itemsByKey.get(key);
        if (!item) {
            throw new Error(`未知字段：${key}`);
        }
        this.invalidate();
        const ticket = Object.freeze({
            id: this.sequence,
            revision: this.revision,
            text: `[chip:${key}=${String(value)}]`,
        });
        const f = this.core.fields[key];
        const prev = f?.value;
        const visibleBefore = this.snapshotVisibleKeys();
        this.pendingMap.delete(key);
        this.core.setControlData(key, value);
        this.touchedKeys.add(key);
        this.recentlyUpdatedKeys = new Set([key]);
        this.revision++;
        const visibleAfter = this.snapshotVisibleKeys();
        const revealed = [...visibleAfter].filter((k) => !visibleBefore.has(k));
        const applied = [
            {
                key,
                label: item.label || key,
                value,
                displayValue: formatDisplayValue(item, value, this.locale),
                previousValue: prev,
                ...(revealed.length ? { triggeredReveal: revealed } : {}),
            },
        ];
        return {
            status: 'applied',
            route: 'quick-chip',
            ticket,
            mode: this.mode,
            applied,
            pendingConfirm: this.getPendingProposals(),
            mentions: [],
            rejected: [],
            readiness: this.inspectReadiness(),
            plan: this.getFillPlan(),
            metadata: {
                model: 'deterministic-chip',
                elapsedMs: Date.now() - started,
                omittedEmptyFields: [],
                matchedRule: 'quick_chip',
            },
        };
    }
    getFillPlan() {
        const dictionaryLabelMap = new Map();
        for (const st of this.dictionaries.allStates()) {
            if (st.status === 'resolved' && st.label)
                dictionaryLabelMap.set(st.key, st.label);
        }
        return (0, planner_1.buildFillPlan)(this.schema, this.core.fields, {
            locale: this.locale,
            dictionaryFields: [...this.dictionaryFieldSet],
            criticalFields: [...this.criticalFieldSet],
            pendingProposals: this.getPendingProposals(),
            touchedKeys: this.touchedKeys,
            recentlyUpdatedKeys: this.recentlyUpdatedKeys,
            dictionaryLabelMap,
        });
    }
    loadDictionaries(bundle) {
        this.invalidate();
        this.dictionaries.load(bundle);
        this.revision++;
        const resolved = [];
        for (const st of this.dictionaries.allStates()) {
            if (st.status === 'resolved' && st.code) {
                const f = this.core.fields[st.key];
                if (f && f.visible !== false && !f.disabled) {
                    this.core.setControlData(st.key, st.value ?? st.code);
                }
                resolved.push(st);
            }
        }
        return resolved;
    }
    chooseDictionaryCandidate(key, candidateId, token) {
        this.invalidate();
        const st = this.dictionaries.choose(key, candidateId, token);
        this.revision++;
        if (st.status === 'resolved' && st.code) {
            const f = this.core.fields[key];
            if (f && f.visible !== false && !f.disabled) {
                this.core.setControlData(key, st.value ?? st.code);
            }
        }
        return st;
    }
    getActiveSlice() {
        return (0, slicer_1.buildActiveContextSlice)(this.schema, this.core.fields, {
            locale: this.locale,
            dictionaryFields: [...this.dictionaryFieldSet],
            criticalFields: [...this.criticalFieldSet],
            policyResolver: this.policyResolver,
            riskResolver: this.riskResolver,
        });
    }
    getPendingProposals() {
        return [...this.pendingMap.values()];
    }
    confirmPending(keys) {
        const targetKeys = keys && keys.length ? keys : [...this.pendingMap.keys()];
        const applied = [];
        this.invalidate();
        // 两趟提交：先写入当前可见项（可能触发 BFS 显隐联动），再处理刚显现项
        const remaining = new Set(targetKeys.filter((k) => this.pendingMap.has(k)));
        for (let pass = 0; pass < 2 && remaining.size > 0; pass++) {
            let progressed = false;
            for (const key of [...remaining]) {
                const prop = this.pendingMap.get(key);
                const item = this.itemsByKey.get(key);
                const f = this.core.fields[key];
                if (!prop || !item || !f) {
                    remaining.delete(key);
                    this.pendingMap.delete(key);
                    continue;
                }
                const isWritable = f.visible !== false && !f.disabled && !item.readonly;
                if (!isWritable)
                    continue;
                const visibleBefore = this.snapshotVisibleKeys();
                const prev = f.value;
                this.core.setControlData(key, prop.value);
                this.touchedKeys.add(key);
                const visibleAfter = this.snapshotVisibleKeys();
                const revealed = [...visibleAfter].filter((k) => !visibleBefore.has(k));
                applied.push({
                    key,
                    label: prop.label,
                    value: prop.value,
                    displayValue: prop.displayValue,
                    previousValue: prev,
                    ...(revealed.length ? { triggeredReveal: revealed } : {}),
                });
                this.pendingMap.delete(key);
                remaining.delete(key);
                progressed = true;
            }
            if (!progressed)
                break;
        }
        if (applied.length > 0) {
            this.recentlyUpdatedKeys = new Set(applied.map((a) => a.key));
            this.revision++;
        }
        return applied;
    }
    rejectPending(keys) {
        const targetKeys = keys && keys.length ? keys : [...this.pendingMap.keys()];
        for (const k of targetKeys)
            this.pendingMap.delete(k);
    }
    async extractFromText(text, options) {
        const clean = String(text || '').trim();
        if (!clean || clean.length > 2000) {
            throw new Error(this.locale === 'en-US' ? 'Please enter 1–2000 characters.' : '请输入 1–2000 字的填写内容。');
        }
        this.invalidate();
        const ticket = Object.freeze({
            id: this.sequence,
            revision: this.revision,
            text: clean,
        });
        this.activeTicket = ticket;
        const slice = this.getActiveSlice();
        const planBefore = this.getFillPlan();
        let route = 'slm';
        let matchedRule;
        let rawResult;
        const fastStarted = Date.now();
        const fast = this.enableFastPath
            ? (0, fastPath_1.tryFastPathExtract)(clean, planBefore.activeBeat, slice)
            : { matched: false, patch: {}, mentions: {} };
        if (fast.matched) {
            route = 'fast-path';
            matchedRule = fast.matchedRule;
            rawResult = {
                patch: fast.patch,
                mentions: fast.mentions,
                model: 'deterministic-fast-path',
                elapsedMs: Date.now() - fastStarted,
                omittedEmptyFields: [],
            };
        }
        else {
            rawResult = await this.adapter.extract(clean, slice, {
                signal: options?.signal,
                locale: this.locale,
            });
        }
        return this.applyRawExtractionResult(rawResult, ticket, route, matchedRule);
    }
    /**
     * 多模态图片直出成卡：支持拍名片、聊天截图、证件/工牌照片直接走本地视觉模型抽槽，
     * 复用完全相同的 Revision-Ticket、两趟 BFS 联动、主权红线拦截与风险确认矩阵。
     */
    async extractFromImage(imageBase64, options) {
        if (typeof this.adapter.extractFromImage !== 'function') {
            throw new Error(this.locale === 'en-US'
                ? `Current model adapter (${this.adapter.name}) does not support image extraction.`
                : `当前模型适配器（${this.adapter.name}）不支持图片识别抽槽。`);
        }
        const cleanImg = String(imageBase64 || '').trim();
        if (!cleanImg) {
            throw new Error(this.locale === 'en-US' ? 'Image payload is empty.' : '请提供有效的图片内容。');
        }
        this.invalidate();
        const ticket = Object.freeze({
            id: this.sequence,
            revision: this.revision,
            text: options?.hintText ? `[image:${options.hintText.slice(0, 60)}]` : '[image]',
        });
        this.activeTicket = ticket;
        const slice = this.getActiveSlice();
        const rawResult = await this.adapter.extractFromImage(cleanImg, slice, {
            ...options,
            locale: options?.locale || this.locale,
        });
        return this.applyRawExtractionResult(rawResult, ticket, 'vision', 'multimodal_vision');
    }
    applyRawExtractionResult(rawResult, ticket, route, matchedRule) {
        // 竞态防覆写：推理期间若有手动编辑或模式切换，直接丢弃过期结果
        if (this.activeTicket !== ticket || ticket.revision !== this.revision) {
            return {
                status: 'stale',
                route,
                ticket,
                mode: this.mode,
                applied: [],
                pendingConfirm: this.getPendingProposals(),
                mentions: [],
                rejected: [],
                readiness: this.inspectReadiness(),
                plan: this.getFillPlan(),
                metadata: {
                    model: rawResult.model,
                    elapsedMs: rawResult.elapsedMs,
                    omittedEmptyFields: rawResult.omittedEmptyFields || [],
                    matchedRule,
                },
            };
        }
        const applied = [];
        const newPending = [];
        const rejected = [];
        const capturedMentions = [];
        // 1) 先处理原话暂存字段（mentions）
        for (const [mKey, mRaw] of Object.entries(rawResult.mentions || {})) {
            const item = this.itemsByKey.get(mKey);
            if (!item || this.classifyItemPolicy(item) !== 'mention_only') {
                rejected.push({
                    key: `${mKey}_raw`,
                    value: mRaw,
                    code: 'UNKNOWN_FIELD',
                    message: `未知原话字段：${mKey}_raw`,
                });
                continue;
            }
            const st = this.dictionaries.capture(mKey, mRaw);
            capturedMentions.push(st);
            if (st.status === 'resolved' && st.code && this.mode === 'smart') {
                const f = this.core.fields[mKey];
                if (f && f.visible !== false && !f.disabled) {
                    this.core.setControlData(mKey, st.value ?? st.code);
                }
            }
        }
        // 2) 分两趟处理稀疏补丁：先处理当前可见项（可能触发 BFS 显隐联动），再处理刚显现的同句条件字段
        const deferred = [];
        const entries = Object.entries(rawResult.patch || {});
        const processEntry = (key, rawVal, allowDefer) => {
            const item = this.itemsByKey.get(key);
            if (!item) {
                rejected.push({
                    key,
                    value: rawVal,
                    code: 'UNKNOWN_FIELD',
                    message: `模型返回了未知字段：${key}`,
                });
                return;
            }
            const policy = this.classifyItemPolicy(item);
            if (policy === 'forbidden') {
                rejected.push({
                    key,
                    value: rawVal,
                    code: 'FORBIDDEN_FIELD',
                    message: `${item.label || key} 属于高危或本人操作字段，禁止由模型自动填写。`,
                });
                return;
            }
            if (policy === 'mention_only') {
                const st = this.dictionaries.capture(key, String(rawVal));
                capturedMentions.push(st);
                if (st.status === 'resolved' && st.code && this.mode === 'smart') {
                    const f = this.core.fields[key];
                    if (f && f.visible !== false && !f.disabled) {
                        this.core.setControlData(key, st.value ?? st.code);
                    }
                }
                return;
            }
            const f = this.core.fields[key];
            const isVisible = f ? f.visible !== false : item.visible !== false;
            const isDisabled = Boolean(f?.disabled ?? item.disabled);
            const isReadonly = Boolean(item.readonly || item.readOnly);
            if (!isVisible) {
                if (allowDefer) {
                    deferred.push([key, rawVal]);
                }
                else {
                    rejected.push({
                        key,
                        value: rawVal,
                        code: 'FIELD_NOT_WRITABLE',
                        message: `${item.label || key} 当前处于隐藏状态，不能由模型填写。`,
                    });
                }
                return;
            }
            if (isDisabled || isReadonly) {
                rejected.push({
                    key,
                    value: rawVal,
                    code: 'FIELD_NOT_WRITABLE',
                    message: `${item.label || key} 为禁用或只读字段，不能写入。`,
                });
                return;
            }
            const checked = coerceAndValidateValue(item, rawVal);
            if (!checked.ok) {
                rejected.push({ key, value: rawVal, code: checked.code, message: checked.message });
                return;
            }
            const prevValue = f?.value;
            const sameAsPrev = JSON.stringify(prevValue) === JSON.stringify(checked.value);
            if (sameAsPrev)
                return;
            const risk = (0, slicer_1.classifyFieldRisk)(item, this.criticalFieldSet);
            const isUntouchedDefault = !this.touchedKeys.has(key) &&
                item.defaultValue !== undefined &&
                JSON.stringify(prevValue) === JSON.stringify(item.defaultValue);
            const isOverwrite = !(0, slicer_1.isEmptyFieldValue)(prevValue) && !sameAsPrev && !isUntouchedDefault;
            let confirmReason = null;
            if (this.mode === 'preview')
                confirmReason = 'PREVIEW_MODE';
            else if (this.protectOverwrite && isOverwrite)
                confirmReason = 'OVERWRITE_EXISTING';
            else if (this.reviewCritical && risk === 'CRITICAL')
                confirmReason = 'CRITICAL_FIELD';
            const displayValue = formatDisplayValue(item, checked.value, this.locale);
            if (confirmReason) {
                const proposal = {
                    key,
                    label: item.label || key,
                    value: checked.value,
                    displayValue,
                    previousValue: prevValue,
                    risk,
                    reason: confirmReason,
                };
                this.pendingMap.set(key, proposal);
                newPending.push(proposal);
                return;
            }
            const visibleBefore = this.snapshotVisibleKeys();
            this.core.setControlData(key, checked.value);
            this.touchedKeys.add(key);
            const visibleAfter = this.snapshotVisibleKeys();
            const revealed = [...visibleAfter].filter((k) => !visibleBefore.has(k));
            applied.push({
                key,
                label: item.label || key,
                value: checked.value,
                displayValue,
                previousValue: prevValue,
                ...(revealed.length ? { triggeredReveal: revealed } : {}),
            });
        };
        for (const [k, v] of entries)
            processEntry(k, v, true);
        // Pass 2：处理被 Pass 1 联动点亮的同句字段（例如 team_mode='team' 后点亮 team_size）
        for (const [k, v] of deferred) {
            // 如果在 preview 模式且触发字段也在 pending 里，检查是否可作为待确认项暂存
            const f = this.core.fields[k];
            if (this.mode === 'preview' && f && f.visible === false && newPending.length > 0) {
                const item = this.itemsByKey.get(k);
                if (item) {
                    const checked = coerceAndValidateValue(item, v);
                    if (checked.ok) {
                        const proposal = {
                            key: k,
                            label: item.label || k,
                            value: checked.value,
                            displayValue: formatDisplayValue(item, checked.value, this.locale),
                            previousValue: f.value,
                            risk: (0, slicer_1.classifyFieldRisk)(item, this.criticalFieldSet),
                            reason: 'PREVIEW_MODE',
                        };
                        this.pendingMap.set(k, proposal);
                        newPending.push(proposal);
                        continue;
                    }
                }
            }
            processEntry(k, v, false);
        }
        if (applied.length > 0 || capturedMentions.length > 0) {
            this.recentlyUpdatedKeys = new Set(applied.map((a) => a.key));
            this.revision++;
        }
        this.activeTicket = null;
        const status = applied.length > 0 ? 'applied' : newPending.length > 0 || capturedMentions.length > 0 ? 'preview' : 'empty';
        return {
            status,
            route,
            ticket,
            mode: this.mode,
            applied,
            pendingConfirm: this.getPendingProposals(),
            mentions: capturedMentions,
            rejected,
            readiness: this.inspectReadiness(),
            plan: this.getFillPlan(),
            metadata: {
                model: rawResult.model,
                elapsedMs: rawResult.elapsedMs,
                omittedEmptyFields: rawResult.omittedEmptyFields || [],
                matchedRule,
            },
        };
    }
    inspectReadiness() {
        const missingRequired = [];
        const invalidFields = [];
        const manualOnlyPending = [];
        let totalRequiredCount = 0;
        let filledRequiredCount = 0;
        for (const item of this.itemsByKey.values()) {
            const f = this.core.fields[item.key];
            const visible = typeof f?.visible === 'boolean' ? f.visible : item.visible !== false;
            if (!visible)
                continue;
            const required = Boolean(f?.required ?? item.required);
            const value = f?.value;
            const policy = this.classifyItemPolicy(item);
            const isFilled = item.type === 'agreement'
                ? value === true || value === 1 || value === '1'
                : !(0, slicer_1.isEmptyFieldValue)(value);
            if (required) {
                totalRequiredCount++;
                if (isFilled)
                    filledRequiredCount++;
            }
            if (f?.errMsg) {
                invalidFields.push({ key: item.key, label: item.label || item.key, reason: String(f.errMsg) });
            }
            if (required && !isFilled) {
                if (policy === 'forbidden') {
                    manualOnlyPending.push({ key: item.key, label: item.label || item.key, type: item.type });
                }
                else {
                    missingRequired.push({ key: item.key, label: item.label || item.key, type: item.type });
                }
            }
        }
        const pendingConfirmations = this.getPendingProposals();
        const pendingMentions = this.dictionaries
            .allStates()
            .filter((s) => s.raw && s.status !== 'resolved');
        const progressPercent = totalRequiredCount === 0 ? 100 : Math.round((filledRequiredCount / totalRequiredCount) * 100);
        const complete = missingRequired.length === 0 &&
            invalidFields.length === 0 &&
            pendingConfirmations.length === 0 &&
            manualOnlyPending.length === 0;
        const nextPrompt = this.buildNextPrompt({
            missingRequired,
            invalidFields,
            pendingConfirmations,
            pendingMentions,
            manualOnlyPending,
        });
        return {
            complete,
            filledRequiredCount,
            totalRequiredCount,
            progressPercent,
            missingRequired,
            invalidFields,
            pendingConfirmations,
            pendingMentions,
            manualOnlyPending,
            nextPrompt,
        };
    }
    buildNextPrompt(parts) {
        const isEn = this.locale === 'en-US';
        if (parts.pendingConfirmations.length > 0) {
            const names = parts.pendingConfirmations.map((p) => p.label).join(isEn ? ', ' : '、');
            return isEn
                ? `Please review and confirm ${parts.pendingConfirmations.length} extracted field(s): ${names}.`
                : `请先核对并确认 ${parts.pendingConfirmations.length} 项待确认信息：${names}。`;
        }
        if (parts.invalidFields.length > 0) {
            const first = parts.invalidFields[0];
            return isEn
                ? `Please fix "${first.label}": ${first.reason}`
                : `请修正「${first.label}」：${first.reason}`;
        }
        if (parts.missingRequired.length > 0) {
            const top = parts.missingRequired.slice(0, 3).map((m) => m.label).join(isEn ? ', ' : '、');
            const more = parts.missingRequired.length > 3 ? (isEn ? '…' : '等') : '';
            return isEn
                ? `Still needed (${parts.missingRequired.length}): ${top}${more}. You can speak or type them in one sentence.`
                : `还差 ${parts.missingRequired.length} 项必填信息：${top}${more}，可以直接用一句话告诉我。`;
        }
        if (parts.manualOnlyPending.length > 0) {
            const names = parts.manualOnlyPending.map((m) => m.label).join(isEn ? ', ' : '、');
            return isEn
                ? `All extractable fields are ready! Please complete manually: ${names}.`
                : `可自动提取的信息已全部就绪！请本人手动完成：${names}。`;
        }
        if (parts.pendingMentions.length > 0) {
            const names = parts.pendingMentions.map((m) => `${m.key}(${m.raw})`).join(isEn ? ', ' : '、');
            return isEn
                ? `Verbatim text captured awaiting dictionary match: ${names}.`
                : `已暂存原话待字典匹配：${names}。`;
        }
        return isEn ? 'All required information is ready to submit ✓' : '所有必填信息已就绪，可直接核对提交 ✓';
    }
    snapshotVisibleKeys() {
        const set = new Set();
        for (const [k, f] of Object.entries(this.core.fields)) {
            if (f && f.visible !== false)
                set.add(k);
        }
        return set;
    }
}
exports.IntentFillSession = IntentFillSession;
