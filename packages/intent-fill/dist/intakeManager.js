"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.intakeStart = intakeStart;
exports.intakeSubmitTurn = intakeSubmitTurn;
exports.intakeConfirm = intakeConfirm;
exports.intakeStatus = intakeStatus;
exports.intakeEnrich = intakeEnrich;
exports.intakeHandoff = intakeHandoff;
exports.intakeFinalize = intakeFinalize;
exports.loadIntakeRecordRaw = loadIntakeRecordRaw;
exports.saveIntakeRecordRaw = saveIntakeRecordRaw;
const node_crypto_1 = __importDefault(require("node:crypto"));
const node_fs_1 = __importDefault(require("node:fs"));
const node_os_1 = __importDefault(require("node:os"));
const node_path_1 = __importDefault(require("node:path"));
const adapters_1 = require("./adapters");
const cognitive_1 = require("./cognitive");
const mcpEnrichmentClient_1 = require("./mcpEnrichmentClient");
const session_1 = require("./session");
const slicer_1 = require("./slicer");
function resolveFormCoreCtor() {
    try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const mod = require('@agentprismform/core');
        if (mod && mod.FormCore)
            return mod.FormCore;
    }
    catch {
        // fallback for direct monorepo Node execution without workspace symlink
    }
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require(node_path_1.default.resolve(__dirname, '../../core/dist/index.js'));
    return mod.FormCore;
}
const DEFAULT_SESSION_TTL_MS = 24 * 60 * 60 * 1000;
function resolveSessionTtlMs() {
    const raw = Number(process.env.FORM_SCHEMA_AGENT_SESSION_TTL_MS);
    return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_SESSION_TTL_MS;
}
function resolveSessionsDir(dataDir) {
    const base = node_path_1.default.resolve(dataDir || process.env.FORM_SCHEMA_AGENT_DATA_DIR || node_path_1.default.join(node_os_1.default.homedir(), '.form-schema-agent'));
    const dir = node_path_1.default.join(base, 'intake-sessions');
    node_fs_1.default.mkdirSync(dir, { recursive: true, mode: 0o700 });
    try {
        node_fs_1.default.chmodSync(dir, 0o700);
    }
    catch {
        // ignore on platforms without POSIX chmod
    }
    return dir;
}
function purgeExpiredSessions(dir, ttlMs = resolveSessionTtlMs()) {
    try {
        const cutoff = Date.now() - ttlMs;
        for (const name of node_fs_1.default.readdirSync(dir)) {
            if (!name.endsWith('.json'))
                continue;
            const full = node_path_1.default.join(dir, name);
            try {
                const st = node_fs_1.default.statSync(full);
                if (st.isFile() && st.mtimeMs < cutoff) {
                    node_fs_1.default.unlinkSync(full);
                }
            }
            catch {
                // ignore race with concurrent deletion
            }
        }
    }
    catch {
        // ignore missing dir
    }
}
function sessionFilePath(sessionId, dataDir) {
    const safeId = String(sessionId || '').replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeId)
        throw Object.assign(new Error('无效的 intake sessionId'), { code: 'INVALID_ARGUMENT' });
    return node_path_1.default.join(resolveSessionsDir(dataDir), `${safeId}.json`);
}
function writeJsonAtomic(filePath, payload) {
    const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    node_fs_1.default.writeFileSync(tmp, JSON.stringify(payload, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 });
    try {
        node_fs_1.default.chmodSync(tmp, 0o600);
    }
    catch {
        // ignore on platforms without POSIX chmod
    }
    node_fs_1.default.renameSync(tmp, filePath);
}
function loadSchemaInput(input) {
    if (input.schema && typeof input.schema === 'object' && Array.isArray(input.schema.groups)) {
        return JSON.parse(JSON.stringify(input.schema));
    }
    if (input.schemaPath) {
        const abs = node_path_1.default.resolve(input.schemaPath);
        if (!node_fs_1.default.existsSync(abs)) {
            throw Object.assign(new Error(`FormSchema 文件不存在：${abs}`), { code: 'NOT_FOUND' });
        }
        const raw = JSON.parse(node_fs_1.default.readFileSync(abs, 'utf8'));
        const unwrapped = raw && raw.schema && Array.isArray(raw.schema.groups) ? raw.schema : raw;
        if (!unwrapped || !Array.isArray(unwrapped.groups)) {
            throw Object.assign(new Error('文件不是合法的 FormSchema（缺少 groups 数组）'), { code: 'INVALID_ARGUMENT' });
        }
        return unwrapped;
    }
    throw Object.assign(new Error('必须提供 schema 或 schemaPath'), { code: 'INVALID_ARGUMENT' });
}
async function hydrateRuntime(record, adapter) {
    const FormCoreCtor = resolveFormCoreCtor();
    const mem = new Map();
    const core = new FormCoreCtor(JSON.parse(JSON.stringify(record.schema)), {
        get: (k) => mem.get(k),
        set: (k, v) => mem.set(k, v),
        remove: (k) => mem.delete(k),
    });
    await core.init({});
    // 按两趟回放已保存值（先设触发字段再设联动展开字段）
    const entries = Object.entries(record.values || {});
    for (let pass = 0; pass < 2; pass++) {
        for (const [k, v] of entries) {
            if (core.fields[k] && (pass === 0 || core.fields[k].visible !== false)) {
                try {
                    core.setControlData(k, v);
                }
                catch {
                    // ignore
                }
            }
        }
    }
    const session = new session_1.IntentFillSession({
        schema: record.schema,
        core,
        adapter,
        mode: record.mode,
        locale: record.locale,
        reviewCritical: record.reviewCritical,
        protectOverwrite: record.protectOverwrite,
    });
    session.revision = record.revision;
    // 恢复 touchedKeys、pendingProposals 与字典态
    for (const k of record.touchedKeys || []) {
        ;
        session.touchedKeys.add(k);
    }
    for (const prop of record.pendingProposals || []) {
        ;
        session.pendingMap.set(prop.key, prop);
    }
    if (record.dictionaryBundle) {
        session.dictionaries.load(record.dictionaryBundle);
    }
    for (const [k, raw] of Object.entries(record.dictionaryRawMentions || {})) {
        if (raw) {
            const st = session.dictionaries.capture(k, raw);
            const choice = record.dictionaryChoices?.[k];
            if (choice) {
                try {
                    session.dictionaries.choose(k, choice, st.token);
                }
                catch {
                    // ignore stale choice
                }
            }
        }
    }
    return { core, session };
}
function buildAgentQuestion(plan, readiness, locale) {
    const isEn = locale === 'en-US';
    if (readiness.pendingConfirmations.length > 0) {
        const list = readiness.pendingConfirmations
            .map((p) => `${p.label}（${p.displayValue}）`)
            .join(isEn ? ', ' : '、');
        return isEn
            ? `Please confirm these extracted details with the user: ${list}.`
            : `请向用户确认以下信息无误：${list}。`;
    }
    if (readiness.invalidFields.length > 0) {
        const f = readiness.invalidFields[0];
        return isEn ? `Ask the user to correct "${f.label}": ${f.reason}` : `请向用户核对「${f.label}」：${f.reason}`;
    }
    if (readiness.missingRequired.length === 0 && readiness.manualOnlyPending.length > 0) {
        const names = readiness.manualOnlyPending.map((m) => m.label).join(isEn ? ', ' : '、');
        return isEn
            ? `All conversational fields are complete. Hand off to user for sovereign sign-off: ${names}.`
            : `所有对话字段已收齐！请将确认卡片交给用户本人完成：${names}。`;
    }
    if (readiness.complete) {
        return isEn
            ? 'All required information is complete and validated. Ready to call intake_finalize.'
            : '所有必填信息已收集并校验通过，可调用 intake_finalize 生成最终提交载荷。';
    }
    return plan.activeBeat.guidance;
}
function snapshotRecordFromRuntime(prev, core, session, extra) {
    const values = {};
    for (const item of (0, slicer_1.collectSchemaItems)(prev.schema)) {
        const f = core.fields[item.key];
        if (f && !(0, slicer_1.isEmptyFieldValue)(f.value)) {
            values[item.key] = f.value;
        }
    }
    const dictMentions = {};
    const dictChoices = {};
    for (const st of session.dictionaries.allStates()) {
        if (st.raw)
            dictMentions[st.key] = st.raw;
        if (st.status === 'resolved' && st.candidates.length > 1 && st.code) {
            const hit = st.candidates.find((c) => c.code === st.code);
            if (hit)
                dictChoices[st.key] = hit.id;
        }
    }
    const readiness = session.inspectReadiness();
    const nextStatus = extra?.status ||
        (prev.status === 'finalized'
            ? 'finalized'
            : readiness.missingRequired.length === 0 && readiness.pendingConfirmations.length === 0 && readiness.invalidFields.length === 0
                ? 'ready_for_signoff'
                : 'collecting');
    return {
        ...prev,
        ...extra,
        status: nextStatus,
        updatedAt: new Date().toISOString(),
        revision: session.revision,
        values,
        touchedKeys: [...session.touchedKeys],
        pendingProposals: session.getPendingProposals(),
        dictionaryRawMentions: dictMentions,
        dictionaryChoices: dictChoices,
    };
}
const NOOP_ADAPTER = {
    name: 'agent-direct',
    async extract() {
        return { patch: {}, mentions: {}, elapsedMs: 0, model: 'agent-direct' };
    },
};
function formatDisplayForIntake(item, value, locale) {
    if ((0, slicer_1.isEmptyFieldValue)(value))
        return locale === 'en-US' ? 'Empty' : '未填写';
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
    return Array.isArray(value) ? value.join(', ') : String(value);
}
function coerceValueForIntake(item, rawValue) {
    const opts = (0, slicer_1.extractStaticOptions)(item);
    if (item.type === 'number' || item.type === 'stepper' || item.type === 'slider') {
        const num = typeof rawValue === 'number' ? rawValue : typeof rawValue === 'string' ? Number(rawValue.trim()) : NaN;
        if (!Number.isFinite(num)) {
            return { ok: false, code: 'INVALID_TYPE', message: `${item.label || item.key} 需要有效数字。` };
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
    if (item.type === 'select' || item.type === 'radioGroup') {
        const str = String(rawValue ?? '').trim();
        if (!str)
            return { ok: false, code: 'INVALID_TYPE', message: `${item.label || item.key} 不能为空。` };
        if (opts) {
            const hit = opts.find((o) => o.code === str) ||
                opts.find((o) => o.name === str) ||
                opts.find((o) => o.name.includes(str) || str.includes(o.name));
            if (!hit) {
                return { ok: false, code: 'INVALID_OPTION', message: `${item.label || item.key} 选项「${str}」不在合法枚举内。` };
            }
            return { ok: true, value: hit.code };
        }
        return { ok: true, value: str };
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
    const str = typeof rawValue === 'string' ? rawValue.trim() : typeof rawValue === 'number' ? String(rawValue) : '';
    if (!str)
        return { ok: false, code: 'INVALID_TYPE', message: `${item.label || item.key} 需要有效值。` };
    return { ok: true, value: str };
}
function buildDerivationContextForIntake(record, core, session, rawText) {
    const facts = new Map();
    const activeHypotheses = new Map();
    const now = new Date().toISOString();
    for (const item of (0, slicer_1.collectSchemaItems)(record.schema)) {
        const f = core.fields[item.key];
        if (f && !(0, slicer_1.isEmptyFieldValue)(f.value)) {
            const disp = formatDisplayForIntake(item, f.value, record.locale);
            facts.set(item.key, {
                claimId: `clm_${item.key}`,
                key: item.key,
                label: item.label || item.key,
                value: f.value,
                displayValue: disp,
                maskedDisplayValue: disp,
                isPii: (0, slicer_1.classifyFieldRisk)(item) === 'CRITICAL',
                tier: 'VERIFIED_FACT',
                derivationKind: 'agent_patch',
                sourceEvidenceIds: [],
                sourceSummary: '会话事实',
                reason: '当前会话已确认值',
                confidenceBand: 'high',
                status: 'confirmed',
                updatedAt: now,
            });
        }
    }
    for (const prop of session.getPendingProposals()) {
        if (!facts.has(prop.key)) {
            activeHypotheses.set(prop.key, {
                claimId: `hyp_${prop.key}`,
                key: prop.key,
                label: prop.label,
                value: prop.value,
                displayValue: prop.displayValue,
                maskedDisplayValue: prop.displayValue,
                isPii: prop.risk === 'CRITICAL',
                tier: 'DERIVED_HYPOTHESIS',
                derivationKind: 'entity_enrichment',
                sourceEvidenceIds: [],
                sourceSummary: prop.sourceSummary || '待确认建议',
                reason: prop.explanation || prop.reason,
                confidenceBand: 'medium',
                status: 'active',
                updatedAt: now,
            });
        }
    }
    return {
        schema: record.schema,
        activeSlice: (0, slicer_1.buildActiveContextSlice)(record.schema, core.fields, { locale: record.locale }),
        facts,
        activeHypotheses,
        evidenceList: [],
        rawText: rawText || (record.rawUtterances || []).join('\n'),
        depth: 0,
        locale: record.locale,
    };
}
function buildCognitiveBridgeMeta(record, core, session) {
    const ctx = buildDerivationContextForIntake(record, core, session);
    const enrichmentRequests = (0, cognitive_1.buildEnrichmentRequests)(ctx);
    const activeHandoffs = (record.handoffs || []).map((g) => ({ ...g }));
    const nextEnrichmentHint = enrichmentRequests.length > 0
        ? record.locale === 'en-US'
            ? `External retrieval suggested for "${enrichmentRequests[0].queryEntity}" (${enrichmentRequests.map((r) => r.capability).join(', ')}) -> target keys [${enrichmentRequests.flatMap((r) => r.targetKeys).join(', ')}]. Call your installed map/company MCP, then pass results back via form_intake_enrich.`
            : `可按已脱敏实体「${enrichmentRequests[0].queryEntity}」调用高德/百度地图或企查查等检索 MCP（${enrichmentRequests.map((r) => r.capability).join(' / ')}），补全字段 [${enrichmentRequests.flatMap((r) => r.targetKeys).join(', ')}] 后通过 form_intake_enrich 回填。`
        : null;
    return {
        enrichmentRequests,
        activeHandoffs,
        enrichmentLogCount: (record.enrichmentLog || []).length,
        nextEnrichmentHint,
    };
}
function runDeterministicOfflineDerivationsOnCore(record, core, session, rawText) {
    const provider = (0, cognitive_1.createDeterministicDerivationProvider)();
    const ctx = buildDerivationContextForIntake(record, core, session, rawText);
    const proposals = provider.derive(ctx);
    const itemsByKey = new Map((0, slicer_1.collectSchemaItems)(record.schema).map((i) => [i.key, i]));
    const applied = [];
    const proposed = [];
    const items = Array.isArray(proposals) ? proposals : [];
    for (const prop of items) {
        const item = itemsByKey.get(prop.key);
        const field = core.fields[prop.key];
        if (!item || !field || field.visible === false || !(0, slicer_1.isEmptyFieldValue)(field.value))
            continue;
        if ((0, slicer_1.classifyFieldPolicy)(item) === 'forbidden')
            continue;
        if (session.getPendingProposals().some((p) => p.key === prop.key))
            continue;
        const coerced = coerceValueForIntake(item, prop.value);
        if (!coerced.ok)
            continue;
        if (prop.tier === 'VERIFIED_FACT') {
            try {
                core.setControlData(prop.key, coerced.value);
                session.touchedKeys.add(prop.key);
                applied.push({
                    key: prop.key,
                    label: item.label || prop.key,
                    value: coerced.value,
                    displayValue: formatDisplayForIntake(item, coerced.value, record.locale),
                    previousValue: null,
                });
            }
            catch {
                // fail-open
            }
        }
        else {
            const proposal = {
                key: prop.key,
                label: item.label || prop.key,
                value: coerced.value,
                displayValue: formatDisplayForIntake(item, coerced.value, record.locale),
                previousValue: null,
                risk: (0, slicer_1.classifyFieldRisk)(item),
                reason: 'EXTERNAL_ENRICHMENT',
                sourceSummary: prop.sourceSummary || '确定性离线推导',
                explanation: prop.reason,
            };
            session.pendingMap.set(prop.key, proposal);
            proposed.push(proposal);
        }
    }
    return { applied, proposed };
}
function loadPersistedRecord(sessionId, dataDir) {
    const fp = sessionFilePath(sessionId, dataDir);
    if (!node_fs_1.default.existsSync(fp)) {
        throw Object.assign(new Error(`未找到 Intake 会话：${sessionId}`), { code: 'NOT_FOUND' });
    }
    return JSON.parse(node_fs_1.default.readFileSync(fp, 'utf8'));
}
/**
 * 1) form_intake_start — 初始化一个面向 Agent 的确定性实时信息收集会话。
 */
async function intakeStart(input) {
    purgeExpiredSessions(resolveSessionsDir(input.dataDir));
    const schema = loadSchemaInput(input);
    const locale = input.locale === 'en-US' ? 'en-US' : 'zh-CN';
    const mode = input.mode || 'smart';
    const sessionId = input.sessionId
        ? String(input.sessionId).replace(/[^a-zA-Z0-9_-]/g, '')
        : `intk_${Date.now().toString(36)}_${node_crypto_1.default.randomBytes(3).toString('hex')}`;
    const initialRecord = {
        version: 1,
        sessionId,
        status: 'collecting',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        locale,
        mode,
        reviewCritical: input.reviewCritical !== false,
        protectOverwrite: input.protectOverwrite !== false,
        schema,
        values: {},
        touchedKeys: [],
        pendingProposals: [],
        dictionaryBundle: input.dictionaryBundle || null,
        dictionaryRawMentions: {},
        dictionaryChoices: {},
        revision: 0,
        finalSubmission: null,
    };
    const { core, session } = await hydrateRuntime(initialRecord, NOOP_ADAPTER);
    const saved = snapshotRecordFromRuntime(initialRecord, core, session);
    writeJsonAtomic(sessionFilePath(sessionId, input.dataDir), saved);
    const plan = session.getFillPlan();
    const readiness = session.inspectReadiness();
    const slice = session.getActiveSlice();
    return {
        status: 'started',
        sessionId,
        sessionStatus: saved.status,
        schemaTitle: schema.title || '',
        locale,
        archetype: plan.archetype,
        revision: saved.revision,
        activeContextSlice: slice,
        plan,
        readiness,
        cognitive: buildCognitiveBridgeMeta(saved, core, session),
        nextQuestionForUser: buildAgentQuestion(plan, readiness, locale),
        handoffRecommended: readiness.missingRequired.length === 0 &&
            readiness.pendingConfirmations.length === 0 &&
            readiness.manualOnlyPending.length > 0,
    };
}
/**
 * 2) form_intake_turn — 提交一轮采集内容（支持 Agent 直接给 patch/mentions，也支持传原话 text 走 1ms 快通道或本地 SLM）。
 */
async function intakeSubmitTurn(input) {
    const record = loadPersistedRecord(input.sessionId, input.dataDir);
    if (record.status === 'finalized') {
        throw Object.assign(new Error('该 Intake 会话已完成最终提交，不可继续修改。'), { code: 'INVALID_STATE' });
    }
    const hasDirectPatch = Boolean((input.patch && Object.keys(input.patch).length > 0) ||
        (input.mentions && Object.keys(input.mentions).length > 0));
    const hasText = typeof input.text === 'string' && input.text.trim().length > 0;
    let resolvedImageBase64 = typeof input.imageBase64 === 'string' ? input.imageBase64.trim() : '';
    let resolvedMimeType = input.imageMimeType;
    if (!resolvedImageBase64 && input.imagePath) {
        const absImg = node_path_1.default.resolve(input.imagePath);
        if (!node_fs_1.default.existsSync(absImg)) {
            throw Object.assign(new Error(`图片文件不存在：${absImg}`), { code: 'NOT_FOUND' });
        }
        resolvedImageBase64 = node_fs_1.default.readFileSync(absImg).toString('base64');
        if (!resolvedMimeType) {
            const ext = node_path_1.default.extname(absImg).toLowerCase();
            resolvedMimeType = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.webp' ? 'image/webp' : 'image/png';
        }
    }
    const hasImage = Boolean(resolvedImageBase64);
    if (!hasDirectPatch && !hasText && !hasImage) {
        throw Object.assign(new Error('请提供 patch/mentions（Agent 结构化填槽）、text（用户原话）或 imageBase64/imagePath（名片或截图）之一。'), {
            code: 'INVALID_ARGUMENT',
        });
    }
    let adapter = input.adapter || NOOP_ADAPTER;
    let turnText = hasText ? String(input.text).trim() : '[agent-patch]';
    let enableFastPath = true;
    if (hasDirectPatch) {
        enableFastPath = false;
        adapter = {
            name: 'agent-direct-patch',
            async extract() {
                return {
                    patch: input.patch || {},
                    mentions: input.mentions || {},
                    elapsedMs: 0,
                    model: 'agent-direct-patch',
                };
            },
        };
    }
    else if (input.useLocalSlm !== false && !input.adapter) {
        adapter = (0, adapters_1.createOllamaIntentAdapter)({
            baseUrl: input.ollamaUrl || process.env.OLLAMA_URL || 'http://127.0.0.1:11434',
            model: input.model || process.env.INTENT_FILL_MODEL || 'qwen3.5:4b-q4_K_M',
            visionModel: input.visionModel || process.env.INTENT_FILL_VISION_MODEL || input.model || process.env.INTENT_FILL_MODEL || 'qwen3.5:4b-q4_K_M',
            think: false,
        });
    }
    const { core, session } = await hydrateRuntime(record, adapter);
    session.enableFastPath = enableFastPath;
    const turn = !hasDirectPatch && hasImage
        ? await session.extractFromImage(resolvedImageBase64, {
            mimeType: resolvedMimeType,
            hintText: hasText ? String(input.text).trim() : undefined,
        })
        : await session.extractFromText(turnText);
    const nextUtterances = hasText
        ? [...(record.rawUtterances || []), String(input.text).trim()].slice(-20)
        : record.rawUtterances || [];
    // 自动执行 0 密钥离线确定性推导（身份证出生/性别/籍贯、银行卡 BIN 发卡行、统一社会信用代码注册地/性质）
    const deterministic = runDeterministicOfflineDerivationsOnCore({ ...record, rawUtterances: nextUtterances }, core, session, hasText ? String(input.text).trim() : undefined);
    const saved = snapshotRecordFromRuntime(record, core, session, {
        rawUtterances: nextUtterances,
    });
    writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved);
    const plan = deterministic.applied.length > 0 || deterministic.proposed.length > 0 ? session.getFillPlan() : turn.plan;
    const readiness = deterministic.applied.length > 0 || deterministic.proposed.length > 0 ? session.inspectReadiness() : turn.readiness;
    const handoffRecommended = readiness.missingRequired.length === 0 &&
        readiness.pendingConfirmations.length === 0 &&
        readiness.invalidFields.length === 0 &&
        readiness.manualOnlyPending.length > 0;
    return {
        status: turn.status,
        sessionId: record.sessionId,
        sessionStatus: saved.status,
        revision: saved.revision,
        route: hasDirectPatch ? 'agent-patch' : turn.route,
        applied: [...turn.applied, ...deterministic.applied],
        pendingConfirm: session.getPendingProposals(),
        mentions: turn.mentions,
        rejected: turn.rejected,
        deterministicDerived: deterministic.applied,
        readiness,
        plan,
        cognitive: buildCognitiveBridgeMeta(saved, core, session),
        activeContextSlice: session.getActiveSlice(),
        nextQuestionForUser: buildAgentQuestion(plan, readiness, record.locale),
        handoffRecommended,
        metadata: turn.metadata,
    };
}
/**
 * 3) form_intake_confirm — 确认/丢弃高危或覆写待确认项，或加载版本化字典并选定多候选条目。
 */
async function intakeConfirm(input) {
    const record = loadPersistedRecord(input.sessionId, input.dataDir);
    if (record.status === 'finalized') {
        throw Object.assign(new Error('该 Intake 会话已完成最终提交。'), { code: 'INVALID_STATE' });
    }
    const { core, session } = await hydrateRuntime(record, NOOP_ADAPTER);
    let nextDictBundle = record.dictionaryBundle;
    let resolvedDictionaries = [];
    if (input.dictionaryBundle) {
        nextDictBundle = input.dictionaryBundle;
        resolvedDictionaries = session.loadDictionaries(input.dictionaryBundle);
    }
    if (input.chooseCandidate) {
        const chosen = session.chooseDictionaryCandidate(input.chooseCandidate.key, input.chooseCandidate.candidateId, input.chooseCandidate.token);
        resolvedDictionaries.push(chosen);
    }
    if (Array.isArray(input.rejectKeys) && input.rejectKeys.length > 0) {
        session.rejectPending(input.rejectKeys);
    }
    const confirmed = input.confirmKeys === undefined || input.confirmKeys.length > 0
        ? session.confirmPending(input.confirmKeys)
        : [];
    // 高危证件/银行卡确认落位后，立即触发 0 密钥离线确定性推导
    const deterministic = runDeterministicOfflineDerivationsOnCore(record, core, session);
    const saved = snapshotRecordFromRuntime(record, core, session, { dictionaryBundle: nextDictBundle });
    writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved);
    const plan = session.getFillPlan();
    const readiness = session.inspectReadiness();
    const handoffRecommended = readiness.missingRequired.length === 0 &&
        readiness.pendingConfirmations.length === 0 &&
        readiness.invalidFields.length === 0 &&
        readiness.manualOnlyPending.length > 0;
    return {
        status: 'confirmed',
        sessionId: record.sessionId,
        sessionStatus: saved.status,
        revision: saved.revision,
        confirmed: [...confirmed, ...deterministic.applied],
        resolvedDictionaries,
        pendingConfirm: session.getPendingProposals(),
        readiness,
        plan,
        cognitive: buildCognitiveBridgeMeta(saved, core, session),
        nextQuestionForUser: buildAgentQuestion(plan, readiness, record.locale),
        handoffRecommended,
    };
}
/**
 * 4) form_intake_status — 只读查看当前采集进度、已收集脱敏摘要、待确认项与下一步缺口。
 */
async function intakeStatus(input) {
    const record = loadPersistedRecord(input.sessionId, input.dataDir);
    const { core, session } = await hydrateRuntime(record, NOOP_ADAPTER);
    const plan = session.getFillPlan();
    const readiness = session.inspectReadiness();
    const mask = input.maskPii !== false;
    const collectedSummary = plan.crystallizedFields.map((f) => ({
        key: f.key,
        label: f.label,
        value: mask && f.isPii ? f.maskedDisplayValue : f.displayValue,
        isPii: f.isPii,
    }));
    return {
        status: record.status,
        sessionId: record.sessionId,
        schemaTitle: record.schema.title || '',
        revision: record.revision,
        collectedSummary,
        pendingConfirm: session.getPendingProposals(),
        dictionaries: session.dictionaries.allStates(),
        enrichmentLog: record.enrichmentLog || [],
        readiness,
        plan,
        cognitive: buildCognitiveBridgeMeta(record, core, session),
        activeContextSlice: (0, slicer_1.buildActiveContextSlice)(record.schema, session.core.fields, { locale: record.locale }),
        nextQuestionForUser: buildAgentQuestion(plan, readiness, record.locale),
        finalSubmission: record.finalSubmission || null,
    };
}
/**
 * 5) form_intake_enrich — CIP 2.0 双向外部检索与知识补全通道：
 * - 模式 A（宿主回填）：宿主 Agent 调用已装的高德/百度地图、企查查、天眼查或 Tavily MCP 后，将结果作为 patch 回填入会话；
 * - 模式 B（autoLookup）：触发内置 0 密钥离线推导（身份证/银行卡 BIN/USCC）+ 本地实体库 +（可选）配置好的外部检索器；
 * 严格遵守主权红线（agreement/signature 等禁止自动写入）与默认待确认防幻觉护栏。
 */
async function intakeEnrich(input) {
    const record = loadPersistedRecord(input.sessionId, input.dataDir);
    if (record.status === 'finalized') {
        throw Object.assign(new Error('该 Intake 会话已完成最终提交，不可继续补全。'), { code: 'INVALID_STATE' });
    }
    const hasPatch = Boolean(input.patch && typeof input.patch === 'object' && Object.keys(input.patch).length > 0);
    if (!hasPatch && !input.autoLookup) {
        throw Object.assign(new Error('请提供 patch（宿主外部检索结果）或将 autoLookup 设为 true。'), {
            code: 'INVALID_ARGUMENT',
        });
    }
    const { core, session } = await hydrateRuntime(record, NOOP_ADAPTER);
    const itemsByKey = new Map((0, slicer_1.collectSchemaItems)(record.schema).map((i) => [i.key, i]));
    const applied = [];
    const proposed = [];
    const rejected = [];
    const nextLog = [...(record.enrichmentLog || [])];
    const now = new Date().toISOString();
    const candidates = [];
    if (hasPatch && input.patch) {
        const src = String(input.sourceSummary || '外部检索 MCP').trim();
        const why = String(input.reason || `由「${src}」补全建议，请确认`).trim();
        for (const [key, value] of Object.entries(input.patch)) {
            candidates.push({ key, value, sourceSummary: src, reason: why });
        }
    }
    if (input.autoLookup) {
        const providers = [(0, cognitive_1.createDeterministicDerivationProvider)(), (0, cognitive_1.createLocalEntityEnrichmentProvider)()];
        if (input.allowExternalLookup) {
            providers.push((0, cognitive_1.createExternalEnrichmentProvider)({
                lookup: (0, mcpEnrichmentClient_1.createConfiguredEnrichmentLookup)({ allowPublicLookup: true }),
                timeoutMs: 3000,
            }));
        }
        const ctx = buildDerivationContextForIntake(record, core, session);
        for (const provider of providers) {
            try {
                const res = await Promise.resolve(provider.derive(ctx));
                for (const p of res || []) {
                    if (candidates.some((c) => c.key === p.key))
                        continue;
                    candidates.push({
                        key: p.key,
                        value: p.value,
                        sourceSummary: p.sourceSummary || provider.id,
                        reason: p.reason,
                        forceConfirmImmediately: p.tier === 'VERIFIED_FACT',
                    });
                }
            }
            catch {
                // external/optional lookup strictly fail-open
            }
        }
    }
    for (const cand of candidates) {
        const item = itemsByKey.get(cand.key);
        if (!item) {
            rejected.push({ key: cand.key, value: cand.value, code: 'UNKNOWN_FIELD', message: `字段「${cand.key}」不在当前表单中。` });
            continue;
        }
        const policy = (0, slicer_1.classifyFieldPolicy)(item);
        if (policy === 'forbidden') {
            rejected.push({
                key: cand.key,
                value: cand.value,
                code: 'FORBIDDEN_FIELD',
                message: `「${item.label || cand.key}」属于本人主权红线字段，严禁外部检索自动补全。`,
            });
            continue;
        }
        const field = core.fields[cand.key];
        if (!field || field.visible === false) {
            rejected.push({
                key: cand.key,
                value: cand.value,
                code: 'FIELD_NOT_WRITABLE',
                message: `字段「${item.label || cand.key}」当前不可见或不可写。`,
            });
            continue;
        }
        const coerced = coerceValueForIntake(item, cand.value);
        if (!coerced.ok) {
            rejected.push({ key: cand.key, value: cand.value, code: coerced.code, message: coerced.message });
            continue;
        }
        const shouldApplyNow = Boolean((input.confirmImmediately || cand.forceConfirmImmediately) &&
            policy === 'extractable' &&
            (0, slicer_1.classifyFieldRisk)(item) !== 'CRITICAL');
        const prevVal = field.value;
        const displayValue = formatDisplayForIntake(item, coerced.value, record.locale);
        if (shouldApplyNow) {
            try {
                core.setControlData(cand.key, coerced.value);
                session.touchedKeys.add(cand.key);
                session.pendingMap.delete(cand.key);
                applied.push({
                    key: cand.key,
                    label: item.label || cand.key,
                    value: coerced.value,
                    displayValue,
                    previousValue: (0, slicer_1.isEmptyFieldValue)(prevVal) ? null : prevVal,
                });
                nextLog.push({
                    key: cand.key,
                    value: coerced.value,
                    sourceSummary: cand.sourceSummary,
                    reason: cand.reason,
                    confirmed: true,
                    appliedAt: now,
                });
            }
            catch (err) {
                rejected.push({
                    key: cand.key,
                    value: coerced.value,
                    code: 'VALIDATION_FAILED',
                    message: err?.message || `字段「${item.label || cand.key}」写入校验失败。`,
                });
            }
        }
        else {
            const proposal = {
                key: cand.key,
                label: item.label || cand.key,
                value: coerced.value,
                displayValue,
                previousValue: (0, slicer_1.isEmptyFieldValue)(prevVal) ? null : prevVal,
                risk: (0, slicer_1.classifyFieldRisk)(item),
                reason: 'EXTERNAL_ENRICHMENT',
                sourceSummary: cand.sourceSummary,
                explanation: cand.reason,
            };
            session.pendingMap.set(cand.key, proposal);
            proposed.push(proposal);
            nextLog.push({
                key: cand.key,
                value: coerced.value,
                sourceSummary: cand.sourceSummary,
                reason: cand.reason,
                confirmed: false,
                appliedAt: now,
            });
        }
    }
    session.revision += 1;
    const saved = snapshotRecordFromRuntime(record, core, session, {
        enrichmentLog: nextLog.slice(-100),
    });
    writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved);
    const plan = session.getFillPlan();
    const readiness = session.inspectReadiness();
    const handoffRecommended = readiness.missingRequired.length === 0 &&
        readiness.pendingConfirmations.length === 0 &&
        readiness.invalidFields.length === 0 &&
        readiness.manualOnlyPending.length > 0;
    return {
        status: 'enriched',
        sessionId: record.sessionId,
        sessionStatus: saved.status,
        revision: saved.revision,
        applied,
        proposed,
        pendingConfirm: session.getPendingProposals(),
        rejected,
        enrichmentLog: saved.enrichmentLog || [],
        readiness,
        plan,
        cognitive: buildCognitiveBridgeMeta(saved, core, session),
        nextQuestionForUser: buildAgentQuestion(plan, readiness, record.locale),
        handoffRecommended,
    };
}
/**
 * 6) form_intake_handoff — CIP 2.0 最小权限多人协作移交（ScopedHandoffGrant）：
 * - create：签发仅暴露指定非主权字段的协作授权码（自动剥离协议/签名）；
 * - get：返回物理隐私隔离的协作者视图（绝不泄露主会话其他字段或 PII）；
 * - submit：仅写入白名单内字段，越权篡改字段记入 rejectedKeys 并回流主会话；
 * - revoke：撤销未完成的协作授权码。
 */
async function intakeHandoff(input) {
    const record = loadPersistedRecord(input.sessionId, input.dataDir);
    const { core, session } = await hydrateRuntime(record, NOOP_ADAPTER);
    const itemsByKey = new Map((0, slicer_1.collectSchemaItems)(record.schema).map((i) => [i.key, i]));
    const handoffs = [...(record.handoffs || [])];
    const buildScopedView = (grant) => {
        const fields = [];
        for (const k of grant.allowedKeys) {
            const item = itemsByKey.get(k);
            if (!item)
                continue;
            const cur = core.fields[k]?.value;
            fields.push({
                key: item.key,
                label: item.label || item.key,
                type: item.type,
                required: Boolean(item.required),
                placeholder: item.placeholder,
                options: (0, slicer_1.extractStaticOptions)(item) || null,
                props: item.props ? { ...item.props } : undefined,
                currentValue: (0, slicer_1.isEmptyFieldValue)(cur) ? undefined : cur,
            });
        }
        return {
            grant,
            formTitle: record.schema.title || '',
            fields,
        };
    };
    if (input.action === 'create') {
        if (record.status === 'finalized') {
            throw Object.assign(new Error('该 Intake 会话已完成最终提交，无法签发协作移交。'), { code: 'INVALID_STATE' });
        }
        const requested = Array.isArray(input.allowedKeys) ? input.allowedKeys : [];
        const allowedKeys = [];
        const strippedForbiddenKeys = [];
        for (const rawKey of requested) {
            const k = String(rawKey || '').trim();
            if (!k || allowedKeys.includes(k))
                continue;
            const item = itemsByKey.get(k);
            if (!item)
                continue;
            if ((0, slicer_1.classifyFieldPolicy)(item) === 'forbidden') {
                strippedForbiddenKeys.push(k);
                continue;
            }
            allowedKeys.push(k);
        }
        if (allowedKeys.length === 0) {
            throw Object.assign(new Error('未提供可委派的非主权字段（协议与签名等主权红线字段不可转交）。'), {
                code: 'INVALID_ARGUMENT',
            });
        }
        const nowMs = Date.now();
        const ttlMs = Math.max(5, Number(input.ttlMinutes || 1440)) * 60 * 1000;
        const grant = {
            grantId: `hnd_${nowMs.toString(36)}_${node_crypto_1.default.randomBytes(3).toString('hex')}`,
            sessionId: record.sessionId,
            allowedKeys,
            assigneeHint: input.assigneeHint ? String(input.assigneeHint).trim() : undefined,
            note: input.note ? String(input.note).trim() : undefined,
            createdBy: 'initiator',
            createdAt: new Date(nowMs).toISOString(),
            expiresAt: new Date(nowMs + ttlMs).toISOString(),
            status: 'open',
        };
        handoffs.push(grant);
        const saved = snapshotRecordFromRuntime(record, core, session, { handoffs });
        writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved);
        return {
            status: 'created',
            sessionId: record.sessionId,
            grant,
            strippedForbiddenKeys,
            view: buildScopedView(grant),
            cognitive: buildCognitiveBridgeMeta(saved, core, session),
        };
    }
    const grantId = String(input.grantId || '').trim();
    const idx = handoffs.findIndex((g) => g.grantId === grantId);
    if (idx === -1) {
        throw Object.assign(new Error(`未找到协作授权码：${grantId}`), { code: 'NOT_FOUND' });
    }
    const grant = handoffs[idx];
    if (input.action === 'get') {
        return {
            status: 'fetched',
            sessionId: record.sessionId,
            view: buildScopedView(grant),
        };
    }
    if (input.action === 'revoke') {
        const revoked = { ...grant, status: 'revoked' };
        handoffs[idx] = revoked;
        const saved = snapshotRecordFromRuntime(record, core, session, { handoffs });
        writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved);
        return {
            status: 'revoked',
            sessionId: record.sessionId,
            grant: revoked,
            cognitive: buildCognitiveBridgeMeta(saved, core, session),
        };
    }
    if (input.action === 'submit') {
        if (record.status === 'finalized') {
            throw Object.assign(new Error('该 Intake 会话已完成最终提交，不可再接收协作补填。'), { code: 'INVALID_STATE' });
        }
        if (grant.status !== 'open') {
            return {
                status: 'rejected',
                ok: false,
                sessionId: record.sessionId,
                reason: grant.status === 'completed' ? '该协作链接已完成补填，不可重复提交。' : '该协作链接已被撤销。',
                grant,
                appliedKeys: [],
                rejectedKeys: Object.keys(input.values || {}),
            };
        }
        if (Date.parse(grant.expiresAt) < Date.now()) {
            return {
                status: 'rejected',
                ok: false,
                sessionId: record.sessionId,
                reason: '该协作链接已过期。',
                grant,
                appliedKeys: [],
                rejectedKeys: Object.keys(input.values || {}),
            };
        }
        const allowedSet = new Set(grant.allowedKeys);
        const values = input.values && typeof input.values === 'object' ? input.values : {};
        const appliedKeys = [];
        const rejectedKeys = [];
        const actor = String(input.actorLabel || grant.assigneeHint || '协作者').trim();
        // 两趟落位（兼容条件联动字段），严格拒绝白名单外任何越权字段
        const validEntries = [];
        for (const [k, rawVal] of Object.entries(values)) {
            if (!allowedSet.has(k)) {
                rejectedKeys.push(k);
                continue;
            }
            const item = itemsByKey.get(k);
            if (!item || (0, slicer_1.classifyFieldPolicy)(item) === 'forbidden') {
                rejectedKeys.push(k);
                continue;
            }
            const coerced = coerceValueForIntake(item, rawVal);
            if (!coerced.ok) {
                rejectedKeys.push(k);
                continue;
            }
            validEntries.push([k, coerced.value]);
        }
        for (let pass = 0; pass < 2; pass++) {
            for (const [k, val] of validEntries) {
                if (appliedKeys.includes(k))
                    continue;
                const f = core.fields[k];
                if (f && (pass === 0 || f.visible !== false)) {
                    try {
                        core.setControlData(k, val);
                        session.touchedKeys.add(k);
                        session.pendingMap.delete(k);
                        appliedKeys.push(k);
                    }
                    catch {
                        if (pass === 1)
                            rejectedKeys.push(k);
                    }
                }
            }
        }
        const now = new Date().toISOString();
        const completedGrant = {
            ...grant,
            status: 'completed',
            completedBy: actor,
            completedAt: now,
            submittedKeys: appliedKeys,
        };
        handoffs[idx] = completedGrant;
        session.revision += 1;
        const nextLog = [
            ...(record.enrichmentLog || []),
            ...appliedKeys.map((k) => ({
                key: k,
                value: core.fields[k]?.value,
                sourceSummary: `协作补填（${actor}）`,
                reason: `由受限协作授权 ${grant.grantId} 回流`,
                confirmed: true,
                appliedAt: now,
            })),
        ].slice(-100);
        const saved = snapshotRecordFromRuntime(record, core, session, { handoffs, enrichmentLog: nextLog });
        writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved);
        const plan = session.getFillPlan();
        const readiness = session.inspectReadiness();
        const handoffRecommended = readiness.missingRequired.length === 0 &&
            readiness.pendingConfirmations.length === 0 &&
            readiness.invalidFields.length === 0 &&
            readiness.manualOnlyPending.length > 0;
        return {
            status: 'submitted',
            ok: true,
            sessionId: record.sessionId,
            sessionStatus: saved.status,
            revision: saved.revision,
            grant: completedGrant,
            appliedKeys,
            rejectedKeys,
            readiness,
            plan,
            cognitive: buildCognitiveBridgeMeta(saved, core, session),
            nextQuestionForUser: buildAgentQuestion(plan, readiness, record.locale),
            handoffRecommended,
        };
    }
    throw Object.assign(new Error(`不支持的 handoff action：${String(input.action)}`), {
        code: 'INVALID_ARGUMENT',
    });
}
/**
 * 5) form_intake_finalize — 终局确定性门禁校验，全部通过后封箱产出标准 SubmissionEnvelope。
 */
async function intakeFinalize(input) {
    const record = loadPersistedRecord(input.sessionId, input.dataDir);
    const { core, session } = await hydrateRuntime(record, NOOP_ADAPTER);
    if (input.manualValues && typeof input.manualValues === 'object') {
        for (const [k, v] of Object.entries(input.manualValues)) {
            if (core.fields[k]) {
                session.manualEdit(k, v);
            }
        }
    }
    const readiness = session.inspectReadiness();
    const coreOk = core.validateAll();
    if (!readiness.complete || !coreOk) {
        const savedPartial = snapshotRecordFromRuntime(record, core, session);
        writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), savedPartial);
        return {
            status: 'blocked',
            sessionId: record.sessionId,
            sessionStatus: savedPartial.status,
            reason: readiness.nextPrompt,
            readiness,
            nextQuestionForUser: buildAgentQuestion(session.getFillPlan(), readiness, record.locale),
        };
    }
    const data = core.collectFormData({ skipVerify: true });
    const submissionId = `sub_${Date.now().toString(36)}_${node_crypto_1.default.randomBytes(3).toString('hex')}`;
    const finalSubmission = {
        submissionId,
        submittedAt: new Date().toISOString(),
        storageKey: record.schema.storageKey || '',
        schemaVersion: record.schema.version || '1.0.0',
        data,
    };
    const plan = session.getFillPlan();
    let persistedFinalSubmission = finalSubmission;
    let persistedValuesOverride;
    if (!input.persistRawSubmission) {
        const piiMasks = new Map();
        for (const f of plan.crystallizedFields) {
            if (f.isPii && f.maskedDisplayValue)
                piiMasks.set(f.key, f.maskedDisplayValue);
        }
        const maskedData = { ...data };
        for (const [k, masked] of piiMasks.entries()) {
            if (k in maskedData)
                maskedData[k] = masked;
        }
        persistedFinalSubmission = { ...finalSubmission, data: maskedData };
        persistedValuesOverride = { ...record.values };
        for (const k of Object.keys(core.fields)) {
            const cur = core.fields[k]?.value;
            if (cur !== undefined && cur !== '' && cur !== null) {
                persistedValuesOverride[k] = piiMasks.has(k) ? piiMasks.get(k) : cur;
            }
        }
    }
    const saved = snapshotRecordFromRuntime(record, core, session, {
        status: 'finalized',
        finalSubmission: persistedFinalSubmission,
        rawUtterances: input.persistRawSubmission ? record.rawUtterances : [],
    });
    if (persistedValuesOverride) {
        saved.values = persistedValuesOverride;
    }
    writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved);
    return {
        status: 'finalized',
        sessionId: record.sessionId,
        sessionStatus: 'finalized',
        submission: finalSubmission,
        readableSummary: plan.crystallizedFields.map((f) => ({
            key: f.key,
            label: f.label,
            displayValue: f.isPii ? f.maskedDisplayValue : f.displayValue,
        })),
    };
}
function loadIntakeRecordRaw(sessionId, dataDir) {
    return loadPersistedRecord(sessionId, dataDir);
}
function saveIntakeRecordRaw(record, dataDir) {
    writeJsonAtomic(sessionFilePath(record.sessionId, dataDir), record);
}
