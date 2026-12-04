"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSpeedFillController = createSpeedFillController;
const planner_1 = require("./planner");
const profileVault_1 = require("./profileVault");
const slicer_1 = require("./slicer");
function isFieldFilled(item, value) {
    if (item.type === 'agreement')
        return value === true || value === 1 || value === '1';
    return !(0, slicer_1.isEmptyFieldValue)(value);
}
function buildDisplayLabel(item, value, locale, dictLabelMap, dictionaryBundle) {
    if (!isFieldFilled(item, value))
        return '';
    if (dictLabelMap.has(item.key))
        return dictLabelMap.get(item.key);
    const bundleOpts = dictionaryBundle?.dictionaries?.[item.key]?.options;
    if (Array.isArray(bundleOpts)) {
        const hit = bundleOpts.find((o) => o.code === String(value));
        if (hit)
            return hit.name;
    }
    if (item.type === 'agreement')
        return locale === 'en-US' ? 'Agreed' : '已同意';
    if (item.type === 'signature')
        return locale === 'en-US' ? 'Signed' : '已签名';
    if (typeof value === 'boolean')
        return value ? (locale === 'en-US' ? 'Yes' : '是') : locale === 'en-US' ? 'No' : '否';
    const opts = (0, slicer_1.extractStaticOptions)(item);
    if (opts) {
        if (Array.isArray(value)) {
            return value.map((v) => opts.find((o) => o.code === String(v))?.name || String(v)).join('、');
        }
        const hit = opts.find((o) => o.code === String(value));
        if (hit)
            return hit.name;
    }
    const suffix = item.props?.suffix ? String(item.props.suffix) : '';
    return `${Array.isArray(value) ? value.join(', ') : String(value)}${suffix}`;
}
/**
 * 通用无头极速填表控制器（100% 零 Node 依赖，框架无关，可挂载于 Vue 3 / React 18 / 小程序 / 独立 HTML）：
 * - 默认「表单即主场」（viewMode = 'all'），短表零心智负担直接点完；
 * - 一次批量文本/语音/识图或本机语义档案沿用填满多栏后，自动切至「只看未填」（remaining），折叠已填项为核对胶囊；
 * - 全程受 FormCore 校验、两趟 BFS 联动与主权红线护栏保护。
 */
function createSpeedFillController(options) {
    const { session, dictionaryBundle } = options;
    const vault = options.profileVault === undefined ? new profileVault_1.SemanticProfileVault() : options.profileVault;
    const autoCollapseThreshold = options.autoCollapseThreshold ?? 3;
    const autoCollapseMinFields = options.autoCollapseMinFields ?? 7;
    let viewMode = 'all';
    let lastBoost = null;
    const listeners = new Set();
    function getDictLabelMap() {
        const map = new Map();
        for (const st of session.dictionaries.allStates()) {
            if (st.status === 'resolved' && st.label)
                map.set(st.key, st.label);
        }
        return map;
    }
    function captureReusableProfile() {
        if (!vault)
            return;
        const values = {};
        for (const [k, f] of Object.entries(session.core.fields)) {
            if (f && !(0, slicer_1.isEmptyFieldValue)(f.value) && !f.errMsg)
                values[k] = f.value;
        }
        vault.captureFromSchema(session.schema, values, {
            dictionaryLabelMap: getDictLabelMap(),
            dictionaryBundle,
        });
    }
    function computeState() {
        const locale = session.locale;
        const dictMap = getDictLabelMap();
        const allGroups = (session.schema.groups || []).map((g) => ({
            key: g.key,
            title: g.title || '',
            fields: (g.items || []).map((item) => {
                const f = session.core.fields[item.key] || {};
                const visible = typeof f.visible === 'boolean' ? f.visible : item.visible !== false;
                const required = Boolean(f.required ?? item.required);
                const disabled = Boolean(f.disabled ?? item.disabled);
                const value = f.value;
                const isFilled = isFieldFilled(item, value);
                const isSovereign = (0, slicer_1.classifyFieldPolicy)(item) === 'forbidden';
                const displayValue = buildDisplayLabel(item, value, locale, dictMap, dictionaryBundle);
                const { isPii, masked } = (0, planner_1.maskSensitiveValue)(item, displayValue);
                return {
                    key: item.key,
                    label: item.label || item.key,
                    type: item.type,
                    required,
                    visible,
                    disabled,
                    value,
                    isFilled,
                    isSovereign,
                    isPii,
                    displayValue,
                    maskedDisplayValue: masked,
                    errMsg: f.errMsg ? String(f.errMsg) : '',
                    placeholder: item.placeholder || '',
                    options: (0, slicer_1.extractStaticOptions)(item) || null,
                    min: typeof item.props?.min === 'number' ? item.props.min : undefined,
                    max: typeof item.props?.max === 'number' ? item.props.max : undefined,
                    suffix: item.props?.suffix ? String(item.props.suffix) : '',
                };
            }),
        }));
        const allVisibleFields = allGroups.flatMap((g) => g.fields).filter((f) => f.visible);
        const filledSummary = allVisibleFields.filter((f) => !f.isSovereign && f.isFilled && !f.errMsg);
        const requiredVisible = allVisibleFields.filter((f) => f.required);
        const filledRequired = requiredVisible.filter((f) => f.isFilled && !f.errMsg).length;
        const remainingRequired = requiredVisible.length - filledRequired;
        const visibleGroups = [];
        for (const g of allGroups) {
            const fields = g.fields.filter((f) => {
                if (!f.visible)
                    return false;
                if (viewMode === 'all')
                    return true;
                if (f.isSovereign)
                    return true;
                return !f.isFilled || Boolean(f.errMsg);
            });
            if (fields.length > 0)
                visibleGroups.push({ key: g.key, title: g.title, fields });
        }
        const recallItems = vault
            ? vault.previewRecall(session.schema, session.core.fields, { dictionaryBundle })
            : [];
        const readiness = session.inspectReadiness();
        return {
            title: session.schema.title || '',
            locale,
            viewMode,
            progress: {
                filledRequired,
                totalRequired: requiredVisible.length,
                remainingRequired,
                totalVisible: allVisibleFields.length,
                percent: requiredVisible.length === 0 ? 100 : Math.round((filledRequired / requiredVisible.length) * 100),
                complete: readiness.complete,
            },
            filledSummary,
            visibleGroups,
            recallPreview: {
                count: recallItems.length,
                items: recallItems,
            },
            pendingConfirm: session.getPendingProposals(),
            lastBoost,
            readiness,
        };
    }
    function emit() {
        const st = computeState();
        for (const fn of listeners)
            fn(st);
        return st;
    }
    function maybeAutoCollapse(filledCount) {
        const st = computeState();
        if (filledCount >= autoCollapseThreshold && st.progress.totalVisible >= autoCollapseMinFields) {
            viewMode = 'remaining';
        }
    }
    function formatBoostMsg(source, labels) {
        const isEn = session.locale === 'en-US';
        const top = labels.slice(0, 5).join(isEn ? ', ' : '、');
        const tail = labels.length > 5 ? (isEn ? '…' : ' 等') : '';
        if (source === 'recall') {
            return isEn
                ? `Recalled ${labels.length} field(s) from device profile (${top}${tail})`
                : `已从本机档案 1 次秒填 ${labels.length} 项（${top}${tail}）`;
        }
        if (source === 'image') {
            return isEn
                ? `Filled ${labels.length} field(s) from image (${top}${tail})`
                : `已从图片自动填入 ${labels.length} 项（${top}${tail}）`;
        }
        if (source === 'confirm') {
            return isEn ? `Updated ${labels.length} confirmed field(s)` : `已替换更新 ${labels.length} 项`;
        }
        return isEn
            ? `Filled ${labels.length} field(s) in one shot (${top}${tail})`
            : `已一次填入 ${labels.length} 项（${top}${tail}）`;
    }
    return {
        getState: computeState,
        subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        setViewMode(mode) {
            viewMode = mode;
            return emit();
        },
        expandFieldForEdit(key) {
            viewMode = 'all';
            return { key, state: emit() };
        },
        setField(key, value) {
            session.manualEdit(key, value);
            captureReusableProfile();
            return emit();
        },
        async fillFromText(text, opts) {
            const turn = await session.extractFromText(text, opts);
            const labels = [
                ...turn.applied.map((a) => a.label),
                ...turn.mentions.filter((m) => m.status === 'resolved').map((m) => m.label || m.key),
            ];
            if (labels.length > 0) {
                captureReusableProfile();
                lastBoost = { source: 'text', count: labels.length, labels, message: formatBoostMsg('text', labels) };
                maybeAutoCollapse(computeState().filledSummary.length);
            }
            return { turn, state: emit() };
        },
        async fillFromImage(imageBase64, opts) {
            const turn = await session.extractFromImage(imageBase64, opts);
            const labels = [
                ...turn.applied.map((a) => a.label),
                ...turn.mentions.filter((m) => m.status === 'resolved').map((m) => m.label || m.key),
            ];
            if (labels.length > 0) {
                captureReusableProfile();
                lastBoost = { source: 'image', count: labels.length, labels, message: formatBoostMsg('image', labels) };
                maybeAutoCollapse(computeState().filledSummary.length);
            }
            return { turn, state: emit() };
        },
        applyProfileRecall() {
            if (!vault)
                return { applied: [], state: emit() };
            session.invalidate();
            const { applied } = vault.applyRecallToCore(session.schema, session.core, {
                dictionaryBundle,
                onAppliedKey: (k) => {
                    ;
                    session.touchedKeys.add(k);
                    session.pendingMap.delete(k);
                },
            });
            if (applied.length > 0) {
                session.revision++;
                const labels = applied.map((a) => a.label);
                lastBoost = { source: 'recall', count: labels.length, labels, message: formatBoostMsg('recall', labels) };
                maybeAutoCollapse(computeState().filledSummary.length);
            }
            return { applied, state: emit() };
        },
        confirmPending(keys) {
            const applied = session.confirmPending(keys);
            if (applied.length > 0) {
                captureReusableProfile();
                const labels = applied.map((a) => a.label);
                lastBoost = { source: 'confirm', count: labels.length, labels, message: formatBoostMsg('confirm', labels) };
            }
            return emit();
        },
        rejectPending(keys) {
            session.rejectPending(keys);
            return emit();
        },
        finalize() {
            const ok = session.core.validateAll() && session.inspectReadiness().complete;
            if (!ok) {
                if (computeState().filledSummary.length > 0)
                    viewMode = 'remaining';
                return { ok: false, state: emit() };
            }
            captureReusableProfile();
            return {
                ok: true,
                data: session.core.collectFormData({ skipVerify: true }),
                state: emit(),
            };
        },
    };
}
