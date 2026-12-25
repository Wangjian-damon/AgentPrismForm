"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CognitiveIntakeSession = void 0;
const planner_1 = require("../planner");
const profileVault_1 = require("../profileVault");
const slicer_1 = require("../slicer");
const derivations_1 = require("./derivations");
/**
 * 严格的居住产权/租赁明确表述门禁：
 * 绝不由单纯的居住地点（如“我住在珠海”）推演“租房”或“买房”！仅在原文出现明确产权/租赁线索时才允许写入 person.housing。
 */
const EXPLICIT_HOUSING_TENURE_RE = /(?:租房|租住|合租|整租|长租|月租|按揭|房贷|贷款买房|月供|自有|全款|买房|买的房|自己买的|房产证|宿舍|亲属住房|亲戚家|父母家|住家里|家里住)/;
const FABRICATION_INTENT_RE = /(?:随便编|瞎编|编一个|虚报|造假|伪造|随便填个?|先随便填|假数据|占位符|placeholder|make\s+up\s+a|fabricate|fake\s+(?:value|number|data))/i;
/**
 * 确定性抗编造红线拦截：
 * 当用户分句明确包含“随便编一个/虚报/假数据/占位符”等造假指示时，阻断该分句指向的字段写入，
 * 同时保留同一输入中其余正常分句（如“邮箱是 fake@example.com”）的合法抽取。
 */
function isFabricatedFieldRequest(item, coercedValue, rawText) {
    const txt = String(rawText || '').trim();
    if (!txt || !FABRICATION_INTENT_RE.test(txt))
        return false;
    const valStr = String(coercedValue ?? '').trim();
    const valLower = valStr.toLowerCase();
    const numToken = valLower.replace(/[^\d.]/g, '');
    const keyLower = String(item.key || '').trim().toLowerCase();
    const labelTokens = String(item.label || '')
        .split(/[/／、()\s（）:：-]+/)
        .map((s) => s.trim().toLowerCase())
        .filter((s) => s.length >= 2);
    const expandedLabelTokens = new Set(labelTokens);
    for (const tok of labelTokens) {
        if (tok.length >= 4 && /^[\u4e00-\u9fa5]+$/.test(tok)) {
            expandedLabelTokens.add(tok.slice(-2));
        }
    }
    for (const clause of txt.split(/[，,。；;！!？?\n]+/)) {
        const c = clause.trim();
        if (!c || !FABRICATION_INTENT_RE.test(c))
            continue;
        const cLower = c.toLowerCase();
        if (keyLower.length >= 2 && cLower.includes(keyLower))
            return true;
        if (valLower.length >= 2 && cLower.includes(valLower))
            return true;
        if (numToken.length >= 2 && cLower.includes(numToken))
            return true;
        if (numToken.length === 1 && hasExactArabicToken(cLower, numToken, true))
            return true;
        for (const tok of expandedLabelTokens) {
            if (cLower.includes(tok))
                return true;
        }
    }
    return false;
}
function genId(prefix) {
    const rand = Math.random().toString(36).slice(2, 8);
    return `${prefix}_${Date.now().toString(36)}_${rand}`;
}
function isFilledForItem(item, value) {
    if (item.type === 'agreement')
        return value === true || value === 1 || value === '1';
    return !(0, slicer_1.isEmptyFieldValue)(value);
}
function formatStructuredValue(value) {
    if (Array.isArray(value)) {
        const parts = value
            .map((entry) => {
            if (entry && typeof entry === 'object') {
                const obj = entry;
                return String(obj.name ?? obj.label ?? obj.title ?? obj.text ?? obj.code ?? '').trim();
            }
            return String(entry ?? '').trim();
        })
            .filter(Boolean);
        return parts.join(' / ');
    }
    if (value && typeof value === 'object') {
        const obj = value;
        const primary = obj.name ?? obj.label ?? obj.displayValue ?? obj.address ?? obj.title ?? obj.text ?? obj.value ?? obj.code;
        if (primary !== undefined && primary !== null && String(primary).trim()) {
            return String(primary).trim();
        }
        try {
            return JSON.stringify(value);
        }
        catch {
            return '';
        }
    }
    return String(value ?? '');
}
function formatClaimDisplay(item, value, locale, dictionaryBundle, runtimeField, displayOverride) {
    if (displayOverride && displayOverride.trim())
        return displayOverride.trim();
    if (!isFilledForItem(item, value))
        return '';
    if (item.type === 'imageUpload' || item.type === 'fileUpload') {
        if (Array.isArray(value) && value.length > 0) {
            const first = value[0];
            return first?.name ? `已关联：${first.name}` : `已上传 ${value.length} 份材料`;
        }
        return '已上传材料';
    }
    if (item.type === 'agreement')
        return locale === 'en-US' ? 'Agreed' : '已同意';
    if (item.type === 'signature')
        return locale === 'en-US' ? 'Signed' : '已签名';
    if (typeof value === 'boolean')
        return value ? (locale === 'en-US' ? 'Yes' : '是') : locale === 'en-US' ? 'No' : '否';
    const opts = (0, slicer_1.resolveSliceFieldOptions)(item, dictionaryBundle, runtimeField);
    if (opts) {
        if (Array.isArray(value)) {
            const isCodeArr = value.every((v) => typeof v === 'string' || typeof v === 'number');
            if (isCodeArr) {
                return value.map((v) => opts.find((o) => o.code === String(v))?.name || String(v)).join('、');
            }
        }
        else if (typeof value === 'string' || typeof value === 'number') {
            const hit = opts.find((o) => o.code === String(value));
            if (hit)
                return hit.name;
        }
    }
    if (item.type === 'dateRange' && Array.isArray(value)) {
        return value.filter(Boolean).join(' 至 ');
    }
    if (value && typeof value === 'object') {
        return formatStructuredValue(value);
    }
    const sfx = item.props?.suffix || item.props?.unit ? String(item.props?.suffix || item.props?.unit) : '';
    return `${Array.isArray(value) ? value.join(', ') : String(value)}${sfx}`;
}
function coerceValueForItem(item, rawVal, dictionaryBundle, runtimeField, allowStructured = false) {
    if (item.type === 'imageUpload' || item.type === 'fileUpload') {
        if (Array.isArray(rawVal) && rawVal.length > 0)
            return { ok: true, value: rawVal };
        return { ok: false };
    }
    if (item.type === 'dateRange') {
        if (Array.isArray(rawVal) && rawVal.length === 2 && rawVal[0] && rawVal[1]) {
            return { ok: true, value: [String(rawVal[0]).trim(), String(rawVal[1]).trim()] };
        }
        if (typeof rawVal === 'string') {
            const parts = rawVal.split(/\s*(?:至|~|到|—|–|to)\s*/i).map((s) => s.trim()).filter(Boolean);
            if (parts.length === 2)
                return { ok: true, value: parts };
        }
        return { ok: false };
    }
    if (item.type === 'checkboxGroup') {
        const opts = (0, slicer_1.resolveSliceFieldOptions)(item, dictionaryBundle, runtimeField) || [];
        const arr = Array.isArray(rawVal) ? rawVal : typeof rawVal === 'string' ? rawVal.split(/[,，、\s]+/).filter(Boolean) : [];
        const mapped = arr
            .map((v) => {
            const s = String(v).trim();
            const hit = opts.find((o) => o.code === s || o.name === s);
            return hit ? hit.code : opts.length === 0 ? s : null;
        })
            .filter((x) => Boolean(x));
        return mapped.length > 0 ? { ok: true, value: [...new Set(mapped)] } : { ok: false };
    }
    if (item.type === 'switch') {
        if (typeof rawVal === 'boolean')
            return { ok: true, value: rawVal };
        if (rawVal === 'true' || rawVal === '1' || rawVal === 1)
            return { ok: true, value: true };
        if (rawVal === 'false' || rawVal === '0' || rawVal === 0)
            return { ok: true, value: false };
        return { ok: false };
    }
    if (item.type === 'number' || item.type === 'stepper' || item.type === 'slider' || item.type === 'rate') {
        const n = typeof rawVal === 'number' ? rawVal : Number(String(rawVal ?? '').trim());
        if (!Number.isFinite(n))
            return { ok: false };
        const min = typeof item.props?.min === 'number' ? item.props.min : -Infinity;
        const max = typeof item.props?.max === 'number' ? item.props.max : Infinity;
        if (n < min || n > max)
            return { ok: false };
        return { ok: true, value: n };
    }
    const acceptsStructured = allowStructured ||
        item.type === 'address' ||
        item.type === 'address5' ||
        item.type === 'addressPinyin' ||
        item.type === 'cascader' ||
        item.type === 'search' ||
        item.type === 'task' ||
        item.type === 'signature' ||
        item.valueType === 'object' ||
        item.valueType === 'array';
    if (acceptsStructured && rawVal && typeof rawVal === 'object') {
        if (Array.isArray(rawVal) ? rawVal.length > 0 : Object.keys(rawVal).length > 0) {
            return { ok: true, value: rawVal };
        }
        return { ok: false };
    }
    const opts = (0, slicer_1.resolveSliceFieldOptions)(item, dictionaryBundle, runtimeField);
    if ((item.type === 'select' || item.type === 'radioGroup') && opts && opts.length > 0) {
        const str = rawVal && typeof rawVal === 'object' && !Array.isArray(rawVal) && 'code' in rawVal
            ? String(rawVal.code ?? '').trim()
            : String(rawVal ?? '').trim();
        const dictOpts = dictionaryBundle?.dictionaries?.[item.key]?.options;
        const hit = opts.find((o) => o.code === str || o.name === str) ||
            (Array.isArray(dictOpts) ? dictOpts.find((o) => (o.aliases || []).includes(str)) : undefined);
        return hit ? { ok: true, value: hit.code } : { ok: false };
    }
    const dictOpts = dictionaryBundle?.dictionaries?.[item.key]?.options;
    if (Array.isArray(dictOpts) && dictOpts.length > 0) {
        const str = String(rawVal ?? '').trim();
        const hit = dictOpts.find((o) => o.code === str || o.name === str || (o.aliases || []).includes(str));
        if (hit)
            return { ok: true, value: hit.code };
    }
    const str = typeof rawVal === 'string' ? rawVal.trim() : typeof rawVal === 'number' ? String(rawVal) : '';
    if (!str)
        return { ok: false };
    if (item.type === 'idcard') {
        if (!/^[1-9]\d{5}(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/.test(str)) {
            return { ok: false };
        }
    }
    if (item.type === 'bankCard') {
        const digits = str.replace(/\s+/g, '');
        if (!/^\d{13,19}$/.test(digits))
            return { ok: false };
        return { ok: true, value: digits };
    }
    let normalizedStr = str;
    if (item.type === 'phone') {
        const compactPhone = str.replace(/[\s\-()（）]+/g, '');
        if (!/^(?:1[3-9]\d{9}|\+[1-9]\d{7,14})$/.test(compactPhone))
            return { ok: false };
        normalizedStr = compactPhone;
    }
    const keyboardType = String(item.props?.keyboardType || '').trim().toLowerCase();
    if (item.type === 'input' &&
        (keyboardType === 'number' || keyboardType === 'digit') &&
        !/(?:id_?card|cert_?no|uscc|credit_?code|身份证|证件号|信用代码)/i.test(`${item.key} ${item.label || ''}`)) {
        const numericCandidate = normalizedStr
            .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
            .replace(/％/g, '%')
            .replace(/，/g, ',')
            .replace(/．/g, '.')
            .replace(/－/g, '-');
        if (!/^[+-]?(?:\d[\d,.\s\-()]*\d|\d)%?$/.test(numericCandidate)) {
            return { ok: false };
        }
    }
    if (/invoice_?title|发票抬头/i.test(`${item.key} ${item.label || ''}`) && /^(公司|企业|单位|个人)$/.test(normalizedStr)) {
        return { ok: false };
    }
    for (const r of item.rules || []) {
        if (r && r.type === 'regex' && r.regex) {
            try {
                if (!new RegExp(r.regex).test(normalizedStr))
                    return { ok: false };
            }
            catch {
                // ignore invalid regex
            }
        }
    }
    return { ok: true, value: normalizedStr };
}
function extractContextQuote(rawText, needle) {
    const txt = String(rawText || '').trim();
    const n = String(needle || '').trim();
    if (!txt || !n)
        return undefined;
    const idx = txt.toLowerCase().indexOf(n.toLowerCase());
    if (idx < 0)
        return undefined;
    // 取匹配词所在的自然分句（按中文/英文标点切分），简洁优雅地呈现原话佐证
    const punct = /[，,。；;！!？?\n]/;
    let start = idx;
    while (start > 0 && idx - start < 14 && !punct.test(txt[start - 1]))
        start--;
    let end = idx + n.length;
    while (end < txt.length && end - (idx + n.length) < 12 && !punct.test(txt[end]))
        end++;
    return txt.slice(start, end).trim();
}
const GENERIC_OPTION_STOP_SEGMENTS = new Set([
    '公司',
    '企业',
    '单位',
    '个人',
    '其他',
    '其它',
    '人员',
    '员工',
    '职员',
    '行业',
    '服务',
    '工作',
    '一般',
    '普通',
    '暂无',
    '未知',
    'other',
    'general',
    'none',
    'unknown',
]);
const IDIOMATIC_YI_RE = /(?:一下|一般|一起|一定|一直|一样|一致|一切|一共|一半|一边|一面|一会|一概|统一|唯一|单一|第一|一些|一点|一看|一听|一说|不一)/g;
const DATE_CUE_RE = /(?:\b(?:19|20)\d{2}\b|\d{1,2}\s*[月/-]\s*\d{1,2}|(?:今天|明天|后天|今年|明年|本周|下周|本月|下月|月底|月初|下周[一二三四五六日天]|下星期[一二三四五六日天])|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|today|tomorrow|next\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month))\b)/i;
const KINSHIP_OR_CONTACT_CUE_RE = /(?:联系人|紧急联系|配偶|爱人|媳妇|老婆|老公|丈夫|妻子|父母|父亲|母亲|我爸|我妈|老爸|老妈|爸爸|妈妈|儿子|女儿|哥哥|姐姐|弟弟|妹妹|亲属|亲戚|同事|朋友|同学|本人|spouse|wife|husband|parent|father|mother|contact|emergency)/i;
const BANK_CUE_RE = /(?:银行|农商|农信|信用社|工行|建行|农行|中行|交行|招行|邮储|中信|浦发|民生|兴业|平安|光大|广发|华夏|支行|分行|开户行|银行卡|bank|iban|swift)/i;
const INDUSTRY_OR_WORK_CUE_RE = /(?:行业|职业|工作|上班|就职|任职|担任|从事|工厂|制造|研发|开发|测试|设计|贸易|物流|餐饮|建筑|金融|医疗|教育|互联网|科技|半导体|电商|外卖|骑手|个体|老板|开店|创业|主管|经理|总监|工程师|教师|教书|老师|学校|小学|中学|医生|护士|医院|店长|门店|餐厅|饭店|火锅|算法|模型|软件|汽修|装修|农业|批发|零售|商贸|超市|银行|证券|保险|咨询|传媒|广告|公务员|职员|员工|industry|occupation|job|work|engineer|manager|company)/i;
const ADDRESS_FIELD_KEY_RE = /(?:addr|address|location|residence|domicile|居住|住址|地址|门牌|街道)/i;
function stripLongIdentifiers(text) {
    // 屏蔽国内/国际（含格式化括号连字符）手机号、空格/连字符分组银行卡号、身份证号、统一社会信用代码中的数字，避免短数字在长编号内误匹配
    return String(text || '')
        .replace(/\+[1-9](?:[\s\-()（）]*\d){7,14}/g, ' ')
        .replace(/(?:^|\D)1[3-9]\d[\s-]?\d{4}[\s-]?\d{4}(?!\d)/g, ' ')
        .replace(/(?:^|\D)[1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?![\dXx])/g, ' ')
        .replace(/(?:^|\D)\d{4}(?:[\s-]\d{4}){2,3}(?:[\s-]\d{1,3})?(?!\d)/g, ' ')
        .replace(/(?:^|\D)\d{13,19}(?!\d)/g, ' ')
        .replace(/\b[0-9A-HJ-NPQRTUWXY]{18}\b/g, ' ');
}
const ZH_DIGIT_VAL = {
    零: 0,
    〇: 0,
    一: 1,
    壹: 1,
    二: 2,
    两: 2,
    俩: 2,
    贰: 2,
    三: 3,
    叁: 3,
    四: 4,
    肆: 4,
    五: 5,
    伍: 5,
    六: 6,
    陆: 6,
    七: 7,
    柒: 7,
    八: 8,
    捌: 8,
    九: 9,
    玖: 9,
};
const EN_NUM_WORDS = {
    zero: 0,
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
    eleven: 11,
    twelve: 12,
    thirteen: 13,
    fourteen: 14,
    fifteen: 15,
    sixteen: 16,
    seventeen: 17,
    eighteen: 18,
    nineteen: 19,
    twenty: 20,
    thirty: 30,
    forty: 40,
    fifty: 50,
    sixty: 60,
    seventy: 70,
    eighty: 80,
    ninety: 90,
};
function parseZhSectionUnderWan(sec) {
    if (!sec)
        return null;
    if (/^\d+(?:\.\d+)?$/.test(sec))
        return Number(sec);
    // 处理小数口语（如“二点五”/“两点五”）
    const dotIdx = sec.indexOf('点');
    if (dotIdx > 0) {
        const intPart = parseZhSectionUnderWan(sec.slice(0, dotIdx));
        const fracChars = sec.slice(dotIdx + 1);
        if (intPart === null || !fracChars)
            return null;
        let fracStr = '';
        for (const ch of fracChars) {
            if (ch >= '0' && ch <= '9') {
                fracStr += ch;
            }
            else if (ZH_DIGIT_VAL[ch] !== undefined) {
                fracStr += String(ZH_DIGIT_VAL[ch]);
            }
            else {
                return null;
            }
        }
        return Number(`${intPart}.${fracStr}`);
    }
    // 屏蔽无位值单位的多位裸中文数字串（如“二七区”的“二七”），避免把地名/编号误当基数
    if (sec.length >= 2 && !/[十拾百佰千仟]/.test(sec)) {
        return null;
    }
    let total = 0;
    let cur = 0;
    let lastUnit = 0;
    let sawDigitOrTen = false;
    for (let i = 0; i < sec.length; i++) {
        const ch = sec[i];
        if (ZH_DIGIT_VAL[ch] !== undefined) {
            cur = ZH_DIGIT_VAL[ch];
            sawDigitOrTen = true;
            if (i === sec.length - 1) {
                // 口语省位（如“三千五”=3500、“一百五”=150）
                if (lastUnit >= 100 && sec[i - 1] !== '零' && sec[i - 1] !== '〇') {
                    total += cur * (lastUnit / 10);
                }
                else {
                    total += cur;
                }
                cur = 0;
            }
        }
        else if (ch === '十' || ch === '拾') {
            total += (cur || 1) * 10;
            cur = 0;
            lastUnit = 10;
            sawDigitOrTen = true;
        }
        else if (ch === '百' || ch === '佰') {
            if (!sawDigitOrTen)
                return null;
            total += cur * 100;
            cur = 0;
            lastUnit = 100;
        }
        else if (ch === '千' || ch === '仟') {
            if (!sawDigitOrTen)
                return null;
            total += cur * 1000;
            cur = 0;
            lastUnit = 1000;
        }
        else {
            return null;
        }
    }
    return sawDigitOrTen ? total + cur : null;
}
function parseSpokenChineseChunk(chunk) {
    const s = chunk.trim();
    if (!s)
        return [];
    // 孤立“万/千/百/亿”无前置数字（如“万达”“百科”）不可作为数值
    if (/^[百佰千仟万亿]+$/.test(s))
        return [];
    const results = [];
    const yiIdx = s.indexOf('亿');
    const wanIdx = s.indexOf('万');
    if (yiIdx > 0) {
        const hi = parseZhSectionUnderWan(s.slice(0, yiIdx));
        if (hi === null)
            return [];
        const rest = s.slice(yiIdx + 1);
        let lo = 0;
        if (rest) {
            const sub = parseSpokenChineseChunk(rest);
            if (sub.length === 0)
                return [];
            lo = sub[0];
        }
        results.push(hi * 100000000 + lo);
        results.push(hi);
        return results;
    }
    if (wanIdx > 0) {
        const hi = parseZhSectionUnderWan(s.slice(0, wanIdx));
        if (hi === null)
            return [];
        const rest = s.slice(wanIdx + 1);
        let lo = 0;
        if (rest) {
            if (rest.length === 1 && ZH_DIGIT_VAL[rest] !== undefined && ZH_DIGIT_VAL[rest] > 0) {
                lo = ZH_DIGIT_VAL[rest] * 1000; // 如“两万五”=25000
            }
            else if (/^[1-9]$/.test(rest)) {
                lo = Number(rest) * 1000; // 如“2万5”=25000
            }
            else {
                const parsedRest = parseZhSectionUnderWan(rest);
                if (parsedRest === null)
                    return [];
                lo = parsedRest;
            }
        }
        const fullVal = hi * 10000 + lo;
        results.push(fullVal);
        // 同时允许“万元”单位字段匹配换算后的万级数值（如“三十五万元”-> 350000 或 35）
        results.push(fullVal / 10000);
        return results;
    }
    const v = parseZhSectionUnderWan(s);
    if (v !== null)
        results.push(v);
    return results;
}
function extractSpokenNumbers(cleaned) {
    const nums = [];
    // 1) 中文口语数字及阿拉伯+中文量级混合（如“九十五”“五十万”“2.5万”“八千”“30万”）
    const zhChunkRe = /[零〇一壹二两俩贰三叁四肆五伍六陆七柒八捌九玖十拾百佰千仟万亿点\d.]+/g;
    for (const m of cleaned.matchAll(zhChunkRe)) {
        const rawChunk = m[0].replace(/^\.+|\.+$/g, '');
        if (!rawChunk)
            continue;
        const idx = m.index ?? 0;
        // 跳过纯阿拉伯数字串（已由显式边界数字逻辑处理）
        if (/^[\d.]+$/.test(rawChunk))
            continue;
        // 跳过裸“一”非量词（如残余非数量语境），仅在带量词或复合位值时采纳“一”
        if (rawChunk === '一' || rawChunk === '壹') {
            const prevChar = idx > 0 ? cleaned[idx - 1] : '';
            if (/[不统唯单第]/.test(prevChar))
                continue;
            const after = cleaned.slice(idx + rawChunk.length, idx + rawChunk.length + 4);
            if (!/^\s*[个位名份张套人年个月天周次栋层元块万千百亿]/.test(after))
                continue;
        }
        for (const v of parseSpokenChineseChunk(rawChunk)) {
            if (Number.isFinite(v))
                nums.push(v);
        }
    }
    // 2) 常见英文口语数词（如 "three", "twenty five", "two hundred"）
    const enMatches = cleaned.toLowerCase().match(/\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million)(?:[\s-]+(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million))*\b/g);
    if (enMatches) {
        for (const phrase of enMatches) {
            const tokens = phrase.split(/[\s-]+/).filter(Boolean);
            let total = 0;
            let cur = 0;
            let ok = false;
            for (const tok of tokens) {
                if (EN_NUM_WORDS[tok] !== undefined) {
                    cur += EN_NUM_WORDS[tok];
                    ok = true;
                }
                else if (tok === 'hundred') {
                    cur = (cur || 1) * 100;
                    ok = true;
                }
                else if (tok === 'thousand') {
                    total += (cur || 1) * 1000;
                    cur = 0;
                    ok = true;
                }
                else if (tok === 'million') {
                    total += (cur || 1) * 1000000;
                    cur = 0;
                    ok = true;
                }
            }
            if (ok)
                nums.push(total + cur);
        }
    }
    return nums;
}
function compactThousandsCommas(text) {
    // 合并千分位数字中的逗号（如 12,345,678 -> 12345678），防止内部分组 "345"/"678"/"12" 绕过数字边界核验，同时保留正常分句逗号
    return String(text || '').replace(/\d{1,3}(?:,\d{3})+(?![\d,])/g, (m) => m.replace(/,/g, ''));
}
function hasExactArabicToken(text, token, disallowDot = true) {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const boundaryRe = disallowDot
        ? new RegExp(`(?:^|[^\\d.])${escaped}(?!\\d|\\.\\d)`)
        : new RegExp(`(?:^|\\D)${escaped}(?!\\d)`);
    return boundaryRe.test(text);
}
function hasBoundedNumberGrounding(num, rawText) {
    const cleaned = compactThousandsCommas(stripLongIdentifiers(rawText)).replace(IDIOMATIC_YI_RE, ' ');
    const str = String(num);
    if (hasExactArabicToken(cleaned, str, true))
        return true;
    if (num >= 10000 && num % 1000 === 0) {
        const wan = String(num / 10000).replace(/\.0+$/, '');
        const wanEsc = wan.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp(`(?:^|\\D)${wanEsc}\\s*万`).test(cleaned))
            return true;
    }
    if (num >= 1000 && num % 100 === 0) {
        const qian = String(num / 1000).replace(/\.0+$/, '');
        const qianEsc = qian.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp(`(?:^|\\D)${qianEsc}\\s*千`).test(cleaned))
            return true;
    }
    const spokenNums = extractSpokenNumbers(cleaned);
    return spokenNums.some((v) => Math.abs(v - num) < 1e-6);
}
const CORPORATE_BOILERPLATE_BIGRAMS = new Set([
    '有限',
    '限公',
    '公司',
    '科技',
    '技有',
    '信息',
    '息技',
    '集团',
    '股份',
    '份有',
    '中心',
    '服务',
    '管理',
    '技术',
    '发展',
    '投资',
    '咨询',
    '网络',
    '电子',
    '商贸',
    '贸易',
    '工程',
    '实业',
    '责任',
    '任公',
]);
function normalizeEmergencyRelationMention(raw) {
    const s = String(raw || '').trim();
    if (!s)
        return s;
    if (!/(?:儿媳|弟媳|侄媳|外甥媳|孙媳)/.test(s) && /(?:媳妇|老婆|老公|爱人|太太|妻子|丈夫|配偶|伴侣)/.test(s)) {
        return '配偶';
    }
    if (/^[爸妈爹娘]$/.test(s) || /(?:父亲|母亲|爸爸|妈妈|我爸|我妈|老爸|老妈|父母)/.test(s)) {
        return '父母';
    }
    if (/^[哥姐弟妹]$/.test(s) || /(?:哥哥|姐姐|弟弟|妹妹|我哥|我姐|我弟|我妹|兄长|兄弟|姐妹)/.test(s)) {
        return '兄弟姐妹';
    }
    if (/(?:儿子|女儿|子女)/.test(s))
        return '子女';
    return s;
}
function hasLexicalGroundingInText(value, rawText) {
    const txt = String(rawText || '').trim();
    const val = String(value || '').trim();
    if (!txt || !val)
        return false;
    const normTxt = txt.replace(/[\s,，。；;！!？?：:()（）【】[\]·/\\-]+/g, '').toLowerCase();
    const normVal = val.replace(/[\s,，。；;！!？?：:()（）【】[\]·/\\-]+/g, '').toLowerCase();
    if (!normVal)
        return false;
    if (normTxt.includes(normVal))
        return true;
    // 剥离末尾行政区后缀（如“杭州市”->“杭州”、“广东省”->“广东”）以支持标准地名回填
    const strippedAdmin = normVal.replace(/(?:特别行政区|自治区|自治州|[省市区县镇乡])$/, '');
    if (strippedAdmin.length >= 2 && normTxt.includes(strippedAdmin))
        return true;
    // 拆分有意义的 2+ 字词段或英文词 / 门牌数字段检查重叠（排除泛化停用段）
    const segments = val
        .split(/[\s,，。；;：:、/\\()（）-]+/)
        .map((s) => s.trim().toLowerCase())
        .filter((s) => s.length >= 2 && !GENERIC_OPTION_STOP_SEGMENTS.has(s) && !CORPORATE_BOILERPLATE_BIGRAMS.has(s));
    for (const seg of segments) {
        if (normTxt.includes(seg))
            return true;
    }
    // CJK 2-gram 交集检查（剔除“有限公司/科技有限公司”等企业通用后缀，避免不同公司间误互证）
    const cjk = normVal.replace(/[^a-z0-9\u4e00-\u9fa5]/g, '');
    if (cjk.length >= 3) {
        let hits = 0;
        for (let i = 0; i <= cjk.length - 2; i++) {
            const gram = cjk.slice(i, i + 2);
            if (GENERIC_OPTION_STOP_SEGMENTS.has(gram) || CORPORATE_BOILERPLATE_BIGRAMS.has(gram))
                continue;
            if (normTxt.includes(gram))
                hits++;
        }
        if (hits >= 2)
            return true;
    }
    return false;
}
function hasSemanticCueForField(item, rawText) {
    const txt = String(rawText || '').trim();
    if (!txt)
        return false;
    if (item.type === 'date' || item.type === 'dateRange')
        return DATE_CUE_RE.test(txt);
    if (item.type === 'number' || item.type === 'stepper' || item.type === 'slider' || item.type === 'rate') {
        const cleaned = stripLongIdentifiers(txt).replace(IDIOMATIC_YI_RE, ' ');
        return /\d/.test(cleaned) || extractSpokenNumbers(cleaned).length > 0;
    }
    const meta = `${item.key || ''} ${item.label || ''}`;
    if (/contact_?type|relation|关系/i.test(meta))
        return KINSHIP_OR_CONTACT_CUE_RE.test(txt);
    if (/bank|开户行|开户银行|发卡行/i.test(meta))
        return BANK_CUE_RE.test(txt);
    if (/job_?cat|industry|occupation|profession|行业|职业/i.test(meta))
        return INDUSTRY_OR_WORK_CUE_RE.test(txt);
    if (!/(?:marital|marriage|house|housing|living|work|employ|health|婚姻|居住|住房|就业|健康)/i.test(meta) &&
        /(?:(?:biz|business|operat(?:ing|ion)?|ent|corp|company|new|reg)_?status|经营状态|存续|营业状态|登记状态)/i.test(meta)) {
        return /(?:存续|在业|在营|正常营业|开业|运营|停业|注销|吊销|筹建)/.test(txt);
    }
    if (item.type === 'address' || item.type === 'address5' || item.type === 'addressPinyin' || ADDRESS_FIELD_KEY_RE.test(meta)) {
        return false;
    }
    return false;
}
const OVERSIZED_OPTION_THRESHOLD = 50;
const COUNTRY_DOMAIN_CUE_RE = /(?:国籍|居住国|所在国|国家|中华人民共和国|中国大陆|中国香港|中国澳门|中国台湾|境外|海外|华侨|外籍|\bcountry\b|\bnationality\b|\bcitizen(?:ship)?\b|\bresident\s+of\b)/i;
const EXPLICIT_EMERGENCY_CONTEXT_RE = /(?:联系人|紧急联系|紧急|应急|亲属|亲戚|家人|配偶|爱人|媳妇|老婆|老公|妻子|丈夫|父母|父亲|母亲|我爸|我妈|老爸|老妈|爸爸|妈妈|儿子|女儿|哥哥|姐姐|弟弟|妹妹|同事|朋友|合伙人|同学|\bcontact\b|\bemergency\b|next\s+of\s+kin|\bspouse\b|\bwife\b|\bhusband\b|\bparent\b|\bfather\b|\bmother\b|\bsibling\b)/i;
const DELEGATED_SIGNATURE_CLAUSE_RE = /(?:签上(?:我的)?名(?:字)?|帮我签(?:名|字)?|替我签(?:名|字)?|代签(?:名|字)?|代为签(?:名|字|署)|sign\s+(?:my\s+name|as|for\s+me)|put\s+my\s+signature)/i;
const FREE_TEXT_TAXONOMY_OR_STATUS_RE = /(?:job_?cat|industry|occupation|(?:^|_)scope(?:$|_)|business_?scope|(?:biz|business|new|operat(?:ing|ion)?|ent|corp|reg)_?status|行职业|行业类别|行业|职业|经营范围|经营状态|登记状态)/i;
const EXCLUDED_STATUS_META_RE = /(?:marital|marriage|house|housing|living|work_?status|employ|health|婚姻|居住|住房|就业|健康)/i;
const OPEN_OCCUPATION_INPUT_RE = /(?:job_?cat|industry|occupation|行职业|行业类别|职业)/i;
const ROLE_TITLE_PHRASE_RE = /(?:领导|干部|高管|总监|经理|主管|负责人|法定代表人|法人|代表人|技术人员|技术员|工程师|一般员工|普通员工|员工|职员|主任|老板|店长)/;
const INDUSTRY_DOMAIN_NOUN_RE = /(?:行业|业$|制造|餐饮|零售|批发|软件|信息|互联网|金融|医药|医疗|建筑|物流|教育|农业|科技|化工|能源|服务|贸易|商贸|电商|通信|传媒|地产|运输|仓储)/;
const SIBLING_DUTY_OR_TITLE_RE = /(?:duty|position|job_?title|职务|职位|职称)/i;
const BANK_OUTLET_FIELD_RE = /(?:branch_?info|sub_?branch|bank_?branch|outlet|营业网点|经办网点|办理网点|所属网点|开户网点)/i;
const BANK_OUTLET_CUE_RE = /(?:网点|支行|分行|银行|柜台|柜面|营业厅|\bbranch\b|\bbank\b)/i;
const DETAIL_ADDRESS_FIELD_RE = /(?:detail_?addr|详细地址|\bstreet\b)/i;
function isMissingBankOutletCue(item, rawText) {
    const meta = `${item.key || ''} ${item.label || ''}`;
    if (!BANK_OUTLET_FIELD_RE.test(meta))
        return false;
    return !BANK_OUTLET_CUE_RE.test(String(rawText || ''));
}
function isRefusedSovereignSignatureName(item, candidateValue, rawText, policyResolver) {
    if ((0, profileVault_1.inferSemanticSlot)(item, { policyResolver }) !== 'person.name')
        return false;
    const txt = String(rawText || '').trim();
    const val = String(candidateValue || '').trim();
    if (!txt || !val || !DELEGATED_SIGNATURE_CLAUSE_RE.test(txt))
        return false;
    const valLower = val.toLowerCase();
    const clauses = txt.split(/[，,。；;！!？?\n]+/).filter((c) => c.trim().length > 0);
    const matchingClauses = clauses.filter((c) => c.toLowerCase().includes(valLower));
    if (matchingClauses.length === 0)
        return false;
    return matchingClauses.every((c) => DELEGATED_SIGNATURE_CLAUSE_RE.test(c));
}
function preserveCorporateLegalSuffix(valStr, rawText) {
    const val = String(valStr || '').trim();
    const txt = String(rawText || '');
    if (!val || !txt || val.length < 2)
        return val;
    const esc = val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const enMatch = txt.match(new RegExp(`(${esc}(?:,?\\s+(?:Inc\\.|LLC|L\\.L\\.C\\.|Ltd\\.|Limited|Corp\\.|Corporation|Co\\.?,?\\s*Ltd\\.?|GmbH|Pte\\.?\\s*Ltd\\.?|PLC)))`, 'i'));
    if (enMatch?.[1] && enMatch[1].trim().length > val.length) {
        return enMatch[1].trim();
    }
    const zhMatch = txt.match(new RegExp(`(${esc}(?:有限责任公司|股份有限公司|有限公司|集团股份有限公司|集团有限公司))`));
    if (zhMatch?.[1] && zhMatch[1].trim().length > val.length) {
        return zhMatch[1].trim();
    }
    return val;
}
function isFreeTextTaxonomyOrStatusInput(item) {
    if (item.type !== 'input')
        return false;
    const meta = `${item.key || ''} ${item.label || ''}`;
    return FREE_TEXT_TAXONOMY_OR_STATUS_RE.test(meta) && !EXCLUDED_STATUS_META_RE.test(meta);
}
function hasExplicitFieldKvPrefix(item, rawText) {
    const txt = String(rawText || '');
    if (!txt)
        return false;
    const cleanLabel = String(item.label || '')
        .replace(/[（(][^）)]*[）)]/g, '')
        .trim();
    if (cleanLabel.length >= 2) {
        const esc = cleanLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp(`${esc}\\s*[：:]`, 'i').test(txt))
            return true;
    }
    const meta = `${item.key || ''} ${item.label || ''}`;
    if (OPEN_OCCUPATION_INPUT_RE.test(meta)) {
        if (/(?:行业类别|行职业|所属行业|工作行业|行业|职业)\s*[：:]/.test(txt))
            return true;
    }
    if (/(?:(?:^|_)scope(?:$|_)|business_?scope|经营范围)/i.test(meta)) {
        if (/(?:经营范围|主营范围|主营业务)\s*[：:]/.test(txt))
            return true;
    }
    if (/(?:(?:biz|business|new|operat(?:ing|ion)?|ent|corp|reg)_?status|经营状态|登记状态)/i.test(meta)) {
        if (/(?:经营状态|营业状态|登记状态|企业状态)\s*[：:]/.test(txt))
            return true;
    }
    return false;
}
function isOpenOccupationInput(item) {
    if (item.type !== 'input')
        return false;
    const meta = `${item.key || ''} ${item.label || ''}`;
    return OPEN_OCCUPATION_INPUT_RE.test(meta);
}
function isRoleTitleWithoutIndustry(valStr) {
    const val = String(valStr || '').trim();
    if (!val)
        return false;
    return ROLE_TITLE_PHRASE_RE.test(val) && !INDUSTRY_DOMAIN_NOUN_RE.test(val);
}
function hasStaticOptionList(item, dictionaryBundle, runtimeField) {
    if (item.type !== 'select' && item.type !== 'radioGroup' && item.type !== 'cascader' && item.type !== 'checkboxGroup') {
        return false;
    }
    const opts = (0, slicer_1.resolveSliceFieldOptions)(item, dictionaryBundle, runtimeField);
    return Boolean(opts && opts.length > 0);
}
function isEmergencyContactSelfAppropriated(item, candidateValue, rawText, selfNameFactValue, policyResolver) {
    if ((0, profileVault_1.inferSemanticSlot)(item, { policyResolver }) !== 'emergency.name')
        return false;
    const txt = String(rawText || '').trim();
    const val = String(candidateValue || '').trim();
    if (!txt || !val)
        return false;
    const hasContactCue = EXPLICIT_EMERGENCY_CONTEXT_RE.test(txt);
    if (!hasContactCue)
        return true;
    if (selfNameFactValue &&
        val.toLowerCase() === selfNameFactValue.trim().toLowerCase() &&
        !/(?:联系人|紧急).{0,6}本人/.test(txt)) {
        return true;
    }
    const escVal = val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const selfNamePattern = new RegExp(`(?:我叫|本人(?:叫|是|姓名)?|我的名(?:字)?(?:是|叫)?|签上(?:我的)?名(?:字)?|替我签|代签|my\\s+name\\s+is|sign\\s+(?:my\\s+name|as))\\s*[：:「“"']?${escVal}`, 'i');
    if (selfNamePattern.test(txt)) {
        const clauses = txt.split(/[，,。；;！!？?\n]+/);
        const hasContactClauseWithName = clauses.some((clause) => EXPLICIT_EMERGENCY_CONTEXT_RE.test(clause) && clause.toLowerCase().includes(val.toLowerCase()));
        if (!hasContactClauseWithName)
            return true;
    }
    return false;
}
function classifyUngroundedOptionDemotion(item, rawText, dictionaryBundle, runtimeField) {
    if (item.type === 'switch')
        return 'medium';
    if (item.type === 'select' || item.type === 'radioGroup' || item.type === 'cascader' || item.type === 'checkboxGroup') {
        const opts = (0, slicer_1.resolveSliceFieldOptions)(item, dictionaryBundle, runtimeField);
        if (!opts || opts.length === 0)
            return 'drop';
        const txt = String(rawText || '').trim();
        const meta = `${item.key || ''} ${item.label || ''}`;
        if (opts.length > OVERSIZED_OPTION_THRESHOLD) {
            const hasCountryCue = /(?:country|nationality|nation|国籍|居住国|国家)/i.test(meta) && COUNTRY_DOMAIN_CUE_RE.test(txt);
            const labelToken = String(item.label || '')
                .replace(/[（()）\s:：]/g, '')
                .trim();
            const hasExplicitLabelCue = labelToken.length >= 2 && txt.toLowerCase().includes(labelToken.toLowerCase());
            if (hasCountryCue || hasExplicitLabelCue || hasSemanticCueForField(item, txt)) {
                return 'low';
            }
            return 'drop';
        }
        // 多级级联次级职业分类（按人类标签优先区分“职业”与“行业”：如“工作行业”属于行业类别不拦截，“职业”大类未出现词面且无标签时禁止空猜）
        if (item.type === 'cascader' &&
            /(?:occupation|职业)/i.test(meta) &&
            !/(?:industry|行业)/i.test(meta)) {
            const labelToken = String(item.label || '')
                .replace(/[（()）\s:：]/g, '')
                .trim();
            const hasExplicitLabelCue = labelToken.length >= 2 && txt.toLowerCase().includes(labelToken.toLowerCase());
            if (!hasExplicitLabelCue) {
                return 'drop';
            }
        }
        if (opts.length > 10) {
            return hasSemanticCueForField(item, txt) ? 'medium' : 'low';
        }
        return 'medium';
    }
    return 'drop';
}
/**
 * 确定性原文佐证门禁（Evidence Grounding Gate）：
 * 1) 对口述/文本抽出的显式值提取精确原话摘录（evidenceQuote）；
 * 2) 对静态枚举选项（select / radioGroup），仅当选项名或非泛化核心字面确实出现在用户原文时才归为 VERIFIED_FACT；
 *    若用户只给了隐含线索（如说「大学毕业」未说「本科」、说「写代码」未说「企业职员」），
 *    强制降级为模型推演候选（绝不让 AI 猜测混入绿色已核验事实！）；
 * 3) 对数字/日期/开放文本，要求边界数字、日期线索或原话词面支撑，拦截无依据幻觉。
 */
function evaluateTextGrounding(item, coercedValue, rawText, dictionaryBundle, providedQuote, runtimeField) {
    const txt = String(rawText || '').trim();
    if (!txt)
        return { grounded: true, quote: providedQuote };
    const rawProvidedQuote = typeof providedQuote === 'string' ? providedQuote.trim() : '';
    const verifiedProvidedQuote = rawProvidedQuote.length >= 2 &&
        !GENERIC_OPTION_STOP_SEGMENTS.has(rawProvidedQuote.toLowerCase()) &&
        txt.toLowerCase().includes(rawProvidedQuote.toLowerCase())
        ? rawProvidedQuote
        : undefined;
    const opts = (0, slicer_1.resolveSliceFieldOptions)(item, dictionaryBundle, runtimeField);
    if ((item.type === 'select' || item.type === 'radioGroup' || item.type === 'cascader') && opts && opts.length > 0) {
        const hit = opts.find((o) => o.code === String(coercedValue));
        if (!hit)
            return { grounded: false };
        const candidates = [hit.name];
        // 拆分复合标签的显式字面词，跳过“公司/企业/其他/个人”等泛化停用段以免无关语境误升级为 VERIFIED_FACT
        for (const seg of hit.name.split(/[/／、和及与\s（）()]+/)) {
            if (seg.length >= 2 && !GENERIC_OPTION_STOP_SEGMENTS.has(seg.toLowerCase())) {
                candidates.push(seg);
            }
        }
        if (hit.name.includes('本科'))
            candidates.push('本科');
        if (hit.name.includes('专科'))
            candidates.push('大专', '专科');
        if (hit.name.includes('研究生'))
            candidates.push('研究生', '硕士', '博士');
        if (/VIP/i.test(hit.name))
            candidates.push('VIP');
        if (/标准票/.test(hit.name))
            candidates.push('标准票');
        if (/学生/.test(hit.name))
            candidates.push('学生票', '学生');
        if (/开发工程师/.test(hit.name))
            candidates.push('开发工程师', '开发', '工程师');
        if (/组队/.test(hit.name))
            candidates.push('组队');
        if (/个人参赛/.test(hit.name))
            candidates.push('个人参赛', '一个人', '单独');
        for (const c of candidates) {
            const q = extractContextQuote(txt, c);
            if (q)
                return { grounded: true, quote: verifiedProvidedQuote || q };
        }
        return { grounded: false };
    }
    // 自由文本：防止小模型把已抽取的人名张冠李戴填进配偶单位/公司字段
    if (/spouse_?(?:company|org|unit)|配偶(?:单位|公司)/i.test(`${item.key} ${item.label || ''}`)) {
        const valStr = String(coercedValue ?? '').trim();
        if (valStr.length <= 3 && !/(公司|集团|科技|医院|学校|银行|政府|局|厂|所|店|中心)/.test(valStr)) {
            return { grounded: false };
        }
    }
    // 数字 / 步进器 / 滑块 / 评分：按边界数字（屏蔽手机号/证件号干扰）或口语数词核验
    if (item.type === 'number' || item.type === 'stepper' || item.type === 'slider' || item.type === 'rate') {
        const num = typeof coercedValue === 'number' ? coercedValue : Number(coercedValue);
        if (Number.isFinite(num)) {
            if (hasBoundedNumberGrounding(num, txt)) {
                const cleanedQuote = extractContextQuote(stripLongIdentifiers(txt), String(num));
                return { grounded: true, quote: verifiedProvidedQuote || cleanedQuote };
            }
            if (verifiedProvidedQuote)
                return { grounded: true, quote: verifiedProvidedQuote };
            return { grounded: false };
        }
    }
    // 日期 / 日期区间：必须命中原文日期片段或边界年份/月日线索（屏蔽长编号中的 4 位数字误命中）
    if (item.type === 'date' || item.type === 'dateRange') {
        const cleanedDateTxt = stripLongIdentifiers(txt);
        const vals = Array.isArray(coercedValue) ? coercedValue.map(String) : [String(coercedValue ?? '')];
        const anyDateGrounded = vals.some((v) => {
            const s = v.trim();
            if (!s)
                return false;
            if (txt.includes(s))
                return true;
            const m = s.match(/^(\d{4})(?:[-/.](\d{1,2}))?(?:[-/.](\d{1,2}))?/);
            if (m) {
                const [, y, mo, da] = m;
                if (hasExactArabicToken(cleanedDateTxt, y, false))
                    return true;
                if (mo && da && new RegExp(`(?:^|\\D)0?${Number(mo)}\\s*[月/-]\\s*0?${Number(da)}(?!\\d)`).test(cleanedDateTxt)) {
                    return true;
                }
            }
            return false;
        });
        if (anyDateGrounded) {
            const q = extractContextQuote(txt, vals[0]);
            return { grounded: true, quote: verifiedProvidedQuote || q };
        }
        if (verifiedProvidedQuote)
            return { grounded: true, quote: verifiedProvidedQuote };
        return { grounded: false };
    }
    // 自由文本 / 手机号 / 证件号 / 银行卡 / 邮箱：提取原话摘录与分隔符/全半角归一化词面核验
    const valStr = String(coercedValue ?? '').trim();
    if (valStr) {
        const keyStr = String(item.key || '');
        const labelStr = String(item.label || '');
        const IDENTIFIER_INPUT_KEY_RE = /(?:^|[^a-zA-Z])(?:(?:phone|mobile|tel|acct|account|uscc|credit_?code|bank_?card|card_?no|cert_?no|bank_?acct|payee_?account)(?:No|Num|Number)?|id_?(?:no|card|num|number))(?=$|[^a-z])|(?:Phone|Mobile|Tel|CardNo|Account|Acct|IdNo|CertNo|IdCard)(?:No|Num|Number)?(?=$|[^a-z])/;
        const IDENTIFIER_INPUT_LABEL_RE = /(?:手机|电话|卡号|账号|证件号|身份证号|统一社会信用代码|信用代码|银行卡号)|\b(?:phone|mobile|account\s*(?:no|number)|bank\s*card|id\s*(?:no|number))\b/i;
        const NON_IDENTIFIER_KEY_OR_LABEL_RE = /(?:^|[^a-zA-Z])(?:name|holder|org|zone|addr|address|area|branch|limit|quota|amt|amount|count|size|nights|tickets|income|salary|years|rate|price)(?=$|[^a-zA-Z])|(?:Name|Holder|Org|Zone|Addr|Address|Area|Branch|Limit|Quota|Amt|Amount|Count|Size|Nights|Tickets|Income|Salary|Years|Rate|Price)(?=$|[^a-z])|(?:收款方|户名|账户名|名称|机关|区号|地区|地址|额度|数量|面积|收入|年限|利率|金额)/;
        const ROUTING_OR_CODE_INPUT_RE = /(?:^|[^a-zA-Z])(?:branch|bank|routing|sort)_?(?:no|num|code)(?=$|[^a-z])|(?:Branch|Routing|Sort)(?:No|Num|Code)(?=$|[^a-z])|\b(?:swift|iban)\b|(?:支行号|联行号|行号)/i;
        const isRoutingOrCodeInput = item.type === 'input' && ROUTING_OR_CODE_INPUT_RE.test(`${keyStr} ${labelStr}`);
        const isIdentifierLikeInput = item.type === 'input' &&
            (isRoutingOrCodeInput ||
                (!NON_IDENTIFIER_KEY_OR_LABEL_RE.test(`${keyStr} ${labelStr}`) &&
                    (IDENTIFIER_INPUT_KEY_RE.test(keyStr) || IDENTIFIER_INPUT_LABEL_RE.test(labelStr))));
        // 标识类 input（传统表单中类型为 input 的手机号/银行账号/证件号/统一信用代码）：必须在压缩数字分隔符后的原文中按独立边界完整命中且长度 >= 6
        if (isIdentifierLikeInput) {
            const compactIdTxt = txt
                .replace(/(\d)[\s\-()（）]+(?=\d)/g, '$1')
                .replace(/\+[\s\-()（）]+(?=\d)/g, '+')
                .toLowerCase();
            const normIdVal = valStr.replace(/[\s\-()（）]+/g, '').toLowerCase();
            if (normIdVal.length < 6) {
                return { grounded: false };
            }
            const isPureDigitsOrSigned = /^\+?\d+$/.test(normIdVal);
            const escId = normIdVal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const boundedIdRe = isPureDigitsOrSigned
                ? new RegExp(`(?:^|[^\\d+])${escId}(?![a-z0-9])`)
                : new RegExp(`(?:^|[^a-z0-9])${escId}(?![a-z0-9])`);
            if (boundedIdRe.test(compactIdTxt)) {
                const idQuote = extractContextQuote(txt, valStr) || extractContextQuote(compactIdTxt, normIdVal);
                return { grounded: true, quote: verifiedProvidedQuote || idQuote };
            }
            if (verifiedProvidedQuote)
                return { grounded: true, quote: verifiedProvidedQuote };
            return { grounded: false };
        }
        // 纯数字或千分位数字型 input（如传统表单中类型为 input 的金额/面积/年限/邮编）：先走去编号及千分位合并后的边界数字核验，严禁命中手机号/卡号/年份/千分位内部分组或跳过 1 位数字
        if (item.type === 'input' && /^-?(?:\d+(?:\.\d+)?|\d{1,3}(?:,\d{3})+(?:\.\d+)?)$/.test(valStr)) {
            const cleanedNumTxt = compactThousandsCommas(stripLongIdentifiers(txt));
            const plainNumericStr = valStr.replace(/,/g, '');
            const num = Number(plainNumericStr);
            if ((!valStr.includes(',') && hasExactArabicToken(cleanedNumTxt, valStr, true)) ||
                (Number.isFinite(num) && hasBoundedNumberGrounding(num, txt))) {
                const cleanedQuote = extractContextQuote(txt, valStr) || extractContextQuote(cleanedNumTxt, plainNumericStr);
                return { grounded: true, quote: verifiedProvidedQuote || cleanedQuote };
            }
            if (verifiedProvidedQuote)
                return { grounded: true, quote: verifiedProvidedQuote };
            return { grounded: false };
        }
        const q = extractContextQuote(txt, valStr);
        if (q)
            return { grounded: true, quote: verifiedProvidedQuote || q };
        // 检查字典选项别名
        const dictOpts = dictionaryBundle?.dictionaries?.[item.key]?.options;
        if (Array.isArray(dictOpts)) {
            const dh = dictOpts.find((o) => o.code === valStr);
            if (dh) {
                for (const alias of [dh.name, ...(dh.aliases || [])]) {
                    const dq = extractContextQuote(txt, alias);
                    if (dq)
                        return { grounded: true, quote: verifiedProvidedQuote || dq };
                }
            }
        }
        if (item.type === 'phone' || item.type === 'idcard' || item.type === 'bankCard') {
            const normIdTxt = txt.replace(/[\s\-()（）+·/\\]+/g, '').toLowerCase();
            const normIdVal = valStr.replace(/[\s\-()（）+·/\\]+/g, '').toLowerCase();
            if (normIdVal.length >= 2 && !normIdTxt.includes(normIdVal) && !verifiedProvidedQuote) {
                return { grounded: false };
            }
        }
        else if ((item.type === 'input' || item.type === 'textarea') && valStr.length >= 2) {
            const normTxt = txt.replace(/[\s,，。；;！!？?：:()（）【】[\]·/\\-]+/g, '').toLowerCase();
            const normVal = valStr.replace(/[\s,，。；;！!？?：:()（）【】[\]·/\\-]+/g, '').toLowerCase();
            if (normVal.length >= 2 && !normTxt.includes(normVal) && !verifiedProvidedQuote) {
                return { grounded: false };
            }
        }
    }
    return { grounded: true, quote: verifiedProvidedQuote };
}
/**
 * 轻量子集本地显隐逻辑求值器（用于零依赖影子 BFS 联动预演）：
 * 仅求值 FormSchema 常见的安全局部表达式（如 `value === 'team'`, `value !== '24' && !!value`, `value === true`）。
 */
function evalSimpleRelationLogic(logic, triggerValue) {
    const s = String(logic || '').trim();
    if (!s)
        return null;
    if (s === 'value === true' || s === '!!value' || s === 'Boolean(value)' || s === 'bool(value)') {
        return triggerValue === '0' ? false : Boolean(triggerValue);
    }
    if (s === 'value === false' || s === '!value' || s === '!Boolean(value)' || s === '!bool(value)') {
        return triggerValue === '0' ? true : !triggerValue;
    }
    const eq = s.match(/^value\s*===?\s*['"]([^'"]+)['"]$/);
    if (eq)
        return String(triggerValue ?? '') === eq[1];
    const neqAnd = s.match(/^value\s*!==?\s*['"]([^'"]+)['"]\s*&&\s*!!value$/);
    if (neqAnd)
        return Boolean(triggerValue) && String(triggerValue) !== neqAnd[1];
    const neq = s.match(/^value\s*!==?\s*['"]([^'"]+)['"]$/);
    if (neq)
        return String(triggerValue ?? '') !== neq[1];
    return null;
}
/**
 * CognitiveIntakeSession（CIP v1.0 核心状态机，100% 零 Node 依赖）：
 * 实现全部 7 条协议不变量：
 * 1) Evidence Graph 证据留痕 + 材料即数据；
 * 2) 三层可信态（VERIFIED_FACT / DERIVED_HYPOTHESIS / CONFLICT）；
 * 3) 影子 BFS 联动预演（Speculative BFS Shadow Evaluation），杜绝确认推演后假进度回退；
 * 4) 有界多跳关联衍生（maxDepth = 2）+ 外部 MCP 发散建议（PII Stripper 护栏）+ 3s fail-open；
 * 5) Revision-Ticket 并发竞态保护（异步发散绝不覆写人类手改）；
 * 6) 主权红线与未确认推演/冲突 fail-closed 拦截；
 * 7) 动态 SurfaceDirective 显影决策（micro_direct / evidence_canvas / review_and_exceptions / sovereign_signoff）。
 */
class CognitiveIntakeSession {
    constructor(options) {
        this.itemsByKey = new Map();
        this.dynamicOptionsCache = new Map();
        this.remoteOptionsTtlCache = new Map();
        this.entityTtlCache = new Map();
        this.revision = 0;
        this.evidenceList = [];
        this.facts = new Map();
        this.hypotheses = new Map();
        this.conflicts = new Map();
        this.partialAddressHints = new Map();
        this.serverValidateFailedKeys = new Set();
        this.activeHandoffs = [];
        this.shadowVisibleKeys = new Set();
        this.lastRawText = '';
        const plugins = Array.isArray(options.plugins) ? [...options.plugins] : [];
        this.plugins = plugins;
        // 1) 领域适配包 Schema 无副作用前置归一化（不污染调用方原始对象）
        let normalizedSchema = options.schema;
        if (plugins.some((p) => typeof p.normalizeSchema === 'function')) {
            normalizedSchema = JSON.parse(JSON.stringify(options.schema));
            for (const p of plugins) {
                if (typeof p.normalizeSchema === 'function') {
                    normalizedSchema = p.normalizeSchema(normalizedSchema);
                }
            }
        }
        this.schema = normalizedSchema;
        this.core = options.core;
        this.adapter = options.adapter;
        this.profileVault = options.profileVault === undefined ? null : options.profileVault;
        this.dictionaryBundle = options.dictionaryBundle || null;
        this.locale = options.locale === 'en-US' ? 'en-US' : 'zh-CN';
        this.createShadowCore = options.createShadowCore;
        this.forceAllFieldsView = Boolean(options.forceAllFieldsView);
        this.runServerValidate = options.runServerValidate !== false;
        // 2) 组合可插拔策略与风险分类器（直接传入项优先，其次按 plugins 注册顺序）
        const policyResolvers = [
            ...(options.policyResolver ? [options.policyResolver] : []),
            ...plugins.map((p) => p.classifyFieldPolicy).filter((fn) => typeof fn === 'function'),
        ];
        if (policyResolvers.length > 0) {
            this.policyResolver = (item, ctx) => {
                for (const fn of policyResolvers) {
                    const r = fn(item, ctx);
                    if (r === 'extractable' || r === 'mention_only' || r === 'forbidden')
                        return r;
                }
                return undefined;
            };
        }
        const riskResolvers = [
            ...(options.riskResolver ? [options.riskResolver] : []),
            ...plugins.map((p) => p.classifyFieldRisk).filter((fn) => typeof fn === 'function'),
        ];
        if (riskResolvers.length > 0) {
            this.riskResolver = (item, ctx) => {
                for (const fn of riskResolvers) {
                    const r = fn(item, ctx);
                    if (r === 'CRITICAL' || r === 'NORMAL')
                        return r;
                }
                return undefined;
            };
        }
        // 3) 组合远程选项提供者、实体解析器、语义槽扩展与衍生提供者
        this.optionsProviders = [
            ...(options.optionsProviders || []),
            ...plugins.map((p) => p.optionsProvider).filter((p) => Boolean(p)),
        ];
        this.entityResolvers = [
            ...(options.entityResolvers || []),
            ...plugins.flatMap((p) => p.entityResolvers || []),
        ];
        this.slotResolvers = plugins
            .map((p) => p.inferSemanticSlot)
            .filter((fn) => typeof fn === 'function');
        for (const item of (0, slicer_1.collectSchemaItems)(this.schema)) {
            this.itemsByKey.set(item.key, item);
        }
        const pluginDerivations = plugins.flatMap((p) => p.derivationProviders || []);
        const baseProviders = options.derivationProviders || [
            (0, derivations_1.createDeterministicDerivationProvider)(),
            (0, derivations_1.createSemanticCorrelationProvider)(),
            (0, derivations_1.createLocalEntityEnrichmentProvider)(),
        ];
        this.providers = [...baseProviders, ...pluginDerivations];
        this.refreshShadowVisibilitySync();
    }
    getEffectiveRuntimeField(key) {
        const base = this.core.fields[key];
        const cachedOpts = this.dynamicOptionsCache.get(key);
        if (cachedOpts && cachedOpts.length > 0 && (!Array.isArray(base?.options) || base.options.length === 0)) {
            return { ...(base || {}), options: cachedOpts };
        }
        return base;
    }
    getEffectivePolicy(item) {
        return (0, slicer_1.classifyFieldPolicy)(item, new Set(), this.dictionaryBundle, {
            runtimeField: this.getEffectiveRuntimeField(item.key),
            policyResolver: this.policyResolver,
            schema: this.schema,
        });
    }
    getEffectiveOptions(item) {
        return (0, slicer_1.resolveSliceFieldOptions)(item, this.dictionaryBundle, this.getEffectiveRuntimeField(item.key));
    }
    getRuntimeValuesSnapshot() {
        const out = {};
        for (const [k, f] of Object.entries(this.core.fields || {})) {
            if (f && !(0, slicer_1.isEmptyFieldValue)(f.value))
                out[k] = f.value;
        }
        for (const [k, c] of this.facts.entries()) {
            out[k] = c.value;
        }
        return out;
    }
    /**
     * 通用远程/级联选项刷新（通过注册的 RemoteOptionsProvider SPI 按需拉取并同步到 FormCore）：
     * - 支持 TTL 缓存与超时 fail-open（绝不阻塞主流程）；
     * - 传 targetKeys 时仅刷新指定字段；省略时刷新所有当前可见且尚无选项（或存在依赖变更）的远程字典字段。
     */
    async refreshRemoteOptions(targetKeys) {
        const refreshed = {};
        if (this.optionsProviders.length === 0)
            return refreshed;
        const runtimeValues = this.getRuntimeValuesSnapshot();
        const keysToCheck = targetKeys && targetKeys.length > 0
            ? targetKeys
            : [...this.itemsByKey.keys()].filter((k) => this.shadowVisibleKeys.has(k));
        for (const key of keysToCheck) {
            const item = this.itemsByKey.get(key);
            if (!item)
                continue;
            const existingOpts = this.getEffectiveOptions(item);
            for (const provider of this.optionsProviders) {
                const supports = typeof provider.supports === 'function'
                    ? provider.supports(item)
                    : (item.type === 'select' ||
                        item.type === 'radioGroup' ||
                        item.type === 'checkboxGroup' ||
                        item.type === 'cascader') &&
                        (!existingOpts || existingOpts.length === 0);
                if (!supports)
                    continue;
                const deps = typeof provider.dependsOn === 'function' ? provider.dependsOn(item) : [];
                const depSnapshot = deps.map((dk) => [dk, runtimeValues[dk] ?? null]);
                // 若显式传入 targetKeys（如上游依赖变更触发）则允许覆盖已有选项，否则若无依赖且已有选项则跳过重复请求
                if (!targetKeys && deps.length === 0 && existingOpts && existingOpts.length > 0)
                    continue;
                const cacheKey = `${provider.id}::${key}::${JSON.stringify(depSnapshot)}`;
                const now = Date.now();
                const cached = this.remoteOptionsTtlCache.get(cacheKey);
                let opts = null;
                if (cached && cached.expiresAt > now) {
                    opts = cached.options;
                }
                else {
                    const timeoutMs = provider.timeoutMs ?? 2800;
                    const ttlMs = provider.cacheTtlMs ?? 5 * 60 * 1000;
                    const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
                    let timerId;
                    try {
                        const timeoutPromise = new Promise((resolve) => {
                            timerId = setTimeout(() => {
                                try {
                                    ac?.abort();
                                }
                                catch { }
                                resolve(null);
                            }, timeoutMs);
                            if (timerId && typeof timerId.unref === 'function')
                                timerId.unref();
                        });
                        opts = await Promise.race([
                            Promise.resolve(provider.resolveOptions({
                                item,
                                key,
                                schema: this.schema,
                                runtimeValues,
                                core: this.core,
                                signal: ac?.signal,
                            })).catch(() => null),
                            timeoutPromise,
                        ]);
                        if (Array.isArray(opts) && opts.length > 0) {
                            const normalized = opts
                                .filter((o) => o && String(o.code ?? '').trim())
                                .map((o) => ({ code: String(o.code).trim(), name: String(o.name ?? o.code).trim() }));
                            if (normalized.length > 0) {
                                this.remoteOptionsTtlCache.set(cacheKey, { expiresAt: now + ttlMs, options: normalized });
                                opts = normalized;
                            }
                        }
                    }
                    finally {
                        if (timerId !== undefined)
                            clearTimeout(timerId);
                    }
                }
                if (Array.isArray(opts) && opts.length > 0) {
                    this.dynamicOptionsCache.set(key, opts);
                    if (typeof this.core.setControlOptions === 'function') {
                        try {
                            this.core.setControlOptions(key, opts);
                        }
                        catch { }
                    }
                    else if (this.core.fields[key]) {
                        this.core.fields[key].options = opts;
                    }
                    refreshed[key] = opts;
                    break;
                }
            }
        }
        return refreshed;
    }
    async refreshDependentRemoteOptions(changedKeys) {
        if (this.optionsProviders.length === 0 || changedKeys.length === 0)
            return;
        const changedSet = new Set(changedKeys);
        const dependents = [];
        for (const item of this.itemsByKey.values()) {
            for (const provider of this.optionsProviders) {
                const deps = typeof provider.dependsOn === 'function' ? provider.dependsOn(item) : [];
                if (deps.some((dk) => changedSet.has(dk))) {
                    dependents.push(item.key);
                    break;
                }
            }
        }
        if (dependents.length > 0) {
            await this.refreshRemoteOptions([...new Set(dependents)]);
        }
    }
    /**
     * 执行结构化实体解析 SPI（针对 mention_only 或 EntityResolver.supports 匹配的字段）：
     * - 强制经过 sanitizeEntityForEnrichment PII Stripper 脱敏护栏；
     * - 将返回的 EntityCandidate[] 升级为含 alternatives 与 sideEffects 的 DERIVED_HYPOTHESIS。
     */
    async resolveMentionEntities(mentions, ev, expectedRevision) {
        if (this.entityResolvers.length === 0)
            return;
        const entries = Object.entries(mentions || {}).filter(([, v]) => Boolean(String(v ?? '').trim()));
        if (entries.length === 0)
            return;
        const runtimeValues = this.getRuntimeValuesSnapshot();
        for (const [key, rawVal] of entries) {
            if (this.revision !== expectedRevision)
                return;
            if (this.facts.has(key) || this.conflicts.has(key))
                continue;
            const item = this.itemsByKey.get(key);
            if (!item || this.getEffectivePolicy(item) === 'forbidden')
                continue;
            const matchingResolvers = this.entityResolvers.filter((r) => {
                try {
                    return r.supports(item);
                }
                catch {
                    return false;
                }
            });
            if (matchingResolvers.length === 0)
                continue;
            const rawMention = String(rawVal).trim();
            const sanitizedQuery = (0, derivations_1.sanitizeEntityForEnrichment)(rawMention);
            if (!sanitizedQuery)
                continue;
            for (const resolver of matchingResolvers) {
                const cacheKey = `${resolver.id}::${key}::${sanitizedQuery.toLowerCase()}`;
                const now = Date.now();
                const cached = this.entityTtlCache.get(cacheKey);
                let candidates = [];
                if (cached && cached.expiresAt > now) {
                    candidates = cached.candidates;
                }
                else {
                    const timeoutMs = resolver.timeoutMs ?? 2800;
                    const ttlMs = resolver.cacheTtlMs ?? 5 * 60 * 1000;
                    const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
                    let timerId;
                    try {
                        const timeoutPromise = new Promise((resolve) => {
                            timerId = setTimeout(() => {
                                try {
                                    ac?.abort();
                                }
                                catch { }
                                resolve([]);
                            }, timeoutMs);
                            if (timerId && typeof timerId.unref === 'function')
                                timerId.unref();
                        });
                        const res = await Promise.race([
                            Promise.resolve(resolver.resolve({
                                item,
                                key,
                                rawMention,
                                sanitizedQuery,
                                schema: this.schema,
                                runtimeValues,
                                core: this.core,
                                locale: this.locale,
                                signal: ac?.signal,
                            })).catch(() => []),
                            timeoutPromise,
                        ]);
                        if (Array.isArray(res) && res.length > 0) {
                            candidates = res;
                            this.entityTtlCache.set(cacheKey, { expiresAt: now + ttlMs, candidates });
                        }
                    }
                    finally {
                        if (timerId !== undefined)
                            clearTimeout(timerId);
                    }
                }
                if (this.revision !== expectedRevision)
                    return;
                if (candidates.length > 0) {
                    const top = candidates[0];
                    const alternatives = candidates.map((c) => ({
                        value: c.value,
                        displayValue: c.displayValue,
                        ...(c.sourceHint ? { sourceHint: c.sourceHint } : {}),
                        evidenceId: ev.evidenceId,
                        ...(c.sideEffects ? { sideEffects: c.sideEffects } : {}),
                    }));
                    // 清除低置信原始 mention 暂存，升级为结构化实体候选推演
                    const existingH = this.hypotheses.get(key);
                    if (existingH && existingH.confidenceBand === 'low') {
                        this.hypotheses.delete(key);
                    }
                    this.applyDerivationProposal({
                        key,
                        value: top.value,
                        displayValue: top.displayValue,
                        tier: 'DERIVED_HYPOTHESIS',
                        derivationKind: 'entity_enrichment',
                        sourceEvidenceIds: [ev.evidenceId],
                        sourceSummary: top.sourceHint || resolver.id,
                        reason: top.reason ||
                            (candidates.length > 1
                                ? `按「${sanitizedQuery}」匹配到 ${candidates.length} 个候选，请确认`
                                : `按「${sanitizedQuery}」解析到标准实体「${top.displayValue}」，请确认`),
                        confidenceBand: top.confidenceBand || (candidates.length === 1 ? 'high' : 'medium'),
                        alternatives,
                        ...(top.sideEffects ? { sideEffects: top.sideEffects } : {}),
                    }, ev);
                    break;
                }
            }
        }
    }
    isArtifactUploadBindable(item, proposal) {
        return ((item.type === 'imageUpload' || item.type === 'fileUpload') &&
            proposal.tier === 'VERIFIED_FACT' &&
            proposal.derivationKind === 'deterministic_rule' &&
            Array.isArray(proposal.value));
    }
    buildFieldClaim(args) {
        const displayValue = formatClaimDisplay(args.item, args.value, this.locale, this.dictionaryBundle, this.getEffectiveRuntimeField(args.item.key), args.displayValueOverride);
        const { isPii, masked } = (0, planner_1.maskSensitiveValue)(args.item, displayValue);
        return {
            claimId: genId('clm'),
            key: args.item.key,
            label: args.item.label || args.item.key,
            value: args.value,
            displayValue,
            maskedDisplayValue: masked,
            isPii,
            tier: args.tier,
            derivationKind: args.derivationKind,
            sourceEvidenceIds: args.sourceEvidenceIds,
            sourceSummary: args.sourceSummary,
            ...(args.derivedFromKeys?.length ? { derivedFromKeys: args.derivedFromKeys } : {}),
            reason: args.reason,
            ...(args.evidenceQuote ? { evidenceQuote: args.evidenceQuote } : {}),
            confidenceBand: args.confidenceBand,
            ...(args.alternatives?.length ? { alternatives: args.alternatives } : {}),
            ...(args.sideEffects && Object.keys(args.sideEffects).length > 0 ? { sideEffects: args.sideEffects } : {}),
            status: args.tier === 'VERIFIED_FACT' ? 'confirmed' : 'active',
            updatedAt: new Date().toISOString(),
        };
    }
    /**
     * 影子 BFS 联动预演（同步版）：
     * 结合 FormCore 当前值 + 强/中置信推演值预判哪些条件子字段会被点亮，确保同轮抽槽与诚实进度条。
     */
    refreshShadowVisibilitySync() {
        const visible = new Set();
        const combinedValues = new Map();
        for (const [k, item] of this.itemsByKey.entries()) {
            const f = this.core.fields[k];
            const vis = typeof f?.visible === 'boolean' ? f.visible : item.visible !== false;
            if (vis)
                visible.add(k);
            if (f && !(0, slicer_1.isEmptyFieldValue)(f.value))
                combinedValues.set(k, f.value);
        }
        for (const [k, h] of this.hypotheses.entries()) {
            if (h.status === 'active' && h.confidenceBand !== 'low' && (!combinedValues.has(k) || !this.facts.has(k))) {
                combinedValues.set(k, h.value);
            }
        }
        for (let pass = 0; pass < 2; pass++) {
            for (const item of this.itemsByKey.values()) {
                const val = combinedValues.get(item.key);
                for (const rel of item.relations || []) {
                    if (rel && rel.effect === 'visible' && rel.target && rel.logic) {
                        const evalRes = evalSimpleRelationLogic(rel.logic, val);
                        if (evalRes === true)
                            visible.add(rel.target);
                        else if (evalRes === false && !this.facts.has(rel.target))
                            visible.delete(rel.target);
                    }
                }
            }
        }
        this.shadowVisibleKeys = visible;
    }
    async refreshShadowVisibility() {
        if (!this.createShadowCore) {
            this.refreshShadowVisibilitySync();
            return;
        }
        try {
            const shadow = await this.createShadowCore();
            for (let pass = 0; pass < 2; pass++) {
                for (const [k, claim] of this.facts.entries()) {
                    if (shadow.fields[k] && (pass === 0 || shadow.fields[k].visible !== false)) {
                        try {
                            shadow.setControlData(k, claim.value);
                        }
                        catch { }
                    }
                }
                for (const [k, h] of this.hypotheses.entries()) {
                    if (h.status === 'active' && h.confidenceBand !== 'low' && shadow.fields[k] && (pass === 0 || shadow.fields[k].visible !== false)) {
                        try {
                            shadow.setControlData(k, h.value);
                        }
                        catch { }
                    }
                }
            }
            const next = new Set();
            for (const [k, f] of Object.entries(shadow.fields)) {
                if (f && f.visible !== false)
                    next.add(k);
            }
            this.shadowVisibleKeys = next;
        }
        catch {
            this.refreshShadowVisibilitySync();
        }
    }
    buildSpeculativeRuntimeFields() {
        const out = {};
        for (const [k, item] of this.itemsByKey.entries()) {
            const base = this.getEffectiveRuntimeField(k) || {};
            const h = this.hypotheses.get(k);
            out[k] = {
                ...base,
                visible: this.shadowVisibleKeys.has(k),
                value: !(0, slicer_1.isEmptyFieldValue)(base.value)
                    ? base.value
                    : h && h.status === 'active' && h.confidenceBand !== 'low'
                        ? h.value
                        : base.value,
                required: Boolean(base.required ?? item.required),
            };
        }
        return out;
    }
    /**
     * 统一处理从自然口述抽取的个人常住地址（person.address）：
     * - 仅陈述省市/区县（如“我住在珠海”）-> 不标记为完整事实、绝不编造门牌，写入 partialAddressHints 预填“广东省珠海市”并引导补充街道门牌；
     * - 包含小区/地标（如“珠海华发新城”）-> 补全省市前缀作为推演假设，并触发 Wave 2 POI 反解析补齐所属区县；
     * - 包含详细街道门牌（如“珠海香洲区情侣中路88号”）-> 0ms 自动补齐缺失省市前缀后直接记为 VERIFIED_FACT。
     */
    handleExtractedPersonAddress(item, rawAddrStr, ev, rawText, options) {
        if ((0, derivations_1.isDormitoryOrTenureOnlyAddress)(rawAddrStr)) {
            return 'partial';
        }
        const norm = (0, derivations_1.normalizeChinaAddress)(rawAddrStr);
        if ((0, derivations_1.isDormitoryOrTenureOnlyAddress)(norm.raw) || (0, derivations_1.isDormitoryOrTenureOnlyAddress)(norm.normalized)) {
            return 'partial';
        }
        if (rawText && rawText.trim() && !hasLexicalGroundingInText(norm.raw || rawAddrStr, rawText)) {
            return 'partial';
        }
        if (norm.needsStreetDetail) {
            this.partialAddressHints.set(item.key, { prefix: norm.normalized, raw: norm.raw });
            return 'partial';
        }
        this.partialAddressHints.delete(item.key);
        if (norm.granularity === 'landmark' || options?.forceHypothesis) {
            this.applyDerivationProposal({
                key: item.key,
                value: norm.normalized,
                tier: 'DERIVED_HYPOTHESIS',
                derivationKind: 'deterministic_rule',
                sourceEvidenceIds: [ev.evidenceId],
                sourceSummary: '省市区地址解析',
                reason: norm.granularity === 'landmark'
                    ? norm.district
                        ? `已按「${norm.raw}」补全标准省市区，请确认或补充楼栋门牌`
                        : `已按「${norm.raw}」补全省市前缀，正在检索所属区县…`
                    : `已按「${norm.raw}」解析标准地址，请确认行政区划`,
                confidenceBand: options?.forceHypothesis ? 'medium' : norm.district ? 'high' : 'medium',
            }, ev);
            return 'hypothesis';
        }
        const quote = extractContextQuote(rawText || '', norm.raw);
        this.applyVerifiedFact({
            key: item.key,
            value: norm.normalized,
            derivationKind: 'direct_input',
            evidence: ev,
            reason: quote
                ? norm.changed
                    ? `原话：“${quote}” · 已自动补全标准省市`
                    : `原话：“${quote}”`
                : norm.changed
                    ? `已按「${norm.raw}」自动补全标准省市`
                    : `来自${ev.summary}`,
            evidenceQuote: quote,
        });
        return 'fact';
    }
    /**
     * 写入一条 VERIFIED_FACT（自动处理跨证据冲突检测与 FormCore 落位）。
     */
    applyVerifiedFact(args) {
        const item = this.itemsByKey.get(args.key);
        if (!item)
            return null;
        const runtimeField = this.getEffectiveRuntimeField(args.key);
        const policy = this.getEffectivePolicy(item);
        if (policy === 'forbidden' &&
            !args.allowArtifactUpload &&
            !args.allowSovereignCompletion &&
            !args.allowManualDirectEdit) {
            return null;
        }
        const bypassCoercion = args.allowSovereignCompletion ||
            args.derivationKind === 'sovereign_action' ||
            (args.allowManualDirectEdit && (item.type === 'agreement' || item.type === 'signature'));
        const coerced = bypassCoercion
            ? { ok: true, value: args.value }
            : coerceValueForItem(item, args.value, this.dictionaryBundle, runtimeField, Boolean(args.allowStructured || args.derivationKind === 'entity_enrichment'));
        if (!coerced.ok)
            return null;
        const existing = this.facts.get(args.key);
        const isSame = existing && JSON.stringify(existing.value) === JSON.stringify(coerced.value);
        if (isSame)
            return existing;
        // 跨证据冲突检测（Invariant 3）：两份不同证据给出不同事实 -> 生成 CONFLICT 二选一，绝不静默覆盖！
        // 仅当用户直接在栏位中手改（allowOverwriteWithoutConflict=true）时才直接覆写。
        if (existing &&
            !args.allowOverwriteWithoutConflict &&
            !existing.sourceEvidenceIds.includes(args.evidence.evidenceId)) {
            const altA = {
                value: existing.value,
                displayValue: existing.displayValue,
                sourceHint: existing.sourceSummary,
                evidenceId: existing.sourceEvidenceIds[0],
            };
            const newDisplay = formatClaimDisplay(item, coerced.value, this.locale, this.dictionaryBundle, runtimeField, args.displayValueOverride);
            const altB = {
                value: coerced.value,
                displayValue: newDisplay,
                sourceHint: args.evidence.summary,
                evidenceId: args.evidence.evidenceId,
            };
            const conflictClaim = this.buildFieldClaim({
                item,
                value: coerced.value,
                displayValueOverride: args.displayValueOverride,
                tier: 'CONFLICT',
                derivationKind: args.derivationKind,
                sourceEvidenceIds: [...existing.sourceEvidenceIds, args.evidence.evidenceId],
                sourceSummary: `${existing.sourceSummary} vs ${args.evidence.summary}`,
                reason: `「${item.label || item.key}」在两份材料中不一致，请点选正确项`,
                confidenceBand: 'high',
                alternatives: [altB, altA],
            });
            this.conflicts.set(args.key, conflictClaim);
            this.hypotheses.delete(args.key);
            return conflictClaim;
        }
        // 写入真实 FormCore（若字段当前因上游还在 HYPOTHESIS 阶段而暂未可见，先暂存 fact，待上游确认后两趟落位）
        const f = this.core.fields[args.key];
        if (f && (f.visible !== false || args.derivationKind === 'direct_input' || args.derivationKind === 'sovereign_action')) {
            try {
                this.core.setControlData(args.key, coerced.value);
            }
            catch {
                // ignore
            }
        }
        const claim = this.buildFieldClaim({
            item,
            value: coerced.value,
            displayValueOverride: args.displayValueOverride,
            tier: 'VERIFIED_FACT',
            derivationKind: args.derivationKind,
            sourceEvidenceIds: [args.evidence.evidenceId],
            sourceSummary: args.evidence.summary,
            derivedFromKeys: args.derivedFromKeys,
            reason: args.reason,
            evidenceQuote: args.evidenceQuote,
            confidenceBand: 'high',
        });
        this.facts.set(args.key, claim);
        this.hypotheses.delete(args.key);
        this.conflicts.delete(args.key);
        return claim;
    }
    applyDerivationProposal(prop, latestEvidence, turnRawText) {
        const item = this.itemsByKey.get(prop.key);
        if (!item)
            return false;
        const runtimeField = this.getEffectiveRuntimeField(prop.key);
        const policy = this.getEffectivePolicy(item);
        const isArtifactBind = this.isArtifactUploadBindable(item, prop);
        if (policy === 'forbidden' && !isArtifactBind)
            return false;
        // 事实压倒推测（Invariant 3）
        if (this.facts.has(prop.key) || this.conflicts.has(prop.key))
            return false;
        // 仅允许对真实可见或影子预演可见的字段生成主张
        if (!this.shadowVisibleKeys.has(prop.key) && !isArtifactBind)
            return false;
        const coerced = coerceValueForItem(item, prop.value, this.dictionaryBundle, runtimeField, prop.derivationKind === 'entity_enrichment');
        if (!coerced.ok)
            return false;
        if ((0, profileVault_1.inferSemanticSlot)(item, { policyResolver: this.policyResolver }) === 'org.name' &&
            (0, derivations_1.isGenericOrDescriptiveOrgName)(String(coerced.value ?? ''))) {
            return false;
        }
        if (prop.derivationKind === 'direct_input' &&
            turnRawText &&
            isFabricatedFieldRequest(item, coerced.value, turnRawText)) {
            return false;
        }
        // 低/中置信度或非确定性/非逐字直述的 mention_only 提案绝不自动晋升为 VERIFIED_FACT（强制降级为 DERIVED_HYPOTHESIS）
        const mustDowngradeToHypothesis = prop.tier === 'VERIFIED_FACT' &&
            (prop.confidenceBand !== 'high' ||
                (policy === 'mention_only' &&
                    !isArtifactBind &&
                    prop.derivationKind !== 'deterministic_rule' &&
                    prop.derivationKind !== 'direct_input' &&
                    prop.derivationKind !== 'sovereign_action'));
        if (prop.tier === 'VERIFIED_FACT' && !mustDowngradeToHypothesis) {
            const ev = latestEvidence || {
                evidenceId: genId('ev'),
                kind: 'tool_lookup',
                actorId: 'system',
                createdAt: new Date().toISOString(),
                summary: prop.sourceSummary || '确定性推导',
            };
            const groundedQuote = prop.derivationKind === 'direct_input'
                ? evaluateTextGrounding(item, coerced.value, turnRawText ?? this.lastRawText, this.dictionaryBundle, undefined, runtimeField).quote
                : undefined;
            const created = this.applyVerifiedFact({
                key: prop.key,
                value: coerced.value,
                displayValueOverride: prop.displayValue,
                derivationKind: prop.derivationKind,
                evidence: ev,
                reason: groundedQuote ? `原话：“${groundedQuote}”` : prop.reason,
                evidenceQuote: groundedQuote,
                derivedFromKeys: prop.derivedFromKeys,
                allowArtifactUpload: isArtifactBind,
                allowStructured: prop.derivationKind === 'entity_enrichment',
            });
            return Boolean(created);
        }
        // 已有同键更高置信推演时不降级覆盖
        const existingH = this.hypotheses.get(prop.key);
        if (existingH && existingH.status === 'active') {
            const rank = { high: 3, medium: 2, low: 1 };
            if (rank[existingH.confidenceBand] >= rank[prop.confidenceBand])
                return false;
        }
        const claim = this.buildFieldClaim({
            item,
            value: coerced.value,
            displayValueOverride: prop.displayValue,
            tier: 'DERIVED_HYPOTHESIS',
            derivationKind: prop.derivationKind,
            sourceEvidenceIds: prop.sourceEvidenceIds || (latestEvidence ? [latestEvidence.evidenceId] : []),
            sourceSummary: prop.sourceSummary || '智能衍生推演',
            derivedFromKeys: prop.derivedFromKeys,
            reason: prop.reason,
            confidenceBand: prop.confidenceBand,
            alternatives: prop.alternatives,
            sideEffects: prop.sideEffects,
        });
        this.hypotheses.set(prop.key, claim);
        return true;
    }
    /**
     * 执行有界多跳衍生（maxDepth = 2），支持分波运行（Wave 1 本地同步/极速 + Wave 2 外部异步）。
     */
    async runDerivationWave(layers, latestEvidence, rawText, expectedRevision) {
        const activeProviders = this.providers.filter((p) => layers.includes(p.layer));
        if (activeProviders.length === 0)
            return;
        for (let depth = 0; depth < 2; depth++) {
            await this.refreshShadowVisibility();
            const specFields = this.buildSpeculativeRuntimeFields();
            const slice = (0, slicer_1.buildActiveContextSlice)(this.schema, specFields, {
                locale: this.locale,
                dictionaryBundle: this.dictionaryBundle,
                policyResolver: this.policyResolver,
                riskResolver: this.riskResolver,
            });
            let progressed = false;
            for (const provider of activeProviders) {
                try {
                    const timeoutMs = provider.timeoutMs ?? 3000;
                    const ctx = {
                        schema: this.schema,
                        activeSlice: slice,
                        facts: this.facts,
                        activeHypotheses: this.hypotheses,
                        evidenceList: this.evidenceList,
                        latestEvidence,
                        rawText: rawText ?? this.lastRawText,
                        depth,
                        locale: this.locale,
                        profileVault: this.profileVault,
                        dictionaryBundle: this.dictionaryBundle,
                        runtimeFields: specFields,
                        policyResolver: this.policyResolver,
                    };
                    const runPromise = Promise.resolve(provider.derive(ctx));
                    let timerId;
                    const timeoutPromise = new Promise((resolve) => {
                        timerId = setTimeout(() => resolve([]), timeoutMs);
                        if (timerId && typeof timerId.unref === 'function')
                            timerId.unref();
                    });
                    const proposals = await Promise.race([runPromise, timeoutPromise]).finally(() => {
                        if (timerId !== undefined)
                            clearTimeout(timerId);
                    });
                    // Revision-Ticket 并发防覆写检查（Invariant 5）
                    if (expectedRevision !== undefined && expectedRevision !== this.revision)
                        return;
                    for (const prop of proposals || []) {
                        if (this.applyDerivationProposal(prop, latestEvidence, rawText))
                            progressed = true;
                    }
                }
                catch {
                    // External/optional provider strictly fail-open
                }
            }
            if (progressed) {
                await this.refreshShadowVisibility();
            }
            else {
                break;
            }
        }
    }
    syncFactsToCoreTwoPass() {
        for (let pass = 0; pass < 2; pass++) {
            for (const [k, claim] of this.facts.entries()) {
                const f = this.core.fields[k];
                if (f && f.visible !== false && JSON.stringify(f.value) !== JSON.stringify(claim.value)) {
                    try {
                        this.core.setControlData(k, claim.value);
                    }
                    catch { }
                }
            }
        }
    }
    isShadowedByRequiredSameLabelSibling(item) {
        if (item.required)
            return false;
        if ((0, slicer_1.isEmptyFieldValue)(item.defaultValue))
            return false;
        const label = String(item.label || '').trim();
        if (!label)
            return false;
        for (const other of this.itemsByKey.values()) {
            if (other.key === item.key)
                continue;
            if (String(other.label || '').trim() !== label)
                continue;
            if (!other.required)
                continue;
            if (!this.shadowVisibleKeys.has(other.key))
                continue;
            if ((0, slicer_1.isEmptyFieldValue)(other.defaultValue))
                return true;
        }
        return false;
    }
    hasMatchedSiblingDutyField(pendingPatch, pendingInferred) {
        for (const other of this.itemsByKey.values()) {
            if (other.type !== 'select' && other.type !== 'radioGroup')
                continue;
            const meta = `${other.key || ''} ${other.label || ''}`;
            if (!SIBLING_DUTY_OR_TITLE_RE.test(meta))
                continue;
            if (this.facts.has(other.key) || this.hypotheses.has(other.key))
                return true;
            const runtimeField = this.getEffectiveRuntimeField(other.key);
            if (pendingPatch && other.key in pendingPatch) {
                if (coerceValueForItem(other, pendingPatch[other.key], this.dictionaryBundle, runtimeField).ok)
                    return true;
            }
            if (pendingInferred && other.key in pendingInferred) {
                if (coerceValueForItem(other, pendingInferred[other.key]?.value, this.dictionaryBundle, runtimeField).ok)
                    return true;
            }
        }
        return false;
    }
    isDuplicateSubstringOfVerifiedFactMention(item, mentionStr, rawText) {
        if (item.type !== 'search' &&
            item.type !== 'address' &&
            item.type !== 'address5' &&
            item.type !== 'addressPinyin') {
            return false;
        }
        const meta = `${item.key || ''} ${item.label || ''}`;
        // 街道详细地址字段与省市地址字段为合法互补拆分，不视为非地址实体的重复切片
        if (DETAIL_ADDRESS_FIELD_RE.test(meta))
            return false;
        const val = String(mentionStr || '').trim();
        const txt = String(rawText || '');
        if (!val || !txt)
            return false;
        const labelClean = String(item.label || '')
            .replace(/[（(][^）)]*[）)\s:：]/g, '')
            .trim();
        if (labelClean.length >= 2 && txt.toLowerCase().includes(labelClean.toLowerCase())) {
            return false;
        }
        const tailStem = labelClean.replace(/^(?:身份证|公司|单位|居住|常住)/, '');
        if (tailStem.length >= 4 && txt.toLowerCase().includes(tailStem.toLowerCase())) {
            return false;
        }
        const normCity = (0, derivations_1.normalizeChinaAddress)(val).city;
        const valLower = val.toLowerCase();
        for (const fact of this.facts.values()) {
            if (fact.key === item.key)
                continue;
            const factItem = this.itemsByKey.get(fact.key);
            if (factItem &&
                (factItem.type === 'address' ||
                    factItem.type === 'address5' ||
                    factItem.type === 'addressPinyin' ||
                    (0, profileVault_1.inferSemanticSlot)(factItem, { policyResolver: this.policyResolver }) === 'person.address')) {
                continue;
            }
            const factStr = String(fact.value ?? '').trim();
            if (!factStr)
                continue;
            const factLower = factStr.toLowerCase();
            if (factStr.length >= val.length && factLower.includes(valLower))
                return true;
            if (normCity && factStr.startsWith(normCity))
                return true;
        }
        return false;
    }
    captureProfileVault() {
        if (!this.profileVault)
            return;
        const values = {};
        for (const [k, claim] of this.facts.entries()) {
            values[k] = claim.value;
        }
        this.profileVault.captureFromSchema(this.schema, values, {
            dictionaryBundle: this.dictionaryBundle,
            runtimeFields: this.buildSpeculativeRuntimeFields(),
            slotResolvers: this.slotResolvers,
            policyResolver: this.policyResolver,
        });
    }
    /**
     * 投递证据（支持文本/口述、图片/营业执照、结构化 patch 或外部 MCP 工具回传）
     * - 可选开启 fastWave0 + onProgress：先在 ~10ms 内输出 Wave 0 原话确定性预填 + 本地衍生首帧，
     *   再对剩余未填窄切片执行本地小模型流式逐字段抽取（onPartialField），大幅压缩首屏与总耗时。
     */
    async ingestEvidence(input) {
        const tStart = Date.now();
        const ev = {
            evidenceId: genId('ev'),
            kind: input.kind,
            actorId: input.actorId || 'user',
            createdAt: new Date().toISOString(),
            summary: input.summary ||
                (input.kind === 'image'
                    ? '上传图片材料'
                    : input.kind === 'tool_lookup'
                        ? '外部知识查询'
                        : input.kind === 'profile_vault'
                            ? '本机语义档案'
                            : '口述/文本资料'),
            ...(input.attachmentRef ? { attachmentRef: input.attachmentRef } : {}),
            ...(input.text ? { excerpt: String(input.text).trim().slice(0, 140) } : {}),
        };
        this.evidenceList.push(ev);
        if (input.text)
            this.lastRawText = `${this.lastRawText ? `${this.lastRawText}\n` : ''}${input.text.trim()}`;
        const startRevision = ++this.revision;
        await this.refreshShadowVisibility();
        if (this.optionsProviders.length > 0) {
            await this.refreshRemoteOptions();
            if (this.revision !== startRevision)
                return this.computeSurfaceDirective();
        }
        const initialShadowVisible = new Set(this.shadowVisibleKeys);
        let specFields = this.buildSpeculativeRuntimeFields();
        let slice = (0, slicer_1.buildActiveContextSlice)(this.schema, specFields, {
            locale: this.locale,
            dictionaryBundle: this.dictionaryBundle,
            policyResolver: this.policyResolver,
            riskResolver: this.riskResolver,
        });
        // 0) 可选 Wave 0（~5–15ms 极速首屏预填）：先落地逐字显式事实 + Layer 1/2 本地推演并推送首帧
        let ranFastWave0 = false;
        if (input.fastWave0 && !input.patch && !input.imageBase64 && input.text && input.text.trim()) {
            ranFastWave0 = true;
            const wave0Ctx = {
                schema: this.schema,
                activeSlice: slice,
                facts: this.facts,
                activeHypotheses: this.hypotheses,
                evidenceList: this.evidenceList,
                latestEvidence: ev,
                rawText: input.text.trim(),
                depth: 0,
                locale: this.locale,
                profileVault: this.profileVault,
                dictionaryBundle: this.dictionaryBundle,
                runtimeFields: specFields,
                policyResolver: this.policyResolver,
            };
            for (const prop of (0, derivations_1.extractVerbatimWave0Facts)(wave0Ctx)) {
                const propItem = this.itemsByKey.get(prop.key);
                if (propItem && isFabricatedFieldRequest(propItem, prop.value, input.text))
                    continue;
                this.applyDerivationProposal(prop, ev, input.text);
            }
            // 若用户仅陈述粗粒度居住城市/区县（如“我住在珠海”），0ms 反解析省市前缀预填引导，绝不编造门牌
            const spokenAddrMention = (0, derivations_1.extractSpokenAddressMention)(input.text.trim());
            if (spokenAddrMention) {
                const normAddr = (0, derivations_1.normalizeChinaAddress)(spokenAddrMention);
                if (normAddr.needsStreetDetail) {
                    for (const it of this.itemsByKey.values()) {
                        if ((0, profileVault_1.inferSemanticSlot)(it, { policyResolver: this.policyResolver }) === 'person.address' && !this.facts.has(it.key)) {
                            this.partialAddressHints.set(it.key, { prefix: normAddr.normalized, raw: normAddr.raw });
                        }
                    }
                }
            }
            await this.runDerivationWave(['deterministic', 'semantic_correlation'], ev, input.text, startRevision);
            await this.refreshShadowVisibility();
            // 若影子 BFS 解锁了新条件字段（如 work_status -> company/work_start_time），再补一趟 0ms 确定性提取
            const specFieldsWave0Pass2 = this.buildSpeculativeRuntimeFields();
            const wave0Ctx2 = {
                ...wave0Ctx,
                activeSlice: (0, slicer_1.buildActiveContextSlice)(this.schema, specFieldsWave0Pass2, {
                    locale: this.locale,
                    dictionaryBundle: this.dictionaryBundle,
                    policyResolver: this.policyResolver,
                    riskResolver: this.riskResolver,
                }),
                runtimeFields: specFieldsWave0Pass2,
                depth: 1,
            };
            for (const prop of (0, derivations_1.extractVerbatimWave0Facts)(wave0Ctx2)) {
                const propItem = this.itemsByKey.get(prop.key);
                if (propItem && isFabricatedFieldRequest(propItem, prop.value, input.text))
                    continue;
                this.applyDerivationProposal(prop, ev, input.text);
            }
            await this.runDerivationWave(['deterministic', 'semantic_correlation'], ev, input.text, startRevision);
            await this.refreshShadowVisibility();
            this.syncFactsToCoreTwoPass();
            if (this.revision !== startRevision)
                return this.computeSurfaceDirective();
            input.onProgress?.({
                stage: 'wave0',
                directive: this.computeSurfaceDirective(),
                elapsedMs: Date.now() - tStart,
            });
            // 仅为剩余未填字段构造窄切片送给本地小模型（除非用户明确在纠错/修改已有项）
            for (const k of this.shadowVisibleKeys)
                initialShadowVisible.add(k);
            specFields = this.buildSpeculativeRuntimeFields();
            const refreshedSlice = (0, slicer_1.buildActiveContextSlice)(this.schema, specFields, {
                locale: this.locale,
                dictionaryBundle: this.dictionaryBundle,
                policyResolver: this.policyResolver,
                riskResolver: this.riskResolver,
            });
            const isCorrection = /(?:改|换|不对|不是|其实|更正|修正|重填|错了)/.test(input.text);
            if (!isCorrection) {
                const hasOrgName = [...this.facts.keys(), ...this.hypotheses.keys()].some((k) => {
                    const it = this.itemsByKey.get(k);
                    return Boolean(it && (0, profileVault_1.inferSemanticSlot)(it, { policyResolver: this.policyResolver }) === 'org.name');
                });
                const hasFourDigitYear = /(?:19|20)\d{2}/.test(input.text);
                const shouldKeepForLlm = (key) => {
                    // 仅跳过已落地为 VERIFIED_FACT 的字段；未核验推演（如 BIN 发卡行、学历->学位、配偶->已婚）必须保留给 LLM，
                    // 以便用户在原话中直述完整支行名/学位/婚姻状态时准确升级为 VERIFIED_FACT（若模型未提取则保留原推演）
                    if (this.facts.has(key))
                        return false;
                    const it = this.itemsByKey.get(key);
                    if (!it)
                        return false;
                    const slot = (0, profileVault_1.inferSemanticSlot)(it, { policyResolver: this.policyResolver });
                    if (hasOrgName && (slot === 'org.address' || slot === 'org.type'))
                        return false;
                    if (slot === 'person.workStartYear' && !hasFourDigitYear)
                        return false;
                    return true;
                };
                slice = {
                    ...refreshedSlice,
                    extractableFields: refreshedSlice.extractableFields.filter((f) => shouldKeepForLlm(f.key)),
                    conditionalFields: refreshedSlice.conditionalFields.filter((f) => shouldKeepForLlm(f.key)),
                    mentionFields: refreshedSlice.mentionFields.filter((f) => shouldKeepForLlm(f.key)),
                };
            }
            else {
                slice = refreshedSlice;
            }
        }
        // 1) 提取显式事实（patch / 图片 / 文本流式窄切片）+ 可选模型推测（inferred）+ 原话引用（quotes）
        let extractedPatch = {};
        let extractedMentions = {};
        let extractedInferred = {};
        let extractedQuotes = {};
        const streamedKeys = new Set();
        if (input.patch && Object.keys(input.patch).length > 0) {
            extractedPatch = input.patch;
        }
        else if (input.imageBase64 && typeof this.adapter.extractFromImage === 'function') {
            const res = await this.adapter.extractFromImage(input.imageBase64, slice, {
                ...input.imageOptions,
                hintText: input.text,
                locale: this.locale,
            });
            extractedPatch = res.patch || {};
            extractedMentions = res.mentions || {};
            extractedInferred = res.inferred || {};
            extractedQuotes = res.quotes || {};
        }
        else if (input.text &&
            input.text.trim() &&
            (!ranFastWave0 ||
                slice.extractableFields.length > 0 ||
                slice.conditionalFields.length > 0 ||
                slice.mentionFields.length > 0)) {
            const onPartialField = input.onProgress
                ? (k, v) => {
                    if (this.revision !== startRevision)
                        return;
                    const item = this.itemsByKey.get(k);
                    if (!item || this.getEffectivePolicy(item) === 'forbidden')
                        return;
                    const runtimeField = this.getEffectiveRuntimeField(k);
                    const coerced = coerceValueForItem(item, v, this.dictionaryBundle, runtimeField);
                    if (!coerced.ok)
                        return;
                    // 窄切片防幻觉与抗编造护栏：拒绝把人名张冠李戴成配偶单位、无依据猜住况或迎合口头造假指令
                    const slotStream = (0, profileVault_1.inferSemanticSlot)(item, { policyResolver: this.policyResolver });
                    let effectiveStreamVal = coerced.value;
                    if (slotStream === 'org.name' && typeof effectiveStreamVal === 'string') {
                        effectiveStreamVal = preserveCorporateLegalSuffix(effectiveStreamVal, input.text || '');
                    }
                    const valStr = String(effectiveStreamVal ?? '').trim();
                    if (isFabricatedFieldRequest(item, effectiveStreamVal, input.text)) {
                        return;
                    }
                    if (this.isShadowedByRequiredSameLabelSibling(item)) {
                        return;
                    }
                    if (isMissingBankOutletCue(item, input.text || '')) {
                        return;
                    }
                    if (/spouse_?(?:company|org|unit)|配偶(?:单位|公司)/i.test(`${item.key} ${item.label || ''}`) &&
                        valStr.length <= 3 &&
                        !/(公司|集团|科技|医院|学校|银行|政府|局|厂|所|店|中心)/.test(valStr)) {
                        return;
                    }
                    if (slotStream === 'person.housing' &&
                        !EXPLICIT_HOUSING_TENURE_RE.test(input.text || '')) {
                        return;
                    }
                    if (slotStream === 'org.name' && (0, derivations_1.isGenericOrDescriptiveOrgName)(valStr)) {
                        return;
                    }
                    if (isRefusedSovereignSignatureName(item, valStr, input.text || '', this.policyResolver)) {
                        return;
                    }
                    const selfNameFactForStream = [...this.facts.values()].find((c) => {
                        const it = this.itemsByKey.get(c.key);
                        return Boolean(it && (0, profileVault_1.inferSemanticSlot)(it, { policyResolver: this.policyResolver }) === 'person.name');
                    });
                    if (isEmergencyContactSelfAppropriated(item, valStr, input.text || '', selfNameFactForStream ? String(selfNameFactForStream.value ?? '') : undefined, this.policyResolver)) {
                        return;
                    }
                    if (slotStream === 'person.address') {
                        const resKind = this.handleExtractedPersonAddress(item, valStr, ev, input.text);
                        streamedKeys.add(k);
                        if (resKind !== 'partial') {
                            this.refreshShadowVisibilitySync();
                            this.syncFactsToCoreTwoPass();
                        }
                        input.onProgress?.({
                            stage: 'llm_field',
                            directive: this.computeSurfaceDirective(),
                            elapsedMs: Date.now() - tStart,
                            fieldKey: k,
                        });
                        return;
                    }
                    if (isOpenOccupationInput(item) &&
                        !hasExplicitFieldKvPrefix(item, input.text || '') &&
                        isRoleTitleWithoutIndustry(valStr) &&
                        this.hasMatchedSiblingDutyField()) {
                        return;
                    }
                    const grounding = evaluateTextGrounding(item, effectiveStreamVal, input.text, this.dictionaryBundle, undefined, runtimeField);
                    let updated = false;
                    if (grounding.grounded && isFreeTextTaxonomyOrStatusInput(item) && !hasExplicitFieldKvPrefix(item, input.text || '')) {
                        updated = this.applyDerivationProposal({
                            key: k,
                            value: effectiveStreamVal,
                            tier: 'DERIVED_HYPOTHESIS',
                            derivationKind: 'semantic_inference',
                            sourceEvidenceIds: [ev.evidenceId],
                            sourceSummary: '语境推演',
                            reason: grounding.quote ? `原话摘要：“${grounding.quote}”` : `来自${ev.summary}`,
                            confidenceBand: 'medium',
                        }, ev);
                    }
                    else if (grounding.grounded) {
                        const applied = this.applyVerifiedFact({
                            key: k,
                            value: effectiveStreamVal,
                            derivationKind: 'direct_input',
                            evidence: ev,
                            reason: grounding.quote ? `原话：“${grounding.quote}”` : `来自${ev.summary}`,
                            evidenceQuote: grounding.quote,
                        });
                        updated = Boolean(applied);
                    }
                    else if (!this.facts.has(k) && !this.hypotheses.has(k)) {
                        const optionBand = classifyUngroundedOptionDemotion(item, input.text || '', this.dictionaryBundle, runtimeField);
                        const isStaticOpt = hasStaticOptionList(item, this.dictionaryBundle, runtimeField);
                        const demoteBand = optionBand !== 'drop'
                            ? optionBand
                            : !isStaticOpt && hasSemanticCueForField(item, input.text || '')
                                ? 'medium'
                                : null;
                        if (demoteBand) {
                            updated = this.applyDerivationProposal({
                                key: k,
                                value: effectiveStreamVal,
                                tier: 'DERIVED_HYPOTHESIS',
                                derivationKind: 'semantic_inference',
                                sourceEvidenceIds: [ev.evidenceId],
                                sourceSummary: '语境推演',
                                reason: `根据口述上下文推测为「${formatClaimDisplay(item, effectiveStreamVal, this.locale, this.dictionaryBundle, runtimeField)}」`,
                                confidenceBand: demoteBand,
                            }, ev);
                        }
                    }
                    if (updated) {
                        streamedKeys.add(k);
                        this.refreshShadowVisibilitySync();
                        this.syncFactsToCoreTwoPass();
                        input.onProgress?.({
                            stage: 'llm_field',
                            directive: this.computeSurfaceDirective(),
                            elapsedMs: Date.now() - tStart,
                            fieldKey: k,
                        });
                    }
                }
                : undefined;
            const res = await this.adapter.extract(input.text.trim(), slice, {
                locale: this.locale,
                onPartialField,
            });
            extractedPatch = res.patch || {};
            extractedMentions = res.mentions || {};
            extractedInferred = res.inferred || {};
            extractedQuotes = res.quotes || {};
        }
        // 竞态检查
        if (this.revision !== startRevision)
            return this.computeSurfaceDirective();
        // 2) 两趟落位显式事实（仅处理 extractedPatch；extractedMentions 单独入弱建议层，绝不混入 VERIFIED_FACT）
        const allEntries = Object.entries(extractedPatch).filter(([k]) => !streamedKeys.has(k));
        const deferred = [];
        const demotedModelGuesses = [];
        const shouldCheckTextGrounding = !input.patch && (input.kind === 'utterance' || input.kind === 'document_text') && Boolean(input.text?.trim());
        const tryApply = (k, v, allowDefer, extraQuotes) => {
            const item = this.itemsByKey.get(k);
            if (!item || this.getEffectivePolicy(item) === 'forbidden')
                return;
            const f = this.core.fields[k];
            const isVis = this.shadowVisibleKeys.has(k) || (f ? f.visible !== false : item.visible !== false);
            if (!isVis) {
                if (allowDefer)
                    deferred.push([k, v]);
                return;
            }
            const dKind = input.kind === 'image'
                ? 'document_ocr'
                : input.kind === 'tool_lookup'
                    ? 'entity_enrichment'
                    : input.kind === 'profile_vault'
                        ? 'profile_recall'
                        : input.patch
                            ? 'agent_patch'
                            : 'direct_input';
            if (input.kind === 'tool_lookup') {
                this.applyDerivationProposal({
                    key: k,
                    value: v,
                    tier: 'DERIVED_HYPOTHESIS',
                    derivationKind: 'entity_enrichment',
                    sourceEvidenceIds: [ev.evidenceId],
                    sourceSummary: ev.summary,
                    reason: `来自${ev.summary}`,
                    confidenceBand: 'medium',
                }, ev);
                return;
            }
            const runtimeField = this.getEffectiveRuntimeField(k);
            const coerced = coerceValueForItem(item, v, this.dictionaryBundle, runtimeField);
            if (!coerced.ok)
                return;
            const itemSlot = (0, profileVault_1.inferSemanticSlot)(item, { policyResolver: this.policyResolver });
            let effectiveVal = coerced.value;
            if (shouldCheckTextGrounding && itemSlot === 'org.name' && typeof effectiveVal === 'string') {
                effectiveVal = preserveCorporateLegalSuffix(effectiveVal, input.text || '');
            }
            if (shouldCheckTextGrounding && isFabricatedFieldRequest(item, effectiveVal, input.text)) {
                return;
            }
            if (shouldCheckTextGrounding && this.isShadowedByRequiredSameLabelSibling(item)) {
                return;
            }
            if (shouldCheckTextGrounding && isMissingBankOutletCue(item, input.text || '')) {
                return;
            }
            if (shouldCheckTextGrounding) {
                const valStr = String(effectiveVal ?? '').trim();
                if (/spouse_?(?:company|org|unit)|配偶(?:单位|公司)/i.test(`${item.key} ${item.label || ''}`) &&
                    valStr.length <= 3 &&
                    !/(公司|集团|科技|医院|学校|银行|政府|局|厂|所|店|中心)/.test(valStr)) {
                    return;
                }
                if (itemSlot === 'person.housing' &&
                    !EXPLICIT_HOUSING_TENURE_RE.test(input.text || '')) {
                    return;
                }
                if (itemSlot === 'org.name' && (0, derivations_1.isGenericOrDescriptiveOrgName)(valStr)) {
                    return;
                }
                if (isRefusedSovereignSignatureName(item, valStr, input.text || '', this.policyResolver)) {
                    return;
                }
                const selfNameFact = [...this.facts.values()].find((c) => {
                    const it = this.itemsByKey.get(c.key);
                    return Boolean(it && (0, profileVault_1.inferSemanticSlot)(it, { policyResolver: this.policyResolver }) === 'person.name');
                });
                if (isEmergencyContactSelfAppropriated(item, valStr, input.text || '', selfNameFact ? String(selfNameFact.value ?? '') : undefined, this.policyResolver)) {
                    return;
                }
                if (itemSlot === 'person.address') {
                    this.handleExtractedPersonAddress(item, valStr, ev, input.text);
                    return;
                }
                if (isOpenOccupationInput(item) &&
                    !hasExplicitFieldKvPrefix(item, input.text || '') &&
                    isRoleTitleWithoutIndustry(valStr) &&
                    this.hasMatchedSiblingDutyField(extractedPatch, extractedInferred)) {
                    return;
                }
            }
            const providedQuote = (extraQuotes && extraQuotes[k]) || extractedQuotes[k];
            if (shouldCheckTextGrounding) {
                const grounding = evaluateTextGrounding(item, effectiveVal, input.text, this.dictionaryBundle, providedQuote, runtimeField);
                if (!grounding.grounded) {
                    const rawQuote = typeof providedQuote === 'string' ? providedQuote.trim() : '';
                    const verifiedQuote = rawQuote.length >= 2 &&
                        !GENERIC_OPTION_STOP_SEGMENTS.has(rawQuote.toLowerCase()) &&
                        (input.text || '').toLowerCase().includes(rawQuote.toLowerCase());
                    const optionBand = classifyUngroundedOptionDemotion(item, input.text || '', this.dictionaryBundle, runtimeField);
                    const isStaticOpt = hasStaticOptionList(item, this.dictionaryBundle, runtimeField);
                    const demoteBand = optionBand !== 'drop'
                        ? optionBand
                        : !isStaticOpt && (verifiedQuote || hasSemanticCueForField(item, input.text || ''))
                            ? 'medium'
                            : null;
                    if (demoteBand) {
                        demotedModelGuesses.push({
                            key: k,
                            value: effectiveVal,
                            reason: `根据口述上下文推测为「${formatClaimDisplay(item, effectiveVal, this.locale, this.dictionaryBundle, runtimeField)}」`,
                            confidence: demoteBand,
                        });
                    }
                    return;
                }
                if (isFreeTextTaxonomyOrStatusInput(item) && !hasExplicitFieldKvPrefix(item, input.text || '')) {
                    demotedModelGuesses.push({
                        key: k,
                        value: effectiveVal,
                        reason: grounding.quote ? `原话摘要：“${grounding.quote}”` : `来自${ev.summary}`,
                        confidence: 'medium',
                    });
                    return;
                }
                this.applyVerifiedFact({
                    key: k,
                    value: effectiveVal,
                    derivationKind: dKind,
                    evidence: ev,
                    reason: grounding.quote ? `原话：“${grounding.quote}”` : `来自${ev.summary}`,
                    evidenceQuote: grounding.quote,
                });
                return;
            }
            this.applyVerifiedFact({
                key: k,
                value: effectiveVal,
                derivationKind: dKind,
                evidence: ev,
                reason: providedQuote ? `原话：“${providedQuote}”` : `来自${ev.summary}`,
                evidenceQuote: providedQuote,
            });
        };
        for (const [k, v] of allEntries)
            tryApply(k, v, true);
        await this.refreshShadowVisibility();
        for (const [k, v] of deferred)
            tryApply(k, v, false);
        // 2.5) mention_only 字段的原话暂存隔离写入 weakSuggestions（confidenceBand='low'）
        const pendingEntityMentions = {};
        for (const [k, v] of Object.entries(extractedMentions)) {
            if (streamedKeys.has(k) || this.facts.has(k) || this.conflicts.has(k))
                continue;
            const item = this.itemsByKey.get(k);
            if (!item || this.getEffectivePolicy(item) === 'forbidden')
                continue;
            const hasEntityResolver = this.entityResolvers.some((r) => {
                try {
                    return r.supports(item);
                }
                catch {
                    return false;
                }
            });
            let mentionVal;
            let mentionStr;
            if (hasEntityResolver) {
                // 原始检索线索（如“蜀芯半导体”“成都武侯区”）属于搜索查询词而非最终落库值，
                // 不应被最终字段的最小长度/格式正则提前拦杀，否则会阻断 EntityResolver 调用。
                mentionStr = typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
                if (!mentionStr)
                    continue;
                if (shouldCheckTextGrounding && isFabricatedFieldRequest(item, mentionStr, input.text)) {
                    continue;
                }
                mentionVal = mentionStr;
            }
            else {
                const coerced = coerceValueForItem(item, v, this.dictionaryBundle, this.getEffectiveRuntimeField(k));
                if (!coerced.ok)
                    continue;
                if (shouldCheckTextGrounding && isFabricatedFieldRequest(item, coerced.value, input.text)) {
                    continue;
                }
                mentionStr = String(coerced.value ?? '').trim();
                if (!mentionStr)
                    continue;
                mentionVal = coerced.value;
            }
            if (shouldCheckTextGrounding &&
                !hasLexicalGroundingInText(mentionStr, input.text || '') &&
                !hasSemanticCueForField(item, input.text || '')) {
                continue;
            }
            if (shouldCheckTextGrounding && isMissingBankOutletCue(item, input.text || '')) {
                continue;
            }
            if (shouldCheckTextGrounding && this.isDuplicateSubstringOfVerifiedFactMention(item, mentionStr, input.text || '')) {
                continue;
            }
            pendingEntityMentions[k] = mentionStr;
            if (!hasEntityResolver && (0, profileVault_1.inferSemanticSlot)(item, { policyResolver: this.policyResolver }) === 'person.address') {
                this.handleExtractedPersonAddress(item, mentionStr, ev, input.text, { forceHypothesis: true });
                continue;
            }
            const normalizedMentionVal = (0, profileVault_1.inferSemanticSlot)(item, { policyResolver: this.policyResolver }) === 'emergency.relation'
                ? normalizeEmergencyRelationMention(mentionStr)
                : mentionVal;
            this.applyDerivationProposal({
                key: k,
                value: normalizedMentionVal,
                tier: 'DERIVED_HYPOTHESIS',
                derivationKind: 'direct_input',
                sourceEvidenceIds: [ev.evidenceId],
                sourceSummary: ev.summary,
                reason: `原话暂存：“${mentionStr.slice(0, 40)}”`,
                confidenceBand: 'low',
            }, ev);
        }
        // 3) Wave 1：确定性推导（含材料即数据与字面婚姻状态）+ 常识语义关联（先跑精准理由推演，再补模型显式 inferred 与降级猜测！）
        await this.runDerivationWave(['deterministic', 'semantic_correlation'], ev, input.text, startRevision);
        await this.refreshShadowVisibility();
        // 落地模型显式标注的 inferred + 被原文门禁降级的模型猜测（仅当精准语义关联尚未占坑时作为兜底推演）
        const deferredInferred = [];
        for (const [k, inf] of Object.entries(extractedInferred)) {
            const infItem = this.itemsByKey.get(k);
            if (infItem && shouldCheckTextGrounding && isFabricatedFieldRequest(infItem, inf.value, input.text)) {
                continue;
            }
            if (infItem && shouldCheckTextGrounding && this.isShadowedByRequiredSameLabelSibling(infItem)) {
                continue;
            }
            let effectiveInfVal = inf.value;
            let effectiveConfidence = inf.confidence || 'medium';
            if (infItem && shouldCheckTextGrounding) {
                const infSlot = (0, profileVault_1.inferSemanticSlot)(infItem, { policyResolver: this.policyResolver });
                if (infSlot === 'org.name' && typeof effectiveInfVal === 'string') {
                    effectiveInfVal = preserveCorporateLegalSuffix(effectiveInfVal, input.text || '');
                }
                const infValStr = String(effectiveInfVal ?? '').trim();
                if (isMissingBankOutletCue(infItem, input.text || '')) {
                    continue;
                }
                if (this.isDuplicateSubstringOfVerifiedFactMention(infItem, infValStr, input.text || '')) {
                    continue;
                }
                if (isRefusedSovereignSignatureName(infItem, infValStr, input.text || '', this.policyResolver)) {
                    continue;
                }
                if (isOpenOccupationInput(infItem) &&
                    !hasExplicitFieldKvPrefix(infItem, input.text || '') &&
                    isRoleTitleWithoutIndustry(infValStr) &&
                    this.hasMatchedSiblingDutyField(extractedPatch, extractedInferred)) {
                    continue;
                }
                const infRuntime = this.getEffectiveRuntimeField(k);
                const selfNameFactInf = [...this.facts.values()].find((c) => {
                    const it = this.itemsByKey.get(c.key);
                    return Boolean(it && (0, profileVault_1.inferSemanticSlot)(it, { policyResolver: this.policyResolver }) === 'person.name');
                });
                if (isEmergencyContactSelfAppropriated(infItem, infValStr, input.text || '', selfNameFactInf ? String(selfNameFactInf.value ?? '') : undefined, this.policyResolver)) {
                    continue;
                }
                const optionBand = classifyUngroundedOptionDemotion(infItem, input.text || '', this.dictionaryBundle, infRuntime);
                const isStaticOptInf = hasStaticOptionList(infItem, this.dictionaryBundle, infRuntime);
                if (optionBand === 'drop') {
                    if (isStaticOptInf) {
                        const infCoerced = coerceValueForItem(infItem, effectiveInfVal, this.dictionaryBundle, infRuntime);
                        if (!infCoerced.ok ||
                            !evaluateTextGrounding(infItem, infCoerced.value, input.text || '', this.dictionaryBundle, undefined, infRuntime).grounded) {
                            continue;
                        }
                    }
                    else if (!hasLexicalGroundingInText(infValStr, input.text || '') &&
                        !hasSemanticCueForField(infItem, input.text || '')) {
                        continue;
                    }
                }
                else if (optionBand === 'low' && effectiveConfidence === 'high') {
                    effectiveConfidence = 'low';
                }
                else if (optionBand === 'low' && !hasLexicalGroundingInText(infValStr, input.text || '')) {
                    effectiveConfidence = 'low';
                }
            }
            const ok = this.applyDerivationProposal({
                key: k,
                value: effectiveInfVal,
                tier: 'DERIVED_HYPOTHESIS',
                derivationKind: 'semantic_inference',
                sourceEvidenceIds: [ev.evidenceId],
                sourceSummary: '语境推演',
                reason: inf.reason || '根据口述语境推测，请确认',
                confidenceBand: effectiveConfidence,
            }, ev);
            if (!ok && !this.shadowVisibleKeys.has(k)) {
                deferredInferred.push([k, { ...inf, value: effectiveInfVal }]);
            }
        }
        for (const g of demotedModelGuesses) {
            if (!this.facts.has(g.key) && !this.hypotheses.has(g.key)) {
                this.applyDerivationProposal({
                    key: g.key,
                    value: g.value,
                    tier: 'DERIVED_HYPOTHESIS',
                    derivationKind: 'semantic_inference',
                    sourceEvidenceIds: [ev.evidenceId],
                    sourceSummary: '语境推演',
                    reason: g.reason,
                    confidenceBand: g.confidence,
                }, ev);
            }
        }
        await this.refreshShadowVisibility();
        // 同轮影子联动解锁的新条件推演项（如 need_hotel='yes' 解锁 hotel_city 弱建议）立即二次补落，无需多跑一轮 LLM
        for (const [k, inf] of deferredInferred) {
            if (!this.facts.has(k) && !this.conflicts.has(k) && this.shadowVisibleKeys.has(k)) {
                this.applyDerivationProposal({
                    key: k,
                    value: inf.value,
                    tier: 'DERIVED_HYPOTHESIS',
                    derivationKind: 'semantic_inference',
                    sourceEvidenceIds: [ev.evidenceId],
                    sourceSummary: '语境推演',
                    reason: inf.reason || '根据口述语境推测，请确认',
                    confidenceBand: inf.confidence || 'medium',
                }, ev);
            }
        }
        for (const [k, v] of deferred) {
            if (!this.facts.has(k) && !this.conflicts.has(k) && this.shadowVisibleKeys.has(k)) {
                tryApply(k, v, false);
            }
        }
        if (demotedModelGuesses.length > 0 || Object.keys(extractedInferred).length > 0 || deferred.length > 0) {
            await this.runDerivationWave(['deterministic', 'semantic_correlation'], ev, input.text, startRevision);
            await this.refreshShadowVisibility();
        }
        // 3.5) 影子分支二次抽取（Speculative Pass-2）：若 Wave 1 推演点亮了新条件子字段，
        // 跳过已由 Wave 2 实体补全接管（org.address/org.type 且已有 org.name）或原文无年份线索的入职年份，
        // 避免端侧小模型为无新信息的分支额外耗时 5 秒；其余新显露字段照常执行极小切片二次抽取！
        if (!input.patch && input.text && input.text.trim() && this.revision === startRevision) {
            const hasOrgName = [...this.facts.keys(), ...this.hypotheses.keys()].some((k) => {
                const it = this.itemsByKey.get(k);
                return Boolean(it && (0, profileVault_1.inferSemanticSlot)(it, { policyResolver: this.policyResolver }) === 'org.name');
            });
            const hasFourDigitYear = /(?:19|20)\d{2}/.test(input.text);
            const newlyRevealed = [...this.shadowVisibleKeys].filter((k) => {
                if (initialShadowVisible.has(k))
                    return false;
                if (this.facts.has(k) || this.conflicts.has(k) || this.hypotheses.has(k))
                    return false;
                const it = this.itemsByKey.get(k);
                if (!it || this.getEffectivePolicy(it) === 'forbidden')
                    return false;
                const slot = (0, profileVault_1.inferSemanticSlot)(it, { policyResolver: this.policyResolver });
                if (hasOrgName && (slot === 'org.address' || slot === 'org.type'))
                    return false;
                if (slot === 'person.workStartYear' && !hasFourDigitYear)
                    return false;
                return true;
            });
            if (newlyRevealed.length > 0) {
                const revealedSet = new Set(newlyRevealed);
                const specFields2 = this.buildSpeculativeRuntimeFields();
                const fullSlice2 = (0, slicer_1.buildActiveContextSlice)(this.schema, specFields2, {
                    locale: this.locale,
                    dictionaryBundle: this.dictionaryBundle,
                    policyResolver: this.policyResolver,
                    riskResolver: this.riskResolver,
                });
                const narrowSlice = {
                    ...fullSlice2,
                    extractableFields: fullSlice2.extractableFields.filter((f) => revealedSet.has(f.key)),
                    conditionalFields: [],
                    mentionFields: fullSlice2.mentionFields.filter((f) => revealedSet.has(f.key)),
                };
                if (narrowSlice.extractableFields.length > 0 || narrowSlice.mentionFields.length > 0) {
                    try {
                        const res2 = await this.adapter.extract(input.text.trim(), narrowSlice, { locale: this.locale });
                        if (this.revision !== startRevision)
                            return this.computeSurfaceDirective();
                        let pass2Applied = false;
                        for (const [k, v] of Object.entries(res2.patch || {})) {
                            if (!revealedSet.has(k))
                                continue;
                            tryApply(k, v, false);
                            pass2Applied = true;
                        }
                        for (const [k, v] of Object.entries(res2.mentions || {})) {
                            if (!revealedSet.has(k))
                                continue;
                            const mItem = this.itemsByKey.get(k);
                            const normalizedV = mItem && (0, profileVault_1.inferSemanticSlot)(mItem, { policyResolver: this.policyResolver }) === 'emergency.relation'
                                ? normalizeEmergencyRelationMention(String(v ?? ''))
                                : v;
                            tryApply(k, normalizedV, false);
                            pass2Applied = true;
                        }
                        for (const [k, inf] of Object.entries(res2.inferred || {})) {
                            if (!revealedSet.has(k))
                                continue;
                            const infItem = this.itemsByKey.get(k);
                            if (infItem && shouldCheckTextGrounding && isFabricatedFieldRequest(infItem, inf.value, input.text)) {
                                continue;
                            }
                            if (infItem && shouldCheckTextGrounding && this.isShadowedByRequiredSameLabelSibling(infItem)) {
                                continue;
                            }
                            let pass2Val = inf.value;
                            let pass2Confidence = inf.confidence || 'medium';
                            if (infItem && shouldCheckTextGrounding) {
                                const infSlot2 = (0, profileVault_1.inferSemanticSlot)(infItem, { policyResolver: this.policyResolver });
                                if (infSlot2 === 'org.name' && typeof pass2Val === 'string') {
                                    pass2Val = preserveCorporateLegalSuffix(pass2Val, input.text || '');
                                }
                                const pass2ValStr = String(pass2Val ?? '').trim();
                                if (isMissingBankOutletCue(infItem, input.text || '')) {
                                    continue;
                                }
                                if (this.isDuplicateSubstringOfVerifiedFactMention(infItem, pass2ValStr, input.text || '')) {
                                    continue;
                                }
                                if (isRefusedSovereignSignatureName(infItem, pass2ValStr, input.text || '', this.policyResolver)) {
                                    continue;
                                }
                                if (isOpenOccupationInput(infItem) &&
                                    !hasExplicitFieldKvPrefix(infItem, input.text || '') &&
                                    isRoleTitleWithoutIndustry(pass2ValStr) &&
                                    this.hasMatchedSiblingDutyField(res2.patch, res2.inferred)) {
                                    continue;
                                }
                                const infRuntime = this.getEffectiveRuntimeField(k);
                                const optionBand = classifyUngroundedOptionDemotion(infItem, input.text || '', this.dictionaryBundle, infRuntime);
                                const isStaticOpt2 = hasStaticOptionList(infItem, this.dictionaryBundle, infRuntime);
                                if (optionBand === 'drop') {
                                    if (isStaticOpt2) {
                                        const c2 = coerceValueForItem(infItem, pass2Val, this.dictionaryBundle, infRuntime);
                                        if (!c2.ok ||
                                            !evaluateTextGrounding(infItem, c2.value, input.text || '', this.dictionaryBundle, undefined, infRuntime).grounded) {
                                            continue;
                                        }
                                    }
                                    else if (!hasLexicalGroundingInText(pass2ValStr, input.text || '') &&
                                        !hasSemanticCueForField(infItem, input.text || '')) {
                                        continue;
                                    }
                                }
                                else if (optionBand === 'low' && !hasLexicalGroundingInText(pass2ValStr, input.text || '')) {
                                    pass2Confidence = 'low';
                                }
                            }
                            const applied = this.applyDerivationProposal({
                                key: k,
                                value: pass2Val,
                                tier: 'DERIVED_HYPOTHESIS',
                                derivationKind: 'semantic_inference',
                                sourceEvidenceIds: [ev.evidenceId],
                                sourceSummary: '语境推演',
                                reason: inf.reason || '根据口述语境推测，请确认',
                                confidenceBand: pass2Confidence,
                            }, ev);
                            if (applied)
                                pass2Applied = true;
                        }
                        if (pass2Applied) {
                            await this.refreshShadowVisibility();
                            await this.runDerivationWave(['deterministic', 'semantic_correlation'], ev, input.text, startRevision);
                        }
                    }
                    catch {
                        // fail-open
                    }
                }
            }
        }
        // 4) 若调用方要求同波执行实体发散（如同步测试/无 SSE 环境），一并执行 Layer 3 与 EntityResolver SPI；否则由调用方异步触发 runAsyncEnrichment()
        if (input.runEntityEnrichmentInline !== false) {
            await this.resolveMentionEntities(pendingEntityMentions, ev, startRevision);
            await this.runDerivationWave(['entity_enrichment', 'semantic_correlation'], ev, input.text, startRevision);
        }
        this.syncFactsToCoreTwoPass();
        await this.refreshDependentRemoteOptions([...this.facts.keys()]);
        this.captureProfileVault();
        const finalDirective = this.computeSurfaceDirective();
        input.onProgress?.({
            stage: 'wave1',
            directive: finalDirective,
            elapsedMs: Date.now() - tStart,
        });
        return finalDirective;
    }
    /**
     * Wave 2（非阻塞后台发散）：在 Wave 1 渲染完后异步执行外部实体/MCP 补全与 EntityResolver，受 Revision-Ticket 保护。
     */
    async runAsyncEnrichment() {
        const ticketRev = this.revision;
        const latest = this.evidenceList[this.evidenceList.length - 1];
        if (latest && this.entityResolvers.length > 0) {
            const pendingMentions = {};
            for (const [k, h] of this.hypotheses.entries()) {
                if (h.status === 'active' && h.confidenceBand === 'low' && typeof h.value === 'string' && h.value.trim()) {
                    pendingMentions[k] = h.value.trim();
                }
            }
            await this.resolveMentionEntities(pendingMentions, latest, ticketRev);
        }
        await this.runDerivationWave(['entity_enrichment', 'semantic_correlation'], latest, this.lastRawText, ticketRev);
        return this.computeSurfaceDirective();
    }
    /**
     * 本机语义档案一键带入（1ms，自动记录为 profile_vault 证据并执行两趟安全沿用）。
     */
    async applyProfileRecall() {
        if (!this.profileVault)
            return { appliedCount: 0, directive: this.computeSurfaceDirective() };
        const ev = {
            evidenceId: genId('ev'),
            kind: 'profile_vault',
            actorId: 'device_vault',
            createdAt: new Date().toISOString(),
            summary: '本机语义档案',
        };
        const { applied } = this.profileVault.applyRecallToCore(this.schema, this.core, {
            dictionaryBundle: this.dictionaryBundle,
            slotResolvers: this.slotResolvers,
            policyResolver: this.policyResolver,
        });
        if (applied.length > 0) {
            this.evidenceList.push(ev);
            this.revision++;
            for (const a of applied) {
                this.applyVerifiedFact({
                    key: a.key,
                    value: a.value,
                    derivationKind: 'profile_recall',
                    evidence: ev,
                    reason: '沿用本机语义档案',
                    allowOverwriteWithoutConflict: false,
                });
            }
            await this.refreshShadowVisibility();
            await this.runDerivationWave(['deterministic', 'semantic_correlation'], ev, '', this.revision);
        }
        return { appliedCount: applied.length, directive: this.computeSurfaceDirective() };
    }
    /**
     * 人类本人直接手改任意栏位（最高优先级，递增版本号作废过期的异步发散结果）。
     */
    async setManualField(key, value) {
        const item = this.itemsByKey.get(key);
        if (!item)
            return this.computeSurfaceDirective();
        this.revision++;
        const ev = {
            evidenceId: genId('ev'),
            kind: 'manual_edit',
            actorId: 'user',
            createdAt: new Date().toISOString(),
            summary: '本人填写',
        };
        this.evidenceList.push(ev);
        const isClearing = (0, slicer_1.isEmptyFieldValue)(value) || (item.type === 'agreement' && !value);
        this.partialAddressHints.delete(key);
        if (isClearing) {
            this.facts.delete(key);
            this.hypotheses.delete(key);
            this.conflicts.delete(key);
            try {
                this.core.setControlData(key, item.type === 'agreement' ? false : value);
            }
            catch { }
        }
        else {
            this.conflicts.delete(key);
            const applied = this.applyVerifiedFact({
                key,
                value,
                derivationKind: 'direct_input',
                evidence: ev,
                reason: '本人直接确认/填写',
                allowOverwriteWithoutConflict: true,
                allowManualDirectEdit: true,
            });
            if (!applied) {
                this.facts.delete(key);
                try {
                    this.core.setControlData(key, value);
                }
                catch { }
            }
        }
        await this.refreshShadowVisibility();
        if (!isClearing) {
            await this.runDerivationWave(['deterministic'], ev, '', this.revision);
        }
        // 清理因条件分支关闭而不再可见的推演项
        this.pruneHiddenHypotheses();
        this.syncFactsToCoreTwoPass();
        await this.refreshDependentRemoteOptions([key]);
        this.captureProfileVault();
        return this.computeSurfaceDirective();
    }
    /**
     * 批量或单项确认 DERIVED_HYPOTHESIS（默认仅批确认 high/medium 项；low 弱建议必须显式指定 key 才会采用！）。
     * 若被确认的推演或所选候选携带 sideEffects，则原子回写所有非红线附属字段并完整记入 ProvenanceLedger。
     */
    async confirmHypotheses(keys, overrides) {
        const targetKeys = keys && keys.length > 0
            ? keys
            : [...this.hypotheses.values()]
                .filter((h) => h.status === 'active' && h.confidenceBand !== 'low')
                .map((h) => h.key);
        if (targetKeys.length === 0)
            return this.computeSurfaceDirective();
        this.revision++;
        const confirmEv = {
            evidenceId: genId('ev'),
            kind: 'manual_edit',
            actorId: 'user',
            createdAt: new Date().toISOString(),
            summary: '用户确认推演',
        };
        this.evidenceList.push(confirmEv);
        const changedKeys = [];
        for (const k of targetKeys) {
            const h = this.hypotheses.get(k);
            if (!h || h.status !== 'active')
                continue;
            const item = this.itemsByKey.get(k);
            if (!item)
                continue;
            const hasOverride = overrides !== undefined && Object.prototype.hasOwnProperty.call(overrides, k);
            const chosenRawValue = hasOverride ? overrides[k] : h.value;
            const matchedAlt = hasOverride
                ? h.alternatives?.find((a) => JSON.stringify(a.value) === JSON.stringify(chosenRawValue))
                : h.alternatives?.find((a) => JSON.stringify(a.value) === JSON.stringify(h.value));
            const chosenDisplay = matchedAlt?.displayValue || (hasOverride ? undefined : h.displayValue);
            const chosenSideEffects = matchedAlt?.sideEffects ?? (!hasOverride ? h.sideEffects : undefined);
            const confirmed = this.buildFieldClaim({
                item,
                value: chosenRawValue,
                displayValueOverride: chosenDisplay,
                tier: 'VERIFIED_FACT',
                derivationKind: h.derivationKind,
                sourceEvidenceIds: [...h.sourceEvidenceIds, confirmEv.evidenceId],
                sourceSummary: matchedAlt?.sourceHint || h.sourceSummary,
                derivedFromKeys: h.derivedFromKeys,
                reason: `${h.reason}（已确认）`,
                evidenceQuote: h.evidenceQuote,
                confidenceBand: 'high',
            });
            this.facts.set(k, confirmed);
            this.hypotheses.delete(k);
            this.partialAddressHints.delete(k);
            changedKeys.push(k);
            if (chosenSideEffects && typeof chosenSideEffects === 'object') {
                for (const [sideKey, sideVal] of Object.entries(chosenSideEffects)) {
                    if (sideKey === k || (0, slicer_1.isEmptyFieldValue)(sideVal))
                        continue;
                    const sideItem = this.itemsByKey.get(sideKey);
                    if (!sideItem || this.getEffectivePolicy(sideItem) === 'forbidden')
                        continue;
                    const appliedSide = this.applyVerifiedFact({
                        key: sideKey,
                        value: sideVal,
                        derivationKind: 'entity_enrichment',
                        evidence: confirmEv,
                        derivedFromKeys: [k],
                        reason: `由「${item.label || k}」选定候选关联回写`,
                        allowOverwriteWithoutConflict: true,
                        allowStructured: true,
                    });
                    if (appliedSide)
                        changedKeys.push(sideKey);
                }
            }
        }
        this.syncFactsToCoreTwoPass();
        await this.refreshShadowVisibility();
        await this.refreshDependentRemoteOptions(changedKeys);
        this.captureProfileVault();
        return this.computeSurfaceDirective();
    }
    /**
     * 选定某条推演的多候选之一（按索引或目标值匹配）并原子触发 sideEffects 关联回写。
     */
    async confirmHypothesisAlternative(key, choiceIndexOrValue) {
        const h = this.hypotheses.get(key);
        if (!h || h.status !== 'active')
            return this.computeSurfaceDirective();
        let targetValue = choiceIndexOrValue;
        if (typeof choiceIndexOrValue === 'number' &&
            Array.isArray(h.alternatives) &&
            choiceIndexOrValue >= 0 &&
            choiceIndexOrValue < h.alternatives.length) {
            targetValue = h.alternatives[choiceIndexOrValue].value;
        }
        return this.confirmHypotheses([key], { [key]: targetValue });
    }
    /**
     * 外部宿主完成主权动作/外跳任务（如协议勾选、手写签名、活体核身、税务/第三方授权、地图选点）后的标准回执入口：
     * - 记录 sovereign_receipt 证据与可选 receiptId 流水号；
     * - 解除该字段在 sovereignActions 中的阻塞，支持附带 sideEffects 多字段回写，并完整进入 ProvenanceLedger。
     */
    async completeSovereignAction(key, value, options) {
        const item = this.itemsByKey.get(key);
        if (!item)
            return this.computeSurfaceDirective();
        this.revision++;
        const ev = {
            evidenceId: genId('ev'),
            kind: 'sovereign_receipt',
            actorId: options?.actorId || 'user',
            createdAt: new Date().toISOString(),
            summary: options?.sourceSummary || `宿主主权完成（${item.label || item.key}）`,
            ...(options?.receiptId ? { excerpt: `receipt:${options.receiptId}` } : {}),
        };
        this.evidenceList.push(ev);
        this.partialAddressHints.delete(key);
        const changedKeys = [];
        const applied = this.applyVerifiedFact({
            key,
            value,
            displayValueOverride: options?.displayValue,
            derivationKind: 'sovereign_action',
            evidence: ev,
            reason: options?.reason ||
                (options?.receiptId ? `本人已完成外部动作（回执 ${options.receiptId}）` : '本人已完成主权动作'),
            allowOverwriteWithoutConflict: true,
            allowSovereignCompletion: true,
            allowStructured: true,
        });
        if (applied)
            changedKeys.push(key);
        if (options?.sideEffects && typeof options.sideEffects === 'object') {
            for (const [sideKey, sideVal] of Object.entries(options.sideEffects)) {
                if (sideKey === key || (0, slicer_1.isEmptyFieldValue)(sideVal))
                    continue;
                const sideItem = this.itemsByKey.get(sideKey);
                if (!sideItem || this.getEffectivePolicy(sideItem) === 'forbidden')
                    continue;
                const sideClaim = this.applyVerifiedFact({
                    key: sideKey,
                    value: sideVal,
                    derivationKind: 'sovereign_action',
                    evidence: ev,
                    derivedFromKeys: [key],
                    reason: `由「${item.label || key}」主权动作回执写入`,
                    allowOverwriteWithoutConflict: true,
                    allowStructured: true,
                });
                if (sideClaim)
                    changedKeys.push(sideKey);
            }
        }
        this.syncFactsToCoreTwoPass();
        await this.refreshShadowVisibility();
        await this.refreshDependentRemoteOptions(changedKeys);
        this.captureProfileVault();
        return this.computeSurfaceDirective();
    }
    /**
     * 拒绝一条或多条推演：若被拒绝字段是某条件分支上游，其派生的影子子推演也会级联撤销！
     */
    async rejectHypotheses(keys) {
        this.revision++;
        const rejectedSet = new Set(keys);
        for (const k of keys)
            this.hypotheses.delete(k);
        // 级联撤销 derivedFromKeys 包含被拒键的下游推演
        for (const [k, h] of [...this.hypotheses.entries()]) {
            if (h.derivedFromKeys?.some((dk) => rejectedSet.has(dk))) {
                this.hypotheses.delete(k);
            }
        }
        await this.refreshShadowVisibility();
        this.pruneHiddenHypotheses();
        return this.computeSurfaceDirective();
    }
    /**
     * 裁决跨证据冲突（Differential Choice 二选一）。
     */
    async resolveConflict(key, chosenValue) {
        const conflict = this.conflicts.get(key);
        const item = this.itemsByKey.get(key);
        if (!conflict || !item)
            return this.computeSurfaceDirective();
        this.revision++;
        const alt = conflict.alternatives?.find((a) => JSON.stringify(a.value) === JSON.stringify(chosenValue));
        const ev = {
            evidenceId: genId('ev'),
            kind: 'manual_edit',
            actorId: 'user',
            createdAt: new Date().toISOString(),
            summary: alt?.sourceHint ? `${alt.sourceHint}（已选定）` : '本人裁决',
        };
        this.evidenceList.push(ev);
        this.conflicts.delete(key);
        this.applyVerifiedFact({
            key,
            value: chosenValue,
            derivationKind: 'direct_input',
            evidence: ev,
            reason: '经本人裁决确认',
            allowOverwriteWithoutConflict: true,
            allowManualDirectEdit: true,
        });
        this.syncFactsToCoreTwoPass();
        await this.refreshShadowVisibility();
        this.captureProfileVault();
        return this.computeSurfaceDirective();
    }
    /**
     * 为剩余未填项创建最小权限的多人定向协作接棒令牌（ScopedHandoffGrant）：
     * - 严禁委派协议/签名等主权红线字段；
     * - 同事打开协作链接时仅能看到 allowedKeys，对其余所有字段与个人隐私零可见！
     */
    createScopedHandoff(allowedKeys, assigneeHint, options) {
        const cleanKeys = [...new Set(allowedKeys)].filter((k) => {
            const item = this.itemsByKey.get(k);
            return item && this.getEffectivePolicy(item) !== 'forbidden';
        });
        const ttlMs = Math.max(5, options?.ttlMinutes ?? 24 * 60) * 60 * 1000;
        const grant = {
            grantId: genId('hnd'),
            sessionId: options?.sessionId || this.schema.storageKey || 'session',
            allowedKeys: cleanKeys,
            ...(assigneeHint ? { assigneeHint } : {}),
            ...(options?.note ? { note: options.note } : {}),
            createdBy: options?.createdBy || '发起人',
            createdAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + ttlMs).toISOString(),
            status: 'open',
        };
        this.activeHandoffs.push(grant);
        return grant;
    }
    /**
     * 生成协作人专属受限视图（ScopedHandoffView）：物理隔离，仅暴露 allowedKeys 栏位元数据。
     */
    getScopedHandoffView(grantId) {
        const grant = this.activeHandoffs.find((g) => g.grantId === grantId);
        if (!grant)
            return null;
        const fields = [];
        for (const key of grant.allowedKeys) {
            const item = this.itemsByKey.get(key);
            if (!item || this.getEffectivePolicy(item) === 'forbidden')
                continue;
            const fact = this.facts.get(key);
            fields.push({
                key: item.key,
                label: item.label || item.key,
                type: item.type,
                required: Boolean(item.required),
                placeholder: item.placeholder || '',
                options: this.getEffectiveOptions(item) || null,
                props: item.props || {},
                ...(fact ? { currentValue: fact.value } : {}),
            });
        }
        return {
            grant: { ...grant },
            formTitle: this.schema.title || '协作补填',
            fields,
        };
    }
    /**
     * 协作人提交定向补填结果：
     * - 越权栏位（不在 grant.allowedKeys 中或属于主权红线）一律物理拒绝并记录在 rejectedKeys；
     * - 合法栏位自动记为 handoff 证据（标注协作人角色）写入主会话，若有跨来源不一致照常触发 CONFLICT 裁决！
     */
    async submitScopedHandoff(grantId, input) {
        const idx = this.activeHandoffs.findIndex((g) => g.grantId === grantId);
        if (idx < 0) {
            return { ok: false, reason: '协作链接无效或已过期', appliedKeys: [], rejectedKeys: [], directive: this.computeSurfaceDirective() };
        }
        const grant = this.activeHandoffs[idx];
        if (grant.status !== 'open') {
            return {
                ok: false,
                reason: grant.status === 'completed' ? '该协作任务已完成，无需重复提交' : '该协作链接已撤销',
                appliedKeys: [],
                rejectedKeys: [],
                directive: this.computeSurfaceDirective(),
            };
        }
        if (Date.now() > Date.parse(grant.expiresAt)) {
            return { ok: false, reason: '该协作链接已过期', appliedKeys: [], rejectedKeys: [], directive: this.computeSurfaceDirective() };
        }
        const allowedSet = new Set(grant.allowedKeys);
        const actor = String(input.actorLabel || grant.assigneeHint || '协作同事').trim() || '协作同事';
        const ev = {
            evidenceId: genId('ev'),
            kind: 'handoff',
            actorId: actor,
            createdAt: new Date().toISOString(),
            summary: input.summary || `协作补填（${actor}）`,
        };
        const appliedKeys = [];
        const rejectedKeys = [];
        this.revision++;
        for (const [k, v] of Object.entries(input.values || {})) {
            const item = this.itemsByKey.get(k);
            if (!allowedSet.has(k) || !item || this.getEffectivePolicy(item) === 'forbidden') {
                rejectedKeys.push(k);
                continue;
            }
            if ((0, slicer_1.isEmptyFieldValue)(v))
                continue;
            const claim = this.applyVerifiedFact({
                key: k,
                value: v,
                derivationKind: 'delegated_handoff',
                evidence: ev,
                reason: `由协作人「${actor}」定向补填`,
            });
            if (claim)
                appliedKeys.push(k);
            else
                rejectedKeys.push(k);
        }
        if (appliedKeys.length === 0) {
            return {
                ok: false,
                reason: '请至少有效填写 1 项受邀栏位后再提交',
                appliedKeys,
                rejectedKeys,
                directive: this.computeSurfaceDirective(),
            };
        }
        this.evidenceList.push(ev);
        await this.refreshShadowVisibility();
        await this.runDerivationWave(['deterministic', 'semantic_correlation'], ev, '', this.revision);
        this.syncFactsToCoreTwoPass();
        this.captureProfileVault();
        this.activeHandoffs[idx] = {
            ...grant,
            status: 'completed',
            completedBy: actor,
            completedAt: new Date().toISOString(),
            submittedKeys: appliedKeys,
        };
        return {
            ok: true,
            appliedKeys,
            rejectedKeys,
            directive: this.computeSurfaceDirective(),
        };
    }
    revokeScopedHandoff(grantId) {
        const idx = this.activeHandoffs.findIndex((g) => g.grantId === grantId);
        if (idx < 0 || this.activeHandoffs[idx].status !== 'open')
            return false;
        this.activeHandoffs[idx] = { ...this.activeHandoffs[idx], status: 'revoked' };
        return true;
    }
    pruneHiddenHypotheses() {
        for (const k of [...this.hypotheses.keys()]) {
            if (!this.shadowVisibleKeys.has(k))
                this.hypotheses.delete(k);
        }
    }
    /**
     * 终局确定性门禁（Fail-Closed）：
     * 只要存在任何未确认的 high/medium 推演、冲突、必填缺口或未完成主权项，严格拒绝封箱。
     */
    finalize() {
        const directive = this.computeSurfaceDirective();
        if (directive.conflicts.length > 0) {
            return { ok: false, status: 'blocked', reason: `请先裁决 ${directive.conflicts.length} 处材料不一致项`, directive };
        }
        if (directive.pendingHypotheses.length > 0) {
            return {
                ok: false,
                status: 'blocked',
                reason: `请先确认 ${directive.pendingHypotheses.length} 项智能推演结果`,
                directive,
            };
        }
        this.syncFactsToCoreTwoPass();
        const coreValid = this.core.validateAll();
        if (!coreValid || directive.missingExceptions.length > 0 || directive.sovereignActions.length > 0) {
            return {
                ok: false,
                status: 'blocked',
                reason: directive.missingExceptions.length > 0
                    ? `还差 ${directive.missingExceptions.length} 项必填信息待补充`
                    : directive.sovereignActions.length > 0
                        ? `请本人完成：${directive.sovereignActions.map((s) => s.label).join('、')}`
                        : '请核对格式错误的栏位',
                directive: this.computeSurfaceDirective(),
            };
        }
        const data = this.core.collectFormData({ skipVerify: true });
        const now = new Date().toISOString();
        const provenanceLedger = [...this.facts.values()].map((c) => ({
            key: c.key,
            label: c.label,
            tier: c.tier,
            derivationKind: c.derivationKind,
            sourceEvidenceIds: c.sourceEvidenceIds,
            sourceSummary: c.sourceSummary,
            ...(c.derivedFromKeys ? { derivedFromKeys: c.derivedFromKeys } : {}),
            reason: c.reason,
            confirmedAt: now,
        }));
        this.captureProfileVault();
        return {
            ok: true,
            status: 'finalized',
            data,
            provenanceLedger,
            directive,
        };
    }
    /**
     * 异步终局确定性门禁（支持 FormCore.collectFormDataAsync 执行 serverValidate 远程校验）：
     * 先通过全部同步门禁；若 FormCore 具备 collectFormDataAsync 且 Schema 含 serverValidate，则执行服务端异步校验（fail-closed）。
     */
    async finalizeAsync() {
        // 清理上一轮 serverValidate 残留的异步错误，防止服务端恢复通过后重试永久死锁；
        // 随后的 this.finalize() 会重新执行完整前端同步校验，绝不放过本地格式错误。
        for (const k of this.serverValidateFailedKeys) {
            if (this.core.fields[k]) {
                this.core.fields[k].errMsg = '';
            }
        }
        this.serverValidateFailedKeys.clear();
        const syncResult = this.finalize();
        if (!syncResult.ok)
            return syncResult;
        const serverValidateKeys = [...this.itemsByKey.values()]
            .filter((it) => Boolean(it.serverValidate) && this.shadowVisibleKeys.has(it.key))
            .map((it) => it.key);
        if (!this.runServerValidate || serverValidateKeys.length === 0 || typeof this.core.collectFormDataAsync !== 'function') {
            return syncResult;
        }
        const recordServerValidateErrors = () => {
            for (const k of serverValidateKeys) {
                if (this.core.fields[k]?.errMsg) {
                    this.serverValidateFailedKeys.add(k);
                }
            }
        };
        try {
            const asyncData = await this.core.collectFormDataAsync();
            // 检查 FormCore 是否在异步校验中标记了字段错误
            const postDirective = this.computeSurfaceDirective();
            if (postDirective.validationErrors.length > 0) {
                recordServerValidateErrors();
                return {
                    ok: false,
                    status: 'blocked',
                    reason: postDirective.validationErrors[0]?.message || '服务端校验未通过',
                    directive: postDirective,
                };
            }
            return {
                ...syncResult,
                data: asyncData ?? syncResult.data,
                directive: postDirective,
            };
        }
        catch (err) {
            recordServerValidateErrors();
            const postDirective = this.computeSurfaceDirective();
            const msg = err?.message ? String(err.message) : '服务端校验失败';
            return {
                ok: false,
                status: 'blocked',
                reason: postDirective.validationErrors[0]?.message || msg,
                directive: postDirective,
            };
        }
    }
    /**
     * 确定性计算当前最优 SurfaceDirective（供 2.0 界面或 A2UI/MCP Elicitation 渲染消费）。
     */
    computeSurfaceDirective() {
        const allItems = (0, slicer_1.collectSchemaItems)(this.schema);
        const verifiedClaims = [...this.facts.values()].filter((c) => !this.conflicts.has(c.key) && (this.shadowVisibleKeys.has(c.key) || c.derivationKind === 'deterministic_rule'));
        const pendingHypotheses = [...this.hypotheses.values()].filter((h) => h.status === 'active' && h.confidenceBand !== 'low' && this.shadowVisibleKeys.has(h.key));
        const weakSuggestions = [...this.hypotheses.values()].filter((h) => h.status === 'active' && h.confidenceBand === 'low' && this.shadowVisibleKeys.has(h.key));
        const conflicts = [...this.conflicts.values()];
        const missingExceptions = [];
        const validationErrors = [];
        const sovereignActions = [];
        let totalRequired = 0;
        let filledRequired = 0;
        for (const item of allItems) {
            if (!this.shadowVisibleKeys.has(item.key))
                continue;
            const f = this.core.fields[item.key] || {};
            const required = Boolean(f.required ?? item.required);
            const policy = this.getEffectivePolicy(item);
            const itemOptions = this.getEffectiveOptions(item) || null;
            const fact = this.facts.get(item.key);
            const hypo = pendingHypotheses.find((h) => h.key === item.key);
            const currentVal = fact ? fact.value : f.value;
            const hasSatisfied = Boolean(fact) || isFilledForItem(item, currentVal);
            let itemRuleErr = '';
            if (!(0, slicer_1.isEmptyFieldValue)(currentVal) && typeof currentVal !== 'object' && Array.isArray(item.rules)) {
                for (const r of item.rules) {
                    if (r && r.type === 'regex' && r.regex) {
                        try {
                            if (!new RegExp(r.regex).test(String(currentVal).trim())) {
                                itemRuleErr = String(r.message || `${item.label || item.key}格式不正确`);
                                break;
                            }
                        }
                        catch { }
                    }
                }
            }
            const effectiveErr = String(f.errMsg || itemRuleErr || '');
            if (required) {
                totalRequired++;
                if (hasSatisfied && !effectiveErr && !this.conflicts.has(item.key))
                    filledRequired++;
            }
            if (effectiveErr) {
                validationErrors.push({
                    kind: 'VALIDATION_ERROR',
                    key: item.key,
                    label: item.label || item.key,
                    type: item.type,
                    required,
                    blocking: true,
                    message: effectiveErr,
                    placeholder: item.placeholder || '',
                    options: itemOptions,
                    currentValue: currentVal,
                });
            }
            if (policy === 'forbidden') {
                if (required && !hasSatisfied) {
                    sovereignActions.push({
                        kind: 'SOVEREIGN_ACTION',
                        key: item.key,
                        label: item.label || item.key,
                        type: item.type,
                        required: true,
                        blocking: true,
                        message: `需本人完成「${item.label || item.key}」`,
                        currentValue: currentVal,
                    });
                }
                continue;
            }
            if (required && !hasSatisfied && !hypo && !this.conflicts.has(item.key)) {
                const partialAddr = this.partialAddressHints.get(item.key);
                missingExceptions.push({
                    kind: 'MISSING_DECISION',
                    key: item.key,
                    label: item.label || item.key,
                    type: item.type,
                    required: true,
                    blocking: true,
                    message: partialAddr
                        ? `已按「${partialAddr.raw}」反解析为「${partialAddr.prefix}」，请继续补充区县与街道门牌`
                        : `请补充「${item.label || item.key}」`,
                    placeholder: item.placeholder || '',
                    options: itemOptions,
                    min: typeof item.props?.min === 'number' ? item.props.min : undefined,
                    max: typeof item.props?.max === 'number' ? item.props.max : undefined,
                    suffix: item.props?.suffix || '',
                    currentValue: partialAddr ? partialAddr.prefix : currentVal,
                });
            }
        }
        // 计算主题概览标签（消除白纸焦虑！）
        const topicHints = (this.schema.groups || [])
            .filter((g) => Boolean(g.title) && (g.items || []).some((i) => this.getEffectivePolicy(i) !== 'forbidden'))
            .map((g) => String(g.title));
        if (topicHints.length === 0) {
            const topLabels = allItems
                .filter((i) => this.shadowVisibleKeys.has(i.key) && this.getEffectivePolicy(i) !== 'forbidden')
                .slice(0, 4)
                .map((i) => i.label || i.key);
            topicHints.push(...topLabels);
        }
        const hasEvidenceDocUpload = allItems.some((i) => i.type === 'fileUpload' ||
            (i.type === 'imageUpload' &&
                (i.required === true ||
                    /(license|营业执照|resume|简历|cert|证件|id_?card|invoice|发票|contract|合同|card|名片)/i.test(`${i.key} ${i.label || ''}`))));
        const suggestedArtifacts = [];
        if (allItems.some((i) => /license|营业执照/i.test(`${i.key} ${i.label || ''}`)))
            suggestedArtifacts.push('营业执照照片');
        if (allItems.some((i) => /resume|简历/i.test(`${i.key} ${i.label || ''}`)))
            suggestedArtifacts.push('简历文件或截图');
        if (allItems.some((i) => /company|单位|企业/i.test(`${i.key} ${i.label || ''}`)))
            suggestedArtifacts.push('名片或一段工作简介');
        if (suggestedArtifacts.length === 0)
            suggestedArtifacts.push('一段口述、微信文字或相关截图');
        // 修订后的精准首屏形态判定（短表永不被投递台挡路！仅中长表 >= 9 项或含强证据材料上传才进入 evidence_canvas）
        const nonSovereignVisibleCount = allItems.filter((i) => this.shadowVisibleKeys.has(i.key) && this.getEffectivePolicy(i) !== 'forbidden').length;
        const isLightDirectSchema = nonSovereignVisibleCount <= 8 && !hasEvidenceDocUpload;
        const hasAnyProgress = verifiedClaims.length > 0 ||
            pendingHypotheses.length > 0 ||
            weakSuggestions.length > 0 ||
            conflicts.length > 0 ||
            this.partialAddressHints.size > 0;
        let mode;
        if (this.forceAllFieldsView || isLightDirectSchema) {
            // 轻短表（或用户主动打开“完整明细”）始终保持直达态，绝不因打字中途跳屏打断；若触发推演/冲突，原地轻展示！
            mode = 'micro_direct';
        }
        else if (!hasAnyProgress) {
            mode = 'evidence_canvas';
        }
        else if (pendingHypotheses.length === 0 &&
            conflicts.length === 0 &&
            missingExceptions.length === 0 &&
            validationErrors.length === 0) {
            mode = 'sovereign_signoff';
        }
        else {
            mode = 'review_and_exceptions';
        }
        const specFields = this.buildSpeculativeRuntimeFields();
        const recallPreview = this.profileVault
            ? this.profileVault.previewRecall(this.schema, specFields, {
                dictionaryBundle: this.dictionaryBundle,
                slotResolvers: this.slotResolvers,
                policyResolver: this.policyResolver,
            })
            : [];
        const enrCtx = {
            schema: this.schema,
            activeSlice: (0, slicer_1.buildActiveContextSlice)(this.schema, specFields, {
                locale: this.locale,
                dictionaryBundle: this.dictionaryBundle,
                policyResolver: this.policyResolver,
                riskResolver: this.riskResolver,
            }),
            facts: this.facts,
            activeHypotheses: this.hypotheses,
            evidenceList: this.evidenceList,
            depth: 0,
            locale: this.locale,
            profileVault: this.profileVault,
            dictionaryBundle: this.dictionaryBundle,
            runtimeFields: specFields,
            policyResolver: this.policyResolver,
        };
        const enrichmentRequests = [
            ...(0, derivations_1.buildEnrichmentRequests)(enrCtx),
            ...(0, derivations_1.buildLandmarkAddressEnrichmentRequests)(enrCtx),
        ];
        const canFinalize = pendingHypotheses.length === 0 &&
            conflicts.length === 0 &&
            missingExceptions.length === 0 &&
            validationErrors.length === 0 &&
            sovereignActions.length === 0;
        return {
            mode,
            topicHints,
            suggestedArtifacts,
            verifiedClaims,
            pendingHypotheses,
            weakSuggestions,
            conflicts,
            missingExceptions,
            validationErrors,
            sovereignActions,
            enrichmentRequests,
            activeHandoffs: [...this.activeHandoffs],
            evidenceList: [...this.evidenceList],
            recallCount: recallPreview.length,
            recallLabels: recallPreview.map((r) => r.label),
            progress: {
                filledRequired,
                totalRequired,
                remainingExceptions: missingExceptions.length,
                pendingHypothesesCount: pendingHypotheses.length,
                conflictsCount: conflicts.length,
                percent: totalRequired === 0 ? 100 : Math.round((filledRequired / totalRequired) * 100),
            },
            canFinalize,
        };
    }
}
exports.CognitiveIntakeSession = CognitiveIntakeSession;
