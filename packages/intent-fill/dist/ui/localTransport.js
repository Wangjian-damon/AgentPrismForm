"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerDefaultFormCoreFactory = registerDefaultFormCoreFactory;
exports.createLocalCognitiveTransport = createLocalCognitiveTransport;
const jsonSchemaAdapter_1 = require("../jsonSchemaAdapter");
const cognitive_1 = require("../cognitive");
const providers_1 = require("../providers");
const profileVault_1 = require("../profileVault");
const stateProjection_1 = require("./stateProjection");
let registeredFormCoreFactory = null;
/** 允许浏览器打包入口、小程序或自定义宿主注册默认 FormCore 构造器，彻底避免硬编码模块路径 */
function registerDefaultFormCoreFactory(factory) {
    registeredFormCoreFactory = factory;
}
function createDefaultFormCore(schema) {
    if (registeredFormCoreFactory)
        return registeredFormCoreFactory(schema);
    // 动态尝试加载已安装或工作区内的 FormCore（零顶层静态 require，兼容 Node / Jest / 小程序）
    if (typeof require === 'function') {
        const candidates = ['@agentprismform/core', '../../../../dist/FormCore.js', '../../../../src/FormCore', '../../FormCore.js'];
        for (const id of candidates) {
            try {
                const mod = require(id);
                const Ctor = mod?.FormCore || mod?.default?.FormCore || mod?.default;
                if (typeof Ctor === 'function')
                    return new Ctor(schema);
            }
            catch {
                // 尝试下一候选路径
            }
        }
    }
    throw new Error('Unable to instantiate FormCore: pass `createCore` option or call `registerDefaultFormCoreFactory()`.');
}
function randomId(prefix) {
    const rand = Math.random().toString(36).slice(2, 10);
    return `${prefix}_${Date.now().toString(36)}_${rand}`;
}
function resolveRelativeDateIso(raw) {
    const now = new Date();
    const addDays = (delta) => {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + delta);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    };
    const zhNextWeek = raw.match(/下周([一二三四五六日天])/);
    if (zhNextWeek) {
        const map = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 7, 天: 7 };
        const targetDow = map[zhNextWeek[1]] || 1;
        const curDow = now.getDay() === 0 ? 7 : now.getDay();
        const delta = 7 - curDow + targetDow;
        return { iso: addDays(delta), cue: zhNextWeek[0] };
    }
    const enNextWeek = raw.match(/\bnext\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i);
    if (enNextWeek) {
        const map = {
            monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6, sunday: 7,
        };
        const targetDow = map[enNextWeek[1].toLowerCase()] || 1;
        const curDow = now.getDay() === 0 ? 7 : now.getDay();
        const delta = 7 - curDow + targetDow;
        return { iso: addDays(delta), cue: enNextWeek[0] };
    }
    if (/后天/.test(raw))
        return { iso: addDays(2), cue: '后天' };
    if (/明天/.test(raw))
        return { iso: addDays(1), cue: '明天' };
    if (/\btomorrow\b/i.test(raw))
        return { iso: addDays(1), cue: 'tomorrow' };
    return null;
}
function parseZhSmallInt(tok) {
    if (/^\d+$/.test(tok))
        return Number(tok);
    const map = { 一: 1, 二: 2, 两: 2, 俩: 2, 三: 3, 仨: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
    return map[tok] ?? null;
}
const FREE_EMAIL_DOMAINS = new Set([
    'gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com', 'icloud.com',
    'yahoo.com', 'qq.com', '163.com', '126.com', 'sina.com', 'foxmail.com', 'proton.me', 'protonmail.com',
]);
/** 零模型默认双语确定性提取器：支持高置信原话直抽（patch -> verified）、口语隐含推演（inferred medium）与弱关联建议（inferred low） */
function createDeterministicLocalAdapter() {
    const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
    const URL_RE = /https?:\/\/[^\s,，。；;)]+/i;
    const ISO_DATE_RE = /\b(20\d{2}-\d{2}-\d{2})\b/;
    const PHONE_RE = /(?:\+\d{1,3}[\s-]?\d{2,4}[\s-]?\d{3,4}[\s-]?\d{3,4}|\b1[3-9]\d{9}\b)/;
    const EN_NAME_RE = /\b(?:i['’]?m|i am|my name is|name is)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})/i;
    const ZH_NAME_RE = /(?:我叫|我是|姓名是?)([\u4e00-\u9fa5]{2,4})/;
    const EN_COMPANY_RE = /\b(?:from|at|company|org(?:anization)?|entity)\s+([A-Z][A-Za-z0-9&.\-]*(?:\s+[A-Z][A-Za-z0-9&.\-]*){0,3})/;
    const ZH_COMPANY_RE = /(?:公司(?:是|叫|为|抬头)?|抬头(?:是|为)?|来自)([\u4e00-\u9fa5A-Za-z0-9（）()]{2,20})/;
    return {
        name: 'local-deterministic',
        async extract(text, slice) {
            const t0 = Date.now();
            const patch = {};
            const inferred = {};
            const raw = String(text || '').trim();
            if (!raw)
                return { patch, mentions: {}, elapsedMs: 0 };
            const lowerRaw = raw.toLowerCase();
            const isEn = slice.locale === 'en-US';
            const candidates = [
                ...(slice.extractableFields || []),
                ...(slice.conditionalFields || []),
                ...(slice.mentionFields || []),
            ];
            for (const f of candidates) {
                if (f.type === 'agreement' || f.type === 'signature')
                    continue;
                const labelStr = String(f.label || f.key);
                const escapedLabel = labelStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const escapedKey = String(f.key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                // 1) 显式键值对：支持中英文逗号/分号/换行分隔
                const kvRe = new RegExp(`(?:${escapedLabel}|${escapedKey})\\s*[:：=是为]\\s*([^,，。；;\\n]+)`, 'i');
                const m = raw.match(kvRe);
                if (m && m[1]) {
                    const val = m[1].trim();
                    if (f.options && f.options.length > 0) {
                        const valLow = val.toLowerCase();
                        if (f.type === 'checkboxGroup') {
                            const hits = f.options
                                .filter((o) => {
                                const n = o.name.toLowerCase();
                                const c = o.code.toLowerCase();
                                return valLow.includes(n) || valLow.includes(c);
                            })
                                .map((o) => o.code);
                            if (hits.length > 0)
                                patch[f.key] = hits;
                        }
                        else {
                            const hit = f.options.find((o) => {
                                const n = o.name.toLowerCase();
                                const c = o.code.toLowerCase();
                                return n === valLow || c === valLow || valLow.includes(n) || n.includes(valLow);
                            });
                            if (hit)
                                patch[f.key] = hit.code;
                        }
                    }
                    else if (f.type === 'switch') {
                        if (/^(true|yes|y|1|是|需要|要|开)$/i.test(val))
                            patch[f.key] = true;
                        else if (/^(false|no|n|0|否|不需要|不要|关)$/i.test(val))
                            patch[f.key] = false;
                    }
                    else if (f.type === 'number' || f.type === 'stepper' || f.type === 'slider' || f.type === 'rate') {
                        const num = Number(val.replace(/[^\d.-]/g, ''));
                        if (Number.isFinite(num))
                            patch[f.key] = num;
                    }
                    else {
                        patch[f.key] = val;
                    }
                    continue;
                }
                // 2) 枚举选项自然句命中（支持中英文不区分大小写 & checkboxGroup 多选）
                if (f.options && f.options.length > 0) {
                    if (f.type === 'checkboxGroup') {
                        const hits = f.options
                            .filter((o) => {
                            const n = o.name.toLowerCase();
                            const c = o.code.toLowerCase();
                            return (n.length >= 2 && lowerRaw.includes(n)) || (c.length >= 3 && lowerRaw.includes(c));
                        })
                            .map((o) => o.code);
                        if (hits.length > 0)
                            patch[f.key] = hits;
                        continue;
                    }
                    const hit = f.options.find((o) => {
                        const n = o.name.toLowerCase();
                        const c = o.code.toLowerCase();
                        if (n.length >= 2 && lowerRaw.includes(n))
                            return true;
                        if (c.length >= 2 && new RegExp(`\\b${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(raw)) {
                            return true;
                        }
                        return false;
                    });
                    if (hit) {
                        patch[f.key] = hit.code;
                        continue;
                    }
                    // 2b) 口语隐含语义推演（medium confidence，需用户核对）
                    if (/transport|交通/i.test(`${f.key} ${labelStr}`)) {
                        const flyCue = raw.match(/(?:飞去|飞往|飞[\u4e00-\u9fa5]{2}|坐航班|搭航班|\bfly(?:ing)?\s+to\b)/i);
                        const driveCue = raw.match(/(?:开车去|自己开车|\bdriv(?:e|ing)\b)/i);
                        if (flyCue) {
                            const opt = f.options.find((o) => /飞机|flight|air|plane/i.test(`${o.name} ${o.code}`));
                            if (opt) {
                                inferred[f.key] = {
                                    value: opt.code,
                                    confidence: 'medium',
                                    reason: isEn ? `Inferred from "${flyCue[0]}"` : `由口语“${flyCue[0]}”推测为${opt.name}`,
                                };
                                continue;
                            }
                        }
                        if (driveCue) {
                            const opt = f.options.find((o) => /自驾|car|drive/i.test(`${o.name} ${o.code}`));
                            if (opt) {
                                inferred[f.key] = {
                                    value: opt.code,
                                    confidence: 'medium',
                                    reason: isEn ? `Inferred from "${driveCue[0]}"` : `由口语“${driveCue[0]}”推测为${opt.name}`,
                                };
                                continue;
                            }
                        }
                    }
                    if (/hotel|酒店|住宿/i.test(`${f.key} ${labelStr}`)) {
                        const hotelCue = raw.match(/(?:帮订个?酒店|订个?酒店|代订酒店|住[\u4e00-\u9fa5]{2,4}边?|\bbook\s+(?:a\s+)?hotel\b|\bneed\s+(?:a\s+)?hotel\b)/i);
                        if (hotelCue) {
                            const yesOpt = f.options.find((o) => /yes|需要|代订|true/i.test(`${o.code} ${o.name}`));
                            if (yesOpt) {
                                inferred[f.key] = {
                                    value: yesOpt.code,
                                    confidence: 'medium',
                                    reason: isEn ? `Inferred from "${hotelCue[0]}"` : `由“${hotelCue[0]}”推测需要酒店代订`,
                                };
                                continue;
                            }
                        }
                    }
                }
                // 3) 高信噪比模式匹配（邮箱 / 网址 / 日期 / 手机号 / 开关 / 人数 / 姓名 / 公司 / 目的地）
                if (/email|mail/i.test(f.key) || /邮箱|email/i.test(labelStr)) {
                    const em = raw.match(EMAIL_RE);
                    if (em) {
                        patch[f.key] = em[0];
                        continue;
                    }
                }
                if (/url|website|site|link/i.test(f.key) || /网址|网站|官网|website/i.test(labelStr)) {
                    const um = raw.match(URL_RE);
                    if (um) {
                        patch[f.key] = um[0];
                        continue;
                    }
                }
                if (f.type === 'date') {
                    const dm = raw.match(ISO_DATE_RE);
                    if (dm) {
                        patch[f.key] = dm[1];
                        continue;
                    }
                    const rel = resolveRelativeDateIso(raw);
                    if (rel) {
                        inferred[f.key] = {
                            value: rel.iso,
                            confidence: 'medium',
                            reason: isEn ? `Calculated from "${rel.cue}"` : `由相对时间“${rel.cue}”换算为 ${rel.iso}`,
                        };
                        continue;
                    }
                }
                if (f.type === 'phone' || (/(?:^|_)(?:mobile|phone|tel)(?:_|$)|(?:mobile|phone)/i.test(f.key) && !/hotel/i.test(f.key))) {
                    const pm = raw.match(PHONE_RE);
                    if (pm) {
                        patch[f.key] = pm[0].replace(/[\s-]/g, '');
                        continue;
                    }
                }
                if (f.type === 'switch') {
                    if (/invoice|发票|开票/i.test(`${f.key} ${labelStr}`)) {
                        if (/(?:no|don'?t need|without)\s+invoice|不需要(?:电子)?发票|不开票|暂不需要/i.test(raw)) {
                            patch[f.key] = false;
                            continue;
                        }
                        if (/(?:need|want|with|require)s?\s+(?:an?\s+)?(?:company\s+)?invoice|需要(?:电子)?发票|要开票|开发票/i.test(raw)) {
                            patch[f.key] = true;
                            continue;
                        }
                        const receiptCue = raw.match(/(?:要报销|公司报销|需要报销|\bfor\s+reimbursement\b|\bexpens(?:e|ing)\s+it\b|\bneed\s+(?:a\s+)?receipt\b)/i);
                        if (receiptCue) {
                            inferred[f.key] = {
                                value: true,
                                confidence: 'medium',
                                reason: isEn ? `Inferred from "${receiptCue[0]}"` : `由“${receiptCue[0]}”推测需要开票`,
                            };
                            continue;
                        }
                    }
                }
                if (f.type === 'stepper' || f.type === 'number') {
                    if (/(count|size|guest|attendee|team|num|人数|规模|数量)/i.test(`${f.key} ${labelStr}`)) {
                        const companionZh = raw.match(/(?:带|和|跟)([一二两俩三仨四五六七八九十\d]+)[个位名]?(?:同事|研发|朋友|伙伴)/);
                        const companionEn = raw.match(/\b(?:me\s+and|with)\s+(\d{1,2})\s+(?:colleagues?|teammates?|engineers?|devs?|coworkers?)\b/i);
                        if (companionZh && companionZh[1]) {
                            const extra = parseZhSmallInt(companionZh[1]);
                            if (extra && extra > 0) {
                                inferred[f.key] = {
                                    value: extra + 1,
                                    confidence: 'medium',
                                    reason: `由“${companionZh[0]}”（含本人）推算共 ${extra + 1} 人`,
                                };
                                continue;
                            }
                        }
                        if (companionEn && companionEn[1]) {
                            const extra = Number(companionEn[1]);
                            if (Number.isFinite(extra) && extra > 0) {
                                inferred[f.key] = {
                                    value: extra + 1,
                                    confidence: 'medium',
                                    reason: `Inferred ${extra + 1} total (including yourself) from "${companionEn[0]}"`,
                                };
                                continue;
                            }
                        }
                        const numCue = raw.match(/\b(\d{1,4})\s*(?:guests?|attendees?|people|seats?|members?|tickets?|users?)\b/i)
                            || raw.match(/(?:team\s+(?:of|size)\s*|同行|共|人数)(\d{1,4})\s*[人位名]?/i)
                            || raw.match(/(\d{1,3})\s*[人位名]/);
                        if (numCue && numCue[1]) {
                            patch[f.key] = Number(numCue[1]);
                            continue;
                        }
                    }
                }
                if (/(dest_?city|destination)/i.test(f.key) || /目的地/i.test(labelStr)) {
                    const cityCue = raw.match(/(?:飞往?|去|到)([\u4e00-\u9fa5]{2,4}?)(?:市)?(?:出差|开会|见客户|考察|旅游|拜访|办事|[，,。；;\s]|$)/);
                    if (cityCue && cityCue[1] && !/酒店|公司|机场/.test(cityCue[1])) {
                        const cityName = cityCue[1].endsWith('市') ? cityCue[1] : `${cityCue[1]}市`;
                        inferred[f.key] = {
                            value: cityName,
                            confidence: 'medium',
                            reason: `由口语“${cityCue[0].trim()}”提取目的地`,
                        };
                        continue;
                    }
                }
                if (/(full_?name|applicant_?name|name)$/i.test(f.key) && !/(company|invoice|org)/i.test(f.key)) {
                    const nm = raw.match(EN_NAME_RE) || raw.match(ZH_NAME_RE);
                    if (nm && nm[1]) {
                        patch[f.key] = nm[1].trim();
                        continue;
                    }
                }
                if (/(company|invoice_?title|organization|org_?name|entity)/i.test(f.key)) {
                    const cm = raw.match(EN_COMPANY_RE) || raw.match(ZH_COMPANY_RE);
                    if (cm && cm[1]) {
                        patch[f.key] = cm[1].trim();
                        continue;
                    }
                }
            }
            // 4) 通用低置信弱建议（confidence: 'low' — 仅作虚线可选胶囊，不预选、不阻塞提交）
            const emailMatch = raw.match(EMAIL_RE);
            if (emailMatch) {
                const domain = emailMatch[0].split('@')[1]?.toLowerCase() || '';
                if (domain && !FREE_EMAIL_DOMAINS.has(domain)) {
                    for (const f of candidates) {
                        if (patch[f.key] !== undefined || inferred[f.key] !== undefined)
                            continue;
                        if (/url|website|site|link/i.test(f.key) || /网址|网站|官网|website/i.test(String(f.label || ''))) {
                            inferred[f.key] = {
                                value: `https://${domain}`,
                                confidence: 'low',
                                reason: isEn
                                    ? `Optional suggestion from work email @${domain}`
                                    : `根据工作邮箱域名 @${domain} 弱推荐，可点一下采纳`,
                            };
                        }
                    }
                }
            }
            const spokenDestMatch = raw.match(/(?:飞往?|去|到)([\u4e00-\u9fa5]{2,4}?)(?:市)?(?:出差|开会|见客户|考察|旅游|拜访|办事|[，,。；;\s]|$)/);
            const spokenDestCity = spokenDestMatch && spokenDestMatch[1] && !/酒店|公司|机场/.test(spokenDestMatch[1])
                ? spokenDestMatch[1].endsWith('市')
                    ? spokenDestMatch[1]
                    : `${spokenDestMatch[1]}市`
                : '';
            const destVal = String(patch.dest_city || inferred.dest_city?.value || spokenDestCity).trim();
            if (destVal) {
                for (const f of candidates) {
                    if (patch[f.key] !== undefined || inferred[f.key] !== undefined)
                        continue;
                    if (/hotel_?city/i.test(f.key) || /入住城市/i.test(String(f.label || ''))) {
                        inferred[f.key] = {
                            value: destVal,
                            confidence: 'low',
                            reason: isEn
                                ? `Optional suggestion matching destination ${destVal}`
                                : `按目的地「${destVal}」弱推荐入住城市，可一键采纳或改填`,
                        };
                    }
                }
            }
            return {
                patch,
                mentions: {},
                ...(Object.keys(inferred).length > 0 ? { inferred } : {}),
                elapsedMs: Date.now() - t0,
            };
        },
    };
}
function createLocalCognitiveTransport(options) {
    const sceneMap = new Map();
    if (options.scenes) {
        for (const [id, spec] of Object.entries(options.scenes)) {
            const normalized = (0, jsonSchemaAdapter_1.ensureFormSchema)(spec.schema);
            sceneMap.set(id, { schema: normalized, meta: { id, ...spec.meta } });
        }
    }
    if (options.schema) {
        const normalized = (0, jsonSchemaAdapter_1.ensureFormSchema)(options.schema);
        const id = options.meta?.id || normalized.storageKey || 'dynamic_schema';
        sceneMap.set(id, { schema: normalized, meta: { id, ...options.meta } });
    }
    if (sceneMap.size === 0) {
        throw new Error('createLocalCognitiveTransport requires either `schema` or non-empty `scenes`.');
    }
    const defaultSceneId = [...sceneMap.keys()][0];
    const profileVault = new profileVault_1.SemanticProfileVault();
    const sessions = new Map();
    const handoffSessionIndex = new Map();
    const sceneSummaries = [...sceneMap.entries()].map(([id, spec]) => ({
        id,
        category: spec.meta?.category || ((spec.schema.groups || []).flatMap((g) => g.items || []).filter((i) => i.type !== 'agreement' && i.type !== 'signature').length <= 5 ? 'direct' : 'evidence'),
        menuLabel: spec.meta?.title || spec.schema.title || id,
        badge: spec.meta?.badge || '通用智能表单',
    }));
    const spiEnricher = options.providers && (options.providers.address || options.providers.company)
        ? (0, providers_1.createEnrichmentProviderFromSpis)({
            address: options.providers.address,
            company: options.providers.company,
        })
        : null;
    const derivationProviders = [
        ...(spiEnricher ? [spiEnricher] : []),
        (0, cognitive_1.createLocalEntityEnrichmentProvider)(),
        ...(options.derivationProviders || []),
    ];
    const effectiveAdapter = options.extractionAdapter || createDeterministicLocalAdapter();
    function project(rec, extra = {}) {
        return (0, stateProjection_1.buildWorkbenchStateFromSession)({
            sessionId: rec.sessionId,
            session: rec.session,
            schema: rec.spec.schema,
            meta: rec.spec.meta,
            finalized: rec.finalized,
            scenes: sceneSummaries,
            hasSavedProfile: Object.keys(profileVault.snapshot().slots || {}).length > 0,
            ...extra,
        });
    }
    function getRec(sessionId) {
        const rec = sessions.get(sessionId);
        if (!rec)
            throw new Error('本地会话已失效，请重新开始');
        return rec;
    }
    const transport = {
        async start(sceneId) {
            const targetId = sceneId && sceneMap.has(sceneId) ? sceneId : defaultSceneId;
            const spec = sceneMap.get(targetId);
            const speechWithSetter = options.providers?.speech;
            if (speechWithSetter && typeof speechWithSetter.setFormSchema === 'function') {
                speechWithSetter.setFormSchema(spec.schema);
            }
            const bootCore = async () => {
                const c = options.createCore ? options.createCore(spec.schema) : createDefaultFormCore(spec.schema);
                if (typeof c.init === 'function')
                    await c.init({});
                return c;
            };
            const core = await bootCore();
            const enProbe = `${spec.meta?.title || spec.schema.title || ''} ${(spec.schema.groups?.[0]?.items || []).slice(0, 3).map((i) => i.label || '').join(' ')}`;
            const detectedLocale = enProbe.trim().length > 0 && !/[\u4e00-\u9fff]/.test(enProbe) ? 'en-US' : 'zh-CN';
            const session = new cognitive_1.CognitiveIntakeSession({
                core,
                createShadowCore: bootCore,
                schema: spec.schema,
                locale: detectedLocale,
                dictionaryBundle: spec.meta?.dictionaryBundle,
                adapter: effectiveAdapter,
                profileVault,
                derivationProviders,
            });
            const sessionId = randomId('local_cip');
            const rec = { sessionId, sceneId: targetId, spec, session, finalized: null };
            sessions.set(sessionId, rec);
            return project(rec);
        },
        async refresh(sessionId) {
            return project(getRec(sessionId));
        },
        async ingest(args) {
            const rec = getRec(args.sessionId);
            const t0 = Date.now();
            const isImg = args.kind === 'image' && Boolean(args.imageBase64);
            // 若接入了外部标准 DocumentOcrProvider SPI，优先走 SPI 识别并将坐标/文本注入会话
            if (isImg && options.providers?.ocr && args.imageBase64) {
                const ocrRes = await options.providers.ocr.recognize({
                    imageBase64: args.imageBase64,
                    mimeType: args.mimeType,
                    fileName: args.fileName,
                });
                const synthesizedText = ocrRes.fields.length > 0
                    ? ocrRes.fields.map((f) => `${f.label || f.keyHint || ''}：${f.value}`).join('\n')
                    : ocrRes.rawText || '';
                await rec.session.ingestEvidence({
                    kind: 'image',
                    text: synthesizedText || undefined,
                    attachmentRef: {
                        mimeType: args.mimeType || 'image/png',
                        fileName: args.fileName || '上传材料.png',
                        uri: `local://evidence/${encodeURIComponent(args.fileName || 'artifact.png')}`,
                    },
                    summary: args.summary || args.fileName || '证件识别',
                    runEntityEnrichmentInline: true,
                    fastWave0: true,
                });
                return project(rec, { timings: { ingestMs: Date.now() - t0 } });
            }
            await rec.session.ingestEvidence({
                kind: isImg ? 'image' : args.kind || 'utterance',
                text: args.text || undefined,
                imageBase64: args.imageBase64 || undefined,
                imageOptions: isImg ? { mimeType: args.mimeType || 'image/png' } : undefined,
                attachmentRef: isImg
                    ? {
                        mimeType: args.mimeType || 'image/png',
                        fileName: args.fileName || '上传材料.png',
                        uri: `local://evidence/${encodeURIComponent(args.fileName || 'artifact.png')}`,
                    }
                    : undefined,
                summary: args.summary || (isImg ? args.fileName || '上传图片' : '口述/文本'),
                runEntityEnrichmentInline: true,
                fastWave0: !isImg,
            });
            return project(rec, { timings: { ingestMs: Date.now() - t0 } });
        },
        async ingestStream(args, onFrame) {
            const rec = getRec(args.sessionId);
            const t0 = Date.now();
            const isImg = args.kind === 'image' && Boolean(args.imageBase64);
            let latest = null;
            await rec.session.ingestEvidence({
                kind: isImg ? 'image' : args.kind || 'utterance',
                text: args.text || undefined,
                imageBase64: args.imageBase64 || undefined,
                imageOptions: isImg ? { mimeType: args.mimeType || 'image/png' } : undefined,
                attachmentRef: isImg
                    ? {
                        mimeType: args.mimeType || 'image/png',
                        fileName: args.fileName || '上传材料.png',
                        uri: `local://evidence/${encodeURIComponent(args.fileName || 'artifact.png')}`,
                    }
                    : undefined,
                summary: args.summary || (isImg ? args.fileName || '上传图片' : '口述/文本'),
                runEntityEnrichmentInline: false,
                fastWave0: !isImg,
                onProgress: (ev) => {
                    const st = project(rec, {
                        timings: { ingestMs: ev.elapsedMs },
                    });
                    latest = st;
                    onFrame({
                        stage: ev.stage,
                        fieldKey: ev.fieldKey,
                        elapsedMs: ev.elapsedMs,
                        state: st,
                    });
                },
            });
            const ingestMs = Date.now() - t0;
            if (!latest) {
                latest = project(rec, { timings: { ingestMs } });
                onFrame({ stage: 'wave1', elapsedMs: ingestMs, state: latest });
            }
            if (rec.session.computeSurfaceDirective().enrichmentRequests.length > 0) {
                const tEnrich = Date.now();
                await rec.session.runAsyncEnrichment();
                const enrichMs = Date.now() - tEnrich;
                latest = project(rec, { timings: { ingestMs, enrichMs } });
                onFrame({ stage: 'wave2', elapsedMs: enrichMs, state: latest });
            }
            return latest;
        },
        async enrich(sessionId) {
            const rec = getRec(sessionId);
            const t0 = Date.now();
            await rec.session.runAsyncEnrichment();
            return project(rec, { timings: { enrichMs: Date.now() - t0 } });
        },
        async recall(sessionId) {
            const rec = getRec(sessionId);
            const { appliedCount } = await rec.session.applyProfileRecall();
            return project(rec, { appliedCount });
        },
        async confirmHypotheses(sessionId, keys) {
            const rec = getRec(sessionId);
            await rec.session.confirmHypotheses(keys);
            return project(rec);
        },
        async rejectHypotheses(sessionId, keys) {
            const rec = getRec(sessionId);
            await rec.session.rejectHypotheses(keys);
            return project(rec);
        },
        async resolveConflict(sessionId, key, value) {
            const rec = getRec(sessionId);
            await rec.session.resolveConflict(key, value);
            return project(rec);
        },
        async edit(sessionId, key, value) {
            const rec = getRec(sessionId);
            await rec.session.setManualField(key, value);
            return project(rec);
        },
        async toggleMode(sessionId, forceAllFieldsView) {
            const rec = getRec(sessionId);
            rec.session.forceAllFieldsView = Boolean(forceAllFieldsView);
            return project(rec);
        },
        async finalize(sessionId, confirmPendingHypotheses = false) {
            const rec = getRec(sessionId);
            if (confirmPendingHypotheses)
                await rec.session.confirmHypotheses();
            const res = rec.session.finalize();
            if (!res.ok) {
                return project(rec, { finalizeBlockedReason: res.reason });
            }
            const submittedAt = new Date().toISOString();
            rec.finalized = {
                submittedAt,
                data: res.data || {},
                provenanceLedger: res.provenanceLedger || [],
            };
            if (options.onFinalize) {
                await options.onFinalize({
                    sessionId: rec.sessionId,
                    sceneId: rec.sceneId,
                    submittedAt,
                    data: rec.finalized.data,
                    provenanceLedger: rec.finalized.provenanceLedger,
                });
            }
            return project(rec);
        },
        async clearProfile(sessionId) {
            profileVault.clear();
            return project(getRec(sessionId));
        },
        async createHandoff(args) {
            const rec = getRec(args.sessionId);
            const grant = rec.session.createScopedHandoff(args.allowedKeys, args.assigneeHint || '协作同事', { sessionId: rec.sessionId, note: args.note });
            handoffSessionIndex.set(grant.grantId, rec.sessionId);
            return {
                ok: true,
                grant,
                handoffPath: `?handoff=${encodeURIComponent(grant.grantId)}`,
                state: project(rec),
            };
        },
        async getHandoff(grantId) {
            const sid = handoffSessionIndex.get(grantId);
            if (!sid)
                throw new Error('协作邀请不存在或已过期');
            const rec = getRec(sid);
            const view = rec.session.getScopedHandoffView(grantId);
            if (!view)
                throw new Error('协作邀请已失效');
            return { ok: true, view };
        },
        async submitHandoff(args) {
            const sid = handoffSessionIndex.get(args.grantId);
            if (!sid)
                return { ok: false, reason: '协作邀请不存在或已过期' };
            const rec = getRec(sid);
            const res = await rec.session.submitScopedHandoff(args.grantId, {
                values: args.values,
                actorLabel: args.actorLabel,
            });
            return {
                ok: res.ok,
                reason: res.reason,
                appliedKeys: res.appliedKeys,
                rejectedKeys: res.rejectedKeys,
                view: rec.session.getScopedHandoffView(args.grantId) || undefined,
            };
        },
    };
    if (options.providers?.speech) {
        const speech = options.providers.speech;
        transport.transcribe = async (audioBase64, opts) => {
            const t0 = Date.now();
            const res = await speech.transcribe({
                audioBase64,
                partial: opts?.partial,
                mimeType: opts?.mimeType,
                language: opts?.language,
            });
            return {
                text: res.text,
                elapsedMs: res.elapsedMs ?? Date.now() - t0,
                partial: res.isFinal === false,
                ...(res.busy ? { busy: true } : {}),
                duration: res.durationSec,
            };
        };
    }
    return transport;
}
