"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEMO_VAULT_SNAPSHOT = void 0;
exports.resolveVaultSnapshot = resolveVaultSnapshot;
exports.clearBrowserVault = clearBrowserVault;
exports.matchVaultToState = matchVaultToState;
exports.saveStateToVaultProvider = saveStateToVaultProvider;
const providers_1 = require("../providers");
const CANONICAL_ALIASES = {
    full_name: ['full_name', 'name', 'applicant_name', 'user_name', 'staff_name', 'employee_name', 'contact_name_self', 'legal_rep', 'holder_name'],
    mobile: ['mobile', 'phone', 'cellphone', 'tel', 'contact_phone_self', 'applicant_mobile', 'staff_mobile'],
    email: ['email', 'work_email', 'personal_email', 'contact_email', 'applicant_email'],
    address: ['address', 'home_address', 'residence_address', 'living_address'],
    edu: ['edu', 'education', 'highest_edu'],
    edctDgr: ['edctDgr', 'degree', 'highest_degree'],
    marriage: ['marriage', 'marital_status'],
    work_status: ['work_status', 'employment_status', 'occupation_type'],
    company: ['company', 'company_name', 'employer', 'org_name', 'dept_company'],
    indiv_emp_type: ['indiv_emp_type', 'company_type', 'org_type'],
    work_start_time: ['work_start_time', 'join_year', 'hire_year'],
    company_address: ['company_address', 'office_address', 'work_address'],
};
const DEFAULT_BROWSER_PROVIDER = (0, providers_1.createBrowserLocalVaultProvider)();
/** 仅由演示壳按需显式启用的体验数据（生产内核绝不自动注入） */
exports.DEMO_VAULT_SNAPSHOT = {
    ownerLabel: '演示资料袋（林小禾）',
    sourceKind: 'demo_seed',
    updatedAt: '2026-12-01T00:00:00.000Z',
    entries: {
        full_name: { canonicalKey: 'full_name', label: '姓名', value: '林小禾', displayValue: '林小禾', updatedAt: '2026-12-01' },
        mobile: { canonicalKey: 'mobile', label: '本人手机号', value: '13800138000', displayValue: '13800138000', isPii: true, updatedAt: '2026-12-01' },
        email: { canonicalKey: 'email', label: '常用邮箱', value: 'linxiaohe@example.test', displayValue: 'linxiaohe@example.test', updatedAt: '2026-12-01' },
        address: {
            canonicalKey: 'address',
            label: '常住地址',
            value: '广东省珠海市香洲区华发新城',
            displayValue: '广东省珠海市香洲区华发新城',
            updatedAt: '2026-12-01',
        },
        edu: { canonicalKey: 'edu', label: '最高学历', value: '大学本科', displayValue: '大学本科', updatedAt: '2026-12-01' },
        edctDgr: { canonicalKey: 'edctDgr', label: '最高学位', value: '学士', displayValue: '学士', updatedAt: '2026-12-01' },
        marriage: { canonicalKey: 'marriage', label: '婚姻状况', value: '已婚', displayValue: '已婚', updatedAt: '2026-12-01' },
        work_status: {
            canonicalKey: 'work_status',
            label: '就业状况',
            value: '专业技术人员',
            displayValue: '专业技术人员',
            updatedAt: '2026-12-01',
        },
        company: {
            canonicalKey: 'company',
            label: '单位名称',
            value: '腾讯科技（深圳）有限公司',
            displayValue: '腾讯科技（深圳）有限公司',
            updatedAt: '2026-12-01',
        },
        indiv_emp_type: {
            canonicalKey: 'indiv_emp_type',
            label: '单位性质',
            value: '民营/私营企业',
            displayValue: '民营/私营企业',
            updatedAt: '2026-12-01',
        },
        work_start_time: { canonicalKey: 'work_start_time', label: '入职年份', value: '2021', displayValue: '2021', updatedAt: '2026-12-01' },
        company_address: {
            canonicalKey: 'company_address',
            label: '单位所在地',
            value: '广东省深圳市南山区海天二路33号',
            displayValue: '广东省深圳市南山区海天二路33号',
            updatedAt: '2026-12-01',
        },
    },
};
function maskSensitive(raw, isPii) {
    if (!isPii)
        return raw;
    if (/^1[3-9]\d{9}$/.test(raw))
        return `${raw.slice(0, 3)}****${raw.slice(-4)}`;
    if (raw.length >= 12)
        return `${raw.slice(0, 4)}****${raw.slice(-4)}`;
    return raw;
}
function resolveVaultSnapshot(provider, opts = {}) {
    const fromInjected = provider?.getSnapshot();
    if (fromInjected && Object.keys(fromInjected.entries).length > 0)
        return fromInjected;
    const fromBrowser = DEFAULT_BROWSER_PROVIDER.getSnapshot();
    if (fromBrowser && Object.keys(fromBrowser.entries).length > 0)
        return fromBrowser;
    return opts.allowDemoSeed ? exports.DEMO_VAULT_SNAPSHOT : null;
}
function clearBrowserVault(provider) {
    if (provider?.clear)
        provider.clear();
    else
        DEFAULT_BROWSER_PROVIDER.clear?.();
}
function resolveCanonicalKey(field) {
    const fk = field.key;
    for (const [canon, aliases] of Object.entries(CANONICAL_ALIASES)) {
        if (aliases.includes(fk))
            return canon;
    }
    const combined = `${field.key} ${field.label}`;
    if (/(contact|emergency|紧急|配偶|spouse)/i.test(combined))
        return null;
    if (/姓名|申请人|报销人|出差人/.test(field.label))
        return 'full_name';
    if (/手机号|手机|联系电话/.test(field.label))
        return 'mobile';
    if (/邮箱/.test(field.label))
        return 'email';
    if (/常住地址|居住地址/.test(field.label))
        return 'address';
    if (/单位名称|所在公司|公司名称|所属公司/.test(field.label))
        return 'company';
    if (/单位所在地|办公地址|单位地址/.test(field.label))
        return 'company_address';
    return null;
}
function resolveValueForField(field, entry) {
    if (Array.isArray(field.options) && field.options.length > 0) {
        const exact = field.options.find((o) => o.code === entry.value || o.name === entry.value || o.name === entry.displayValue);
        if (exact)
            return { value: exact.code, display: exact.name };
        const fuzzy = field.options.find((o) => o.name.includes(entry.displayValue) || entry.displayValue.includes(o.name));
        if (fuzzy)
            return { value: fuzzy.code, display: fuzzy.name };
        return null;
    }
    return { value: entry.value, display: entry.displayValue };
}
function matchVaultToState(state, vault, prevSelection) {
    if (!vault || !vault.entries)
        return null;
    const allFields = (state.allGroups || []).flatMap((g) => g.fields || []).filter((f) => !f.isSovereign);
    const settledKeys = new Set();
    for (const f of allFields) {
        if (f.tier === 'verified' || (f.displayValue && f.tier !== 'hypothesis' && f.tier !== 'conflict')) {
            settledKeys.add(f.key);
        }
    }
    const matched = [];
    const willRevealWork = Boolean(vault.entries.work_status && !settledKeys.has('work_status'));
    const workChildKeys = new Set(['company', 'indiv_emp_type', 'work_start_time', 'company_address']);
    for (const f of allFields) {
        if (settledKeys.has(f.key))
            continue;
        if (!f.visible && !(willRevealWork && workChildKeys.has(f.key)))
            continue;
        const canon = resolveCanonicalKey(f);
        if (!canon)
            continue;
        const entry = vault.entries[canon];
        if (!entry)
            continue;
        const resolved = resolveValueForField(f, entry);
        if (!resolved)
            continue;
        const isPii = Boolean(f.isPii || entry.isPii);
        const selected = prevSelection && prevSelection.has(f.key) ? Boolean(prevSelection.get(f.key)) : true;
        matched.push({
            fieldKey: f.key,
            canonicalKey: canon,
            label: f.label,
            resolvedValue: resolved.value,
            displayValue: resolved.display,
            maskedValue: maskSensitive(resolved.display, isPii),
            isPii,
            selected,
        });
    }
    const selectedKeys = new Set(matched.filter((m) => m.selected).map((m) => m.fieldKey));
    const requiredFields = allFields.filter((f) => f.required && (f.visible || (willRevealWork && workChildKeys.has(f.key))));
    const deltaLabels = requiredFields
        .filter((f) => !settledKeys.has(f.key) && !selectedKeys.has(f.key))
        .map((f) => f.label);
    return {
        sourceKind: vault.sourceKind,
        ownerLabel: vault.ownerLabel,
        matched,
        deltaLabels,
        totalRequired: requiredFields.length,
        alreadySettled: requiredFields.filter((f) => settledKeys.has(f.key)).length,
    };
}
function saveStateToVaultProvider(state, provider) {
    const target = provider?.saveRecords ? provider : DEFAULT_BROWSER_PROVIDER;
    if (!target.saveRecords)
        return 0;
    const entries = {};
    const now = new Date().toISOString();
    for (const grp of state.allGroups || []) {
        for (const f of grp.fields || []) {
            if (f.isSovereign || !f.visible)
                continue;
            if (f.tier !== 'verified' && !f.displayValue)
                continue;
            const canon = resolveCanonicalKey(f);
            if (!canon)
                continue;
            const rawVal = f.displayValue || String(f.value ?? '').trim();
            if (!rawVal)
                continue;
            entries[canon] = {
                canonicalKey: canon,
                label: f.label,
                value: rawVal,
                displayValue: rawVal,
                isPii: f.isPii,
                updatedAt: now,
            };
        }
    }
    if (Object.keys(entries).length === 0)
        return 0;
    return target.saveRecords(entries, entries.full_name?.displayValue);
}
