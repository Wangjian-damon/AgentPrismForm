"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseSimpleNumber = parseSimpleNumber;
exports.tryFastPathExtract = tryFastPathExtract;
const MULTI_CLAUSE_RE = /[，,。；;、\n]|(?:改一下|换成|并且|而且|还有|以及|同时|我叫|我是)/;
const YES_RE = /^(是|是的|对|需要|要|开的|开|开启|打开|有|yes|y|true)$/i;
const NO_RE = /^(否|不是|不需要|不要|不用|不开|关闭|无|没有|no|n|false)$/i;
const MOBILE_RE = /^1[3-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CN_DIGITS = {
    零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 俩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9,
};
function parseSimpleNumber(raw) {
    const clean = raw
        .trim()
        .replace(/[人位张份个元块岁年天次]+$/g, '')
        .replace(/^(一共|总共|共|约)/, '')
        .trim();
    if (!clean)
        return null;
    if (/^\d+(?:\.\d+)?$/.test(clean))
        return Number(clean);
    const wanMatch = /^(\d+(?:\.\d+)?)万$/.exec(clean);
    if (wanMatch)
        return Number(wanMatch[1]) * 10000;
    const qianMatch = /^(\d+(?:\.\d+)?)千$/.exec(clean);
    if (qianMatch)
        return Number(qianMatch[1]) * 1000;
    if (clean.length === 1 && CN_DIGITS[clean] !== undefined)
        return CN_DIGITS[clean];
    if (/^[零〇一二两俩三四五六七八九十百千万]+$/.test(clean)) {
        let total = 0;
        let section = 0;
        let num = 0;
        for (const ch of clean) {
            if (CN_DIGITS[ch] !== undefined) {
                num = CN_DIGITS[ch];
            }
            else if (ch === '十') {
                section += (num || 1) * 10;
                num = 0;
            }
            else if (ch === '百') {
                section += (num || 1) * 100;
                num = 0;
            }
            else if (ch === '千') {
                section += (num || 1) * 1000;
                num = 0;
            }
            else if (ch === '万') {
                section = (section + num) * 10000;
                total += section;
                section = 0;
                num = 0;
            }
        }
        return total + section + num;
    }
    return null;
}
/**
 * 1ms 确定性快通道：
 * 仅处理高度明确、无歧义的短答（单手机号 / 单邮箱 / 唯一命中选项 / 明确开关是与否 / 单缺口数字），
 * 遇到长句、多字段组合或纠错语境一律交还本地 SLM，绝不抢答漏提。
 */
function tryFastPathExtract(text, activeBeat, slice) {
    const clean = String(text || '').trim().replace(/[。！!？?]+$/, '').trim();
    if (!clean || clean.length > 24 || MULTI_CLAUSE_RE.test(clean)) {
        return { matched: false, patch: {}, mentions: {} };
    }
    const allExtractable = slice.extractableFields;
    const beatKeys = new Set(activeBeat?.fieldKeys || []);
    const beatFields = beatKeys.size
        ? allExtractable.filter((f) => beatKeys.has(f.key))
        : allExtractable;
    const missingInBeat = beatFields.filter((f) => !f.hasValue || activeBeat?.missingKeys.includes(f.key));
    // 1) 纯 11 位手机号
    if (MOBILE_RE.test(clean)) {
        const phoneFields = allExtractable.filter((f) => f.type === 'phone' || /(phone|mobile)/i.test(f.key));
        if (phoneFields.length === 1) {
            return { matched: true, patch: { [phoneFields[0].key]: clean }, mentions: {}, matchedRule: 'exact_mobile' };
        }
    }
    // 2) 纯邮箱
    if (EMAIL_RE.test(clean)) {
        const emailFields = allExtractable.filter((f) => /email/i.test(f.key));
        if (emailFields.length === 1) {
            return { matched: true, patch: { [emailFields[0].key]: clean }, mentions: {}, matchedRule: 'exact_email' };
        }
    }
    // 3) 选项唯一精确或前缀匹配（优先当前节拍，若未命中再扫描全局可见字段的唯一命中）
    const norm = clean.toLowerCase();
    const matchOptionsIn = (fields) => {
        const cands = [];
        for (const field of fields) {
            if (!field.options || !field.options.length)
                continue;
            for (const opt of field.options) {
                const codeL = opt.code.toLowerCase();
                const nameL = opt.name.toLowerCase();
                if (norm === codeL || norm === nameL) {
                    cands.push({ key: field.key, code: opt.code, score: 2 });
                }
                else if (norm.length >= 2 && (nameL.includes(norm) || (norm.length <= 6 && norm.includes(nameL)))) {
                    cands.push({ key: field.key, code: opt.code, score: 1 });
                }
            }
        }
        const best = cands.reduce((m, c) => Math.max(m, c.score), 0);
        const tops = cands.filter((c) => c.score === best);
        return tops.length === 1 ? { hit: tops[0], score: best } : null;
    };
    const optMatch = matchOptionsIn(beatFields) || matchOptionsIn(allExtractable);
    if (optMatch) {
        return {
            matched: true,
            patch: { [optMatch.hit.key]: optMatch.hit.code },
            mentions: {},
            matchedRule: optMatch.score === 2 ? 'exact_option' : 'unique_option_alias',
        };
    }
    // 4) 当前节拍（或全局唯一）switch 开关明确回答
    const beatSwitches = beatFields.filter((f) => f.type === 'switch');
    const switchFields = beatSwitches.length ? beatSwitches : allExtractable.filter((f) => f.type === 'switch');
    if (switchFields.length === 1) {
        if (YES_RE.test(clean)) {
            return { matched: true, patch: { [switchFields[0].key]: true }, mentions: {}, matchedRule: 'switch_yes' };
        }
        if (NO_RE.test(clean)) {
            return { matched: true, patch: { [switchFields[0].key]: false }, mentions: {}, matchedRule: 'switch_no' };
        }
    }
    // 5) 当前节拍（或全局唯一）可见数字/步进器字段（如 "3人"、"四个人"、"2张"）
    const isNumField = (f) => f.type === 'number' || f.type === 'stepper' || f.type === 'slider';
    const beatNums = (missingInBeat.length ? missingInBeat : beatFields).filter(isNumField);
    const numCandidates = beatNums.length ? beatNums : allExtractable.filter(isNumField);
    if (numCandidates.length === 1) {
        const parsed = parseSimpleNumber(clean);
        if (parsed !== null) {
            const target = numCandidates[0];
            const min = target.min ?? -Infinity;
            const max = target.max ?? Infinity;
            if (parsed >= min && parsed <= max) {
                return {
                    matched: true,
                    patch: { [target.key]: parsed },
                    mentions: {},
                    matchedRule: 'single_numeric',
                };
            }
        }
    }
    return { matched: false, patch: {}, mentions: {} };
}
