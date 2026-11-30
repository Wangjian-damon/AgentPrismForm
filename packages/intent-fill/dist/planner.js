"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.maskSensitiveValue = maskSensitiveValue;
exports.buildFillPlan = buildFillPlan;
const slicer_1 = require("./slicer");
function maskSensitiveValue(item, display) {
    const key = item.key || '';
    const raw = String(display || '');
    if (item.type === 'phone' || /(phone|mobile|tel)/i.test(key)) {
        const digits = raw.replace(/\s+/g, '');
        const masked = digits.length >= 7 ? `${digits.slice(0, 3)}****${digits.slice(-4)}` : raw.replace(/.(?=.{2})/g, '*');
        return { isPii: true, masked };
    }
    if (/(id_?card|identity|bank_?card|account_?no)/i.test(key)) {
        const masked = raw.length >= 8 ? `${raw.slice(0, 4)}********${raw.slice(-4)}` : '****';
        return { isPii: true, masked };
    }
    if (/email/i.test(key) && raw.includes('@')) {
        const [u, domain] = raw.split('@');
        const masked = `${u.slice(0, Math.min(2, u.length))}***@${domain}`;
        return { isPii: true, masked };
    }
    return { isPii: false, masked: raw };
}
function formatItemDisplay(item, value, locale) {
    if ((0, slicer_1.isEmptyFieldValue)(value))
        return locale === 'en-US' ? 'Empty' : '未填写';
    if (item.type === 'agreement') {
        const yes = value === true || value === 1 || value === '1';
        return yes ? (locale === 'en-US' ? 'Agreed ✓' : '已勾选同意 ✓') : locale === 'en-US' ? 'Not agreed' : '未同意';
    }
    if (item.type === 'signature') {
        return value ? (locale === 'en-US' ? 'Signed ✓' : '已本人签名 ✓') : locale === 'en-US' ? 'Unsigned' : '待签名';
    }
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
    const suffix = item.props?.suffix ? ` ${String(item.props.suffix)}` : '';
    return `${Array.isArray(value) ? value.join(', ') : String(value)}${suffix}`.trim();
}
function isItemFilled(item, value) {
    if (item.type === 'agreement')
        return value === true || value === 1 || value === '1';
    return !(0, slicer_1.isEmptyFieldValue)(value);
}
function buildQuickChipsForItems(items, runtimeFields, locale) {
    const isEn = locale === 'en-US';
    const groups = [];
    for (const item of items) {
        const f = runtimeFields[item.key];
        const curVal = f !== undefined ? f.value : item.defaultValue;
        const opts = (0, slicer_1.extractStaticOptions)(item);
        if ((item.type === 'radioGroup' || item.type === 'select') && opts && opts.length > 0 && opts.length <= 6) {
            groups.push({
                key: item.key,
                label: item.label || item.key,
                type: item.type,
                required: Boolean(f?.required ?? item.required),
                options: opts.map((o) => ({
                    value: o.code,
                    label: o.name,
                    selected: String(curVal ?? '') === o.code,
                })),
            });
            continue;
        }
        if (item.type === 'switch') {
            groups.push({
                key: item.key,
                label: item.label || item.key,
                type: 'switch',
                required: Boolean(f?.required ?? item.required),
                options: [
                    { value: true, label: isEn ? 'Yes' : '需要 / 是', selected: curVal === true },
                    { value: false, label: isEn ? 'No' : '不需要 / 否', selected: curVal === false },
                ],
            });
            continue;
        }
        if (item.type === 'stepper') {
            const min = typeof item.props?.min === 'number' ? item.props.min : 1;
            const max = typeof item.props?.max === 'number' ? item.props.max : min + 4;
            const suffix = String(item.props?.suffix || '');
            if (max >= min && max - min <= 5) {
                const nums = [];
                for (let n = min; n <= max; n++) {
                    nums.push({
                        value: n,
                        label: suffix ? `${n}${suffix}` : String(n),
                        selected: Number(curVal) === n,
                    });
                }
                groups.push({
                    key: item.key,
                    label: item.label || item.key,
                    type: 'stepper',
                    required: Boolean(f?.required ?? item.required),
                    options: nums,
                });
            }
        }
    }
    return groups;
}
function synthesizeSpokenExample(items, locale) {
    const isEn = locale === 'en-US';
    const fragments = [];
    for (const item of items.slice(0, 4)) {
        const label = item.label || item.key;
        const opts = (0, slicer_1.extractStaticOptions)(item);
        if (opts && opts.length > 0) {
            const pick = opts.length > 1 ? opts[opts.length - 1] : opts[0];
            fragments.push(isEn ? `${label} is ${pick.name}` : `${label}选${pick.name}`);
            continue;
        }
        if (item.type === 'phone' || /(phone|mobile)/i.test(item.key)) {
            fragments.push(isEn ? 'phone 13800138000' : '手机13800138000');
            continue;
        }
        if (/email/i.test(item.key)) {
            fragments.push(isEn ? 'email demo@example.com' : '邮箱demo@example.test');
            continue;
        }
        if (item.type === 'switch') {
            fragments.push(isEn ? `${label}: yes` : `需要${label.replace(/^是否(需要)?/, '')}`);
            continue;
        }
        if (item.type === 'stepper' || item.type === 'number') {
            const min = typeof item.props?.min === 'number' ? item.props.min : 2;
            const val = Math.max(min, 3);
            const suffix = String(item.props?.suffix || '');
            fragments.push(isEn ? `${label} ${val}` : `${label}${val}${suffix}`);
            continue;
        }
        if (/name/i.test(item.key) && !/company/i.test(item.key)) {
            fragments.push(isEn ? 'my name is Alex Lin' : '我叫林小禾');
            continue;
        }
        if (/(company|org|invoice_title)/i.test(item.key)) {
            fragments.push(isEn ? `${label} Acme Cloud Tech` : `${label}青禾科技有限公司`);
            continue;
        }
        fragments.push(isEn ? `${label}: ...` : `${label}示例内容`);
    }
    return fragments.join(isEn ? ', ' : '，');
}
function buildBeatGuidance(beatTitle, kind, missingItems, pendingForBeat, locale) {
    const isEn = locale === 'en-US';
    if (kind === 'signoff') {
        if (missingItems.length > 0) {
            const names = missingItems.map((i) => i.label || i.key).join(isEn ? ', ' : '、');
            return isEn
                ? `Almost done! Review your summary below and complete: ${names}.`
                : `信息已全部采集完成！请核对下方确认单，并由本人完成：${names}。`;
        }
        return isEn
            ? 'Everything looks great! Review your summary and submit.'
            : '所有信息已核对就绪，确认无误即可一键提交。';
    }
    if (pendingForBeat.length > 0 && missingItems.length === 0) {
        const names = pendingForBeat.map((p) => p.label).join(isEn ? ', ' : '、');
        return isEn
            ? `Please confirm ${names} below to continue.`
            : `请先轻点确认下方的「${names}」，确认后自动进入下一步。`;
    }
    const focus = missingItems.slice(0, 3);
    if (focus.length === 0) {
        return isEn ? `${beatTitle} is complete.` : `「${beatTitle}」已完成。`;
    }
    const listStr = focus.map((i) => i.label || i.key).join(isEn ? ', ' : '、');
    const tail = missingItems.length > 3 ? (isEn ? ', etc.' : '等') : '';
    return isEn
        ? `Tell me your ${listStr}${tail} in one sentence, or tap a quick chip below.`
        : `告诉我您的${listStr}${tail}——可以直接说一句话，或轻点下方快捷选项。`;
}
/**
 * 确定性表单采集规划器（0ms，零大模型调用）：
 * 自动分析任意 FormSchema 的拓扑结构（分组、relations 显隐分岔、必填项、本人禁填项），
 * 生成最优节拍（Beats）、分岔剪枝计数、自动口语引导、1ms 快捷芯片与已显影档案胶囊。
 */
function buildFillPlan(schema, runtimeFields, options = {}) {
    const locale = options.locale === 'en-US' ? 'en-US' : 'zh-CN';
    const isEn = locale === 'en-US';
    const dictSet = new Set(options.dictionaryFields || []);
    const critSet = new Set(options.criticalFields || []);
    const pendingList = options.pendingProposals || [];
    const pendingKeySet = new Set(pendingList.map((p) => p.key));
    const touched = options.touchedKeys || new Set();
    const recent = options.recentlyUpdatedKeys || new Set();
    const allItems = (0, slicer_1.collectSchemaItems)(schema);
    const triggerTargets = new Map();
    const triggeredBy = new Map();
    for (const item of allItems) {
        for (const rel of item.relations || []) {
            if (rel && rel.target && rel.effect === 'visible') {
                const tgt = String(rel.target);
                const list = triggerTargets.get(item.key) || [];
                if (!list.includes(tgt))
                    list.push(tgt);
                triggerTargets.set(item.key, list);
                const rev = triggeredBy.get(tgt) || [];
                if (!rev.includes(item.key))
                    rev.push(item.key);
                triggeredBy.set(tgt, rev);
            }
        }
    }
    // 计算被条件分支剪枝跳过的字段
    const prunedFieldKeys = [];
    for (const [tgtKey] of triggeredBy.entries()) {
        const f = runtimeFields[tgtKey];
        const visible = typeof f?.visible === 'boolean' ? f.visible : false;
        if (!visible)
            prunedFieldKeys.push(tgtKey);
    }
    // 构建收集节拍（Beats）与终幕本人确认节拍
    const beats = [];
    const signoffItems = [];
    let totalVisibleExtractable = 0;
    for (let gi = 0; gi < (schema.groups || []).length; gi++) {
        const grp = schema.groups[gi];
        const visibleCollectable = [];
        for (const item of grp.items || []) {
            const f = runtimeFields[item.key];
            const visible = typeof f?.visible === 'boolean' ? f.visible : item.visible !== false;
            const disabled = Boolean(f?.disabled ?? item.disabled);
            if (!visible || disabled)
                continue;
            const policy = (0, slicer_1.classifyFieldPolicy)(item, dictSet);
            if (policy === 'forbidden') {
                signoffItems.push(item);
            }
            else {
                visibleCollectable.push(item);
                totalVisibleExtractable++;
            }
        }
        if (visibleCollectable.length === 0)
            continue;
        // 将同组内超过 4 个字段切分成 3–4 项的自然小节拍，门控字段尽量前置
        const ordered = [...visibleCollectable].sort((a, b) => {
            const aGate = triggerTargets.has(a.key) ? 0 : 1;
            const bGate = triggerTargets.has(b.key) ? 0 : 1;
            const aChild = triggeredBy.has(a.key) ? 1 : 0;
            const bChild = triggeredBy.has(b.key) ? 1 : 0;
            return aChild - bChild || aGate - bGate;
        });
        const chunkSize = ordered.length <= 5 ? ordered.length : 4;
        for (let offset = 0; offset < ordered.length; offset += chunkSize) {
            const chunk = ordered.slice(offset, offset + chunkSize);
            const chunkIdx = Math.floor(offset / chunkSize);
            const baseTitle = grp.title || (isEn ? `Step ${gi + 1}` : `第 ${gi + 1} 部分`);
            const isBranchOnly = chunk.every((i) => triggeredBy.has(i.key));
            const title = isBranchOnly && chunk.length <= 2
                ? chunk.map((i) => i.label || i.key).join(' / ')
                : chunkIdx === 0
                    ? baseTitle
                    : `${baseTitle} (${chunkIdx + 1})`;
            const missingItems = chunk.filter((item) => {
                const f = runtimeFields[item.key];
                const req = Boolean(f?.required ?? item.required);
                const val = f?.value;
                const isUntouchedDefault = !touched.has(item.key) &&
                    triggerTargets.has(item.key) &&
                    item.defaultValue !== undefined &&
                    JSON.stringify(val) === JSON.stringify(item.defaultValue);
                if (isUntouchedDefault)
                    return true;
                return (req && !isItemFilled(item, val)) || Boolean(f?.errMsg);
            });
            const pendingForBeat = pendingList.filter((p) => chunk.some((i) => i.key === p.key));
            const beatDone = missingItems.length === 0 && pendingForBeat.length === 0;
            // 仅对“当前待处理字段 + 门控选项字段”生成快捷芯片，保持焦点清爽
            const chipCandidates = chunk.filter((item) => missingItems.some((m) => m.key === item.key) || triggerTargets.has(item.key));
            beats.push({
                id: `beat_${grp.key || gi}_${chunkIdx}`,
                title,
                kind: isBranchOnly ? 'branch' : 'collect',
                status: beatDone ? 'done' : 'upcoming',
                fieldKeys: chunk.map((i) => i.key),
                missingKeys: missingItems.map((i) => i.key),
                guidance: buildBeatGuidance(title, isBranchOnly ? 'branch' : 'collect', missingItems, pendingForBeat, locale),
                spokenExample: synthesizeSpokenExample(missingItems.length ? missingItems : chunk, locale),
                quickChips: buildQuickChipsForItems(chipCandidates.length ? chipCandidates : chunk, runtimeFields, locale),
                isBranchGate: chunk.some((i) => triggerTargets.has(i.key)),
            });
        }
    }
    // 终幕：登机牌核对与本人主权签收节拍
    const signoffMissing = signoffItems.filter((item) => {
        const f = runtimeFields[item.key];
        return Boolean(f?.required ?? item.required) && !isItemFilled(item, f?.value);
    });
    const signoffTitle = isEn ? 'Review & Sign-Off' : '核对与本人确认';
    beats.push({
        id: 'beat_signoff',
        title: signoffTitle,
        kind: 'signoff',
        status: signoffMissing.length === 0 && beats.every((b) => b.status === 'done') ? 'active' : 'upcoming',
        fieldKeys: signoffItems.map((i) => i.key),
        missingKeys: signoffMissing.map((i) => i.key),
        guidance: buildBeatGuidance(signoffTitle, 'signoff', signoffMissing, [], locale),
        spokenExample: '',
        quickChips: [],
    });
    // 定位当前唯一焦点节拍（activeBeat）
    let activeIndex = beats.findIndex((b) => b.kind !== 'signoff' && b.status !== 'done');
    if (activeIndex < 0)
        activeIndex = beats.length - 1;
    for (let i = 0; i < beats.length; i++) {
        if (i === activeIndex) {
            beats[i].status = 'active';
        }
        else if (beats[i].status !== 'done') {
            beats[i].status = 'upcoming';
        }
    }
    // 构建已显影档案胶囊（crystallizedFields）
    const crystallizedFields = [];
    for (const item of allItems) {
        const f = runtimeFields[item.key];
        const visible = typeof f?.visible === 'boolean' ? f.visible : item.visible !== false;
        if (!visible)
            continue;
        const val = f?.value;
        if (!isItemFilled(item, val))
            continue;
        const policy = (0, slicer_1.classifyFieldPolicy)(item, dictSet);
        const rawDisplay = formatItemDisplay(item, val, locale);
        const dictLabel = options.dictionaryLabelMap?.get(item.key);
        const displayValue = dictLabel || rawDisplay;
        const { isPii, masked } = maskSensitiveValue(item, displayValue);
        crystallizedFields.push({
            key: item.key,
            label: item.label || item.key,
            type: item.type,
            value: val,
            displayValue,
            maskedDisplayValue: masked,
            isPii,
            risk: (0, slicer_1.classifyFieldRisk)(item, critSet),
            required: Boolean(f?.required ?? item.required),
            editable: policy !== 'forbidden' && !f?.disabled && !item.readonly,
            justUpdated: recent.has(item.key),
        });
    }
    const archetype = triggerTargets.size > 0 ? 'branching' : totalVisibleExtractable <= 4 ? 'micro' : 'multi-beat';
    const remainingMissingCount = beats.reduce((sum, b) => sum + b.missingKeys.length, 0) + pendingList.length;
    const estimatedSecondsLeft = remainingMissingCount === 0 ? 0 : Math.max(5, remainingMissingCount * 6);
    return {
        archetype,
        beats,
        activeBeatId: beats[activeIndex].id,
        activeBeat: beats[activeIndex],
        activeBeatIndex: activeIndex,
        prunedFieldKeys,
        prunedFieldCount: prunedFieldKeys.length,
        estimatedSecondsLeft,
        crystallizedFields,
    };
}
