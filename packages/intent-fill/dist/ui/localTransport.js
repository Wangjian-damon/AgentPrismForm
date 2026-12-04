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
/** 零模型默认双语确定性提取器：支持中英文键值对、自然句式（姓名/公司/邮箱/手机/日期/网址/人数/开关）及多选/单选选项命中，保证无后端与 GitHub Pages 离线沙盒也能跑通完整认知填表 */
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
            const raw = String(text || '').trim();
            if (!raw)
                return { patch, mentions: {}, elapsedMs: 0 };
            const lowerRaw = raw.toLowerCase();
            const candidates = [...(slice.extractableFields || []), ...(slice.conditionalFields || [])];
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
                }
                // 3) 高信噪比模式匹配（邮箱 / 网址 / 日期 / 手机号 / 开关 / 人数 / 姓名 / 公司）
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
                }
                if (f.type === 'phone' || /(mobile|phone|tel)/i.test(f.key)) {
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
                    }
                }
                if (f.type === 'stepper' || f.type === 'number') {
                    const numCue = raw.match(/\b(\d{1,4})\s*(?:guests?|attendees?|people|seats?|members?|tickets?|users?)\b/i)
                        || raw.match(/(?:team\s+(?:of|size)\s*|同行|共|人数)(\d{1,4})\s*[人位名]?/i)
                        || raw.match(/(\d{1,3})\s*[人位名]/);
                    if (numCue && numCue[1] && /(count|size|guest|attendee|team|num|人数|规模|数量)/i.test(`${f.key} ${labelStr}`)) {
                        patch[f.key] = Number(numCue[1]);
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
            return { patch, mentions: {}, elapsedMs: Date.now() - t0 };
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
            const bootCore = async () => {
                const c = options.createCore ? options.createCore(spec.schema) : createDefaultFormCore(spec.schema);
                if (typeof c.init === 'function')
                    await c.init({});
                return c;
            };
            const core = await bootCore();
            const session = new cognitive_1.CognitiveIntakeSession({
                core,
                createShadowCore: bootCore,
                schema: spec.schema,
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
            const res = await speech.transcribe({ audioBase64, partial: opts?.partial });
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
