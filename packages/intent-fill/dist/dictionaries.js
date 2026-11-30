"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DictionaryMatcher = void 0;
function createEpochId() {
    const gCrypto = globalThis.crypto;
    if (gCrypto && typeof gCrypto.randomUUID === 'function') {
        return gCrypto.randomUUID();
    }
    return `ep_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}
const normalizeText = (value) => value.normalize('NFKC').replace(/\s+/g, '').toLowerCase();
function flattenOptions(nodes, parentPath = []) {
    const out = [];
    const seen = new Set();
    for (const node of nodes) {
        if (!node || typeof node.code !== 'string' || !node.code.trim() || typeof node.name !== 'string' || !node.name.trim()) {
            throw new Error('字典节点缺少有效的 code 或 name。');
        }
        if (seen.has(node.code)) {
            throw new Error(`字典同级节点代码重复：${node.code}`);
        }
        seen.add(node.code);
        const nextPath = [...parentPath, { code: node.code, name: node.name }];
        if (nextPath.length > 4) {
            throw new Error('字典层级不得超过 4 级。');
        }
        if (Array.isArray(node.children) && node.children.length > 0) {
            out.push(...flattenOptions(node.children, nextPath));
        }
        else {
            const names = [node.name, ...(Array.isArray(node.aliases) ? node.aliases : [])];
            out.push({
                id: JSON.stringify(nextPath.map((n) => n.code)),
                code: node.code,
                label: nextPath.map((n) => n.name).join(' / '),
                path: nextPath,
                names,
            });
        }
    }
    return out;
}
/**
 * 确定性字典原话匹配器（移植并类型化自 SLM DictionaryState）：
 * - 选项代码只来自显式加载的版本化字典，绝不由模型编造；
 * - 支持别名归一化匹配、多候选歧义确认与过期令牌防误选。
 */
class DictionaryMatcher {
    constructor(fields = []) {
        this.definitions = {};
        this.records = {};
        this.sequence = 0;
        this.epoch = createEpochId();
        this.fields = [...new Set(fields)];
    }
    ensureField(key) {
        if (!this.fields.includes(key))
            this.fields.push(key);
    }
    load(bundle) {
        if (!bundle || bundle.version !== 1 || !bundle.source || !bundle.dictionaries) {
            throw new Error('字典包格式无效（需要 version: 1、source 与 dictionaries）。');
        }
        for (const [key, def] of Object.entries(bundle.dictionaries)) {
            this.ensureField(key);
            if (!def || !def.version || !Array.isArray(def.options) || def.options.length === 0) {
                throw new Error(`字典字段 ${key} 缺少有效 version 或 options。`);
            }
            const flat = flattenOptions(def.options);
            this.definitions[key] = {
                source: bundle.source,
                version: def.version,
                options: flat,
            };
            if (this.records[key]) {
                this.records[key] = { raw: this.records[key].raw };
            }
        }
        this.sequence++;
    }
    capture(key, raw) {
        const clean = String(raw || '').trim();
        if (!clean || clean.length > 200) {
            throw new Error(`字段 ${key} 的原话文本必须为 1–200 字。`);
        }
        this.ensureField(key);
        if (this.records[key]?.raw !== clean) {
            this.records[key] = { raw: clean };
            this.sequence++;
        }
        return this.state(key);
    }
    clear(key) {
        delete this.records[key];
        this.sequence++;
    }
    clearAll() {
        this.records = {};
        this.sequence++;
    }
    state(key) {
        if (!this.fields.includes(key))
            return null;
        const record = this.records[key];
        const raw = record?.raw || '';
        const def = this.definitions[key];
        const options = def?.options || [];
        const norm = raw ? normalizeText(raw) : '';
        const candidates = norm
            ? options.filter((opt) => opt.names.some((n) => normalizeText(n) === norm))
            : [];
        const selected = (record?.choice ? options.find((o) => o.id === record.choice) : null) ||
            (candidates.length === 1 ? candidates[0] : null);
        const status = !raw
            ? 'missing'
            : !def
                ? 'awaiting_dictionary'
                : selected
                    ? 'resolved'
                    : candidates.length > 1
                        ? 'awaiting_confirmation'
                        : 'unmatched';
        return {
            key,
            raw,
            status,
            token: `${this.epoch}:${this.sequence}`,
            code: selected?.code ?? null,
            label: selected?.label ?? null,
            value: selected ? (selected.path.length > 1 ? selected.path : selected.code) : null,
            source: def?.source ?? null,
            version: def?.version ?? null,
            candidates: candidates.map((c) => ({ id: c.id, code: c.code, label: c.label, path: c.path })),
        };
    }
    choose(key, candidateId, token) {
        if (token !== `${this.epoch}:${this.sequence}`) {
            throw new Error('字典候选令牌已过期，请基于最新候选重新确认。');
        }
        const def = this.definitions[key];
        const rec = this.records[key];
        if (!def || !rec?.raw) {
            throw new Error(`字段 ${key} 尚未加载字典或缺少原话。`);
        }
        const hit = def.options.find((o) => o.id === candidateId);
        if (!hit) {
            throw new Error(`无效的字典候选项：${candidateId}`);
        }
        this.records[key] = { raw: rec.raw, choice: hit.id };
        this.sequence++;
        return this.state(key);
    }
    allStates() {
        return this.fields.map((k) => this.state(k)).filter(Boolean);
    }
}
exports.DictionaryMatcher = DictionaryMatcher;
