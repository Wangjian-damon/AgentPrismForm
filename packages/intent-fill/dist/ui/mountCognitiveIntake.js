"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mountCognitiveIntake = mountCognitiveIntake;
const jsonSchemaAdapter_1 = require("../jsonSchemaAdapter");
const providers_1 = require("../providers");
const focusDeck_1 = require("./focusDeck");
const icons_1 = require("./icons");
const interaction_1 = require("./interaction");
const localTransport_1 = require("./localTransport");
const localVault_1 = require("./localVault");
const proseComposer_1 = require("./proseComposer");
const surfaceCatalog_1 = require("./surfaceCatalog");
const styles_1 = require("./styles");
const theme_1 = require("./theme");
function esc(s) {
    return String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
/**
 * 零框架依赖可嵌入 CIP 2.0 认知信息搜集工作台（桌面 + 移动 H5 双态 + 受限协作接棒视图）。
 * 可直接挂载至任意 React / Vue / 原生 HTML / 手机 WebView DOM 容器。
 */
function mountCognitiveIntake(container, options) {
    (0, styles_1.ensureCipStyles)(container.ownerDocument);
    const initialTransport = options.transport ||
        (options.schema
            ? (0, localTransport_1.createLocalCognitiveTransport)({
                schema: options.schema,
                meta: options.sceneMeta,
                providers: options.providers,
                extractionAdapter: options.extractionAdapter,
            })
            : null);
    if (!initialTransport) {
        throw new Error('mountCognitiveIntake requires either `transport` or `schema`.');
    }
    let transport = initialTransport;
    let dynamicSchema = options.schema ? (0, jsonSchemaAdapter_1.ensureFormSchema)(options.schema) : null;
    let dynamicMeta = options.sceneMeta;
    let dynamicDataHubFormKey = options.dataHubFormKey;
    const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
    let state = null;
    let handoffView = null;
    let handoffDone = false;
    let handoffValues = {};
    let handoffError = '';
    let busyLabel = '';
    let isEnriching = false;
    let factsExpanded = false;
    let showFullPii = false;
    let editingKey = null;
    let editingZone = 'dossier';
    let microDrawerOpen = false;
    let ledgerExpanded = false;
    let recording = false;
    let voiceSlideCancel = false;
    let voiceDiscardNext = false;
    let voiceGesture = null;
    let mediaRecorder = null;
    let audioChunks = [];
    let voiceLiveText = '';
    let voiceStartAt = 0;
    let voiceLastSoundAt = 0;
    let voiceHasSound = false;
    let voiceStreamBusy = false;
    let voiceStreamSentChunks = 0;
    let voiceGotLocalStreamText = false;
    let voiceRafId = null;
    let voiceClockTimer = null;
    let voiceStreamTimer = null;
    let voiceAudioCtx = null;
    let voiceAnalyser = null;
    let voiceSpeechRec = null;
    const createIdlePipeline = () => ({
        active: false,
        fromVoice: false,
        transcript: '',
        asrState: 'idle',
        asrMs: null,
        ingestState: 'idle',
        ingestMs: null,
        enrichState: 'idle',
        enrichMs: null,
        activeStepStartedAt: 0,
    });
    let pipeline = createIdlePipeline();
    let pipelineTickTimer = null;
    let lastTimings = null;
    let smsHintCode = '';
    const dirtyInputs = new Map();
    const isEmbedded = options.chrome === 'embedded';
    const demoExtras = options.demoExtras || {};
    const effectiveVaultProvider = options.vaultProvider ||
        options.providers?.vault ||
        (options.hostProfile ? (0, providers_1.createHostProfileVaultProvider)(options.hostProfile) : null);
    let resolvedTheme = (0, theme_1.resolveIntakeTheme)(options.theme);
    let policy = (0, interaction_1.resolveInteractionConfig)(options.interaction, resolvedTheme.submitTextOverride);
    const slotRenderers = options.renderers || {};
    let forcedView = isEmbedded
        ? null
        : options.viewport === 'mobile' || options.viewport === 'desktop'
            ? options.viewport
            : params.get('view');
    const rawUiParam = options.uiMode || (!isEmbedded ? params.get('ui') : null);
    let uiExperience = rawUiParam ? (0, surfaceCatalog_1.normalizeIntakeView)(rawUiParam) : policy.defaultView;
    if (!policy.allowedViews.includes(uiExperience) && !rawUiParam) {
        uiExperience = policy.defaultView;
    }
    let selectedChapterId = null;
    let activeTrayKey = null;
    let lastUtterance = '';
    let mobileComposerMode = 'voice';
    let mobileTurns = [];
    let shouldScrollMobileStream = false;
    let snapThumbnails = [];
    let recentTouchedKeys = new Set();
    let justSettledKeys = new Set();
    let settleTimer = null;
    // Diff-gated motion tracker: ONLY animate elements that actually changed (zero re-render flicker!)
    let prevRenderMeta = {
        sceneId: '',
        mode: '',
        activeChapId: '',
        settledCount: 0,
        completedChapIds: new Set(),
        hypKeys: new Set(),
        turnCount: 0,
        sheetType: '',
        trayKey: '',
        whisperSig: '',
        composerMode: 'voice',
        recording: false,
    };
    let frameMotion = {
        welcomeJustEntered: false,
        chapterJustChanged: false,
        ratioJustIncreased: false,
        newlyCompletedChapIds: new Set(),
        newlyArrivedHypKeys: new Set(),
        newestTurnJustAdded: false,
        sheetJustOpened: false,
        trayJustOpened: false,
        whisperJustChanged: false,
        dockJustMorphed: false,
        hudJustOpened: false,
    };
    const CHECK_SVG = '<svg class="apf-check-svg" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 8.4l3.1 3.1 6.5-6.6"/></svg>';
    let activeSheet = null;
    let smartPasteSuggestion = null;
    let delegateSelectedKeys = new Set();
    let delegateRole = '协作同事';
    let delegateNote = '';
    let vaultSelection = new Map();
    let vaultApplying = false;
    let vaultSavedJustNow = 0;
    let relaySimGrantId = null;
    let relaySimView = null;
    let relaySimValues = {};
    let relaySimBusy = false;
    const activeHandoffId = options.handoffId || params.get('handoff') || '';
    // Build host DOM skeleton inside container
    container.innerHTML = '';
    const host = document.createElement('div');
    host.className = 'apf-cip-host';
    host.innerHTML =
        '<header class="topbar"><div class="topbar-inner">' +
            '<div class="brand"><div class="brand-dot">智</div><select class="scene-select" data-el="sceneSelect" aria-label="切换表单场景"></select></div>' +
            '<div class="top-actions" data-el="topActions"></div>' +
            '</div></header>' +
            '<main class="stage" data-el="app"></main>' +
            '<div data-el="ambientHost"></div>' +
            '<div data-el="modalHost"></div>' +
            '<div class="toast" data-el="toast"></div>' +
            '<input type="file" accept="image/*,.pdf" multiple class="hidden" data-el="fileInput" />';
    container.appendChild(host);
    function applyThemeToHost(theme) {
        resolvedTheme = theme;
        (0, theme_1.applyThemeVarsToElement)(host, theme);
        host.classList.toggle('theme-dark', theme.isDark);
        host.classList.toggle('density-compact', theme.density === 'compact');
        host.dataset.skin = theme.skin;
        host.dataset.density = theme.density;
    }
    applyThemeToHost(resolvedTheme);
    function buildProseDoc(st, selectedKey = activeTrayKey) {
        return (0, proseComposer_1.buildLivingProseDocument)(st, {
            selectedKey,
            recentTouchedKeys,
            customTemplates: policy.proseTemplates,
        });
    }
    function getSubmitCta(st) {
        return policy.copy.submitCta || resolvedTheme.submitTextOverride || st.scene.submitCta;
    }
    function triggerHaptic(ms = 8) {
        try {
            if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
                return;
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function')
                navigator.vibrate(ms);
        }
        catch { }
    }
    function isChapterDelegatable(chap) {
        if (!chap)
            return false;
        if (chap.id === 'topic_identity' || chap.id === 'topic_reach')
            return false;
        return true;
    }
    function looksLikeMultiFieldPaste(raw) {
        const t = raw.trim();
        if (t.length < 14)
            return false;
        let cues = 0;
        if (/1[3-9]\d{9}/.test(t))
            cues++;
        if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(t))
            cues++;
        if (/(省|市|区|县|街道|路|号|小区|大厦|新城|公寓)/.test(t))
            cues++;
        if (/[，,\n;；]/.test(t) || /[:：]/.test(t))
            cues++;
        if (/\s+/.test(t) && t.split(/\s+/).length >= 3)
            cues++;
        return cues >= 2;
    }
    function areSovereignFieldsComplete(st) {
        if (!st)
            return false;
        for (const sf of st.sovereignFields || []) {
            if (!sf.required)
                continue;
            if (sf.type === 'agreement') {
                if (!(sf.value === true || sf.value === 1 || sf.value === '1'))
                    return false;
            }
            else if (sf.type === 'signature') {
                if (!(typeof sf.value === 'string' && sf.value.startsWith('data:image')))
                    return false;
            }
            else if (!sf.value) {
                return false;
            }
        }
        return true;
    }
    const $el = (name) => host.querySelector(`[data-el="${name}"]`);
    let toastTimer = null;
    function showToast(msg) {
        const el = $el('toast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
    }
    function isNativeMobile() {
        return typeof window !== 'undefined' && window.innerWidth <= 760;
    }
    function isMobileUi() {
        return isNativeMobile() || forcedView === 'mobile';
    }
    function setViewportMode(mode) {
        forcedView = mode;
        activeSheet = null;
        editingKey = null;
        render();
    }
    function buildHandoffUrl(grantId) {
        const base = options.handoffBaseUrl ||
            (typeof location !== 'undefined' ? `${location.origin}${location.pathname}` : '/');
        const sep = base.includes('?') ? '&' : '?';
        return `${base}${sep}handoff=${encodeURIComponent(grantId)}`;
    }
    function snapshotFieldStates(st) {
        const snap = new Map();
        if (!st)
            return snap;
        for (const grp of st.allGroups || []) {
            for (const f of grp.fields || []) {
                snap.set(f.key, `${f.tier}|${f.displayValue || ''}|${String(f.value ?? '')}|${f.claimReason || ''}`);
            }
        }
        return snap;
    }
    function captureStateDiff(prevSnap, nextState, opts = {}) {
        if (!nextState)
            return;
        const changed = new Set();
        for (const grp of nextState.allGroups || []) {
            for (const f of grp.fields || []) {
                const sig = `${f.tier}|${f.displayValue || ''}|${String(f.value ?? '')}|${f.claimReason || ''}`;
                if (prevSnap.get(f.key) !== sig && (f.tier !== 'empty' || Boolean(f.claimReason))) {
                    changed.add(f.key);
                }
            }
        }
        if (changed.size > 0) {
            recentTouchedKeys = new Set([...recentTouchedKeys, ...changed]);
            justSettledKeys = new Set([...justSettledKeys, ...changed]);
            clearTimeout(settleTimer);
            settleTimer = setTimeout(() => {
                justSettledKeys = new Set();
            }, 1700);
            if (opts.resetChapter)
                selectedChapterId = null;
        }
    }
    function isProseActive() {
        if (activeHandoffId || !state || state.forceAllFieldsView)
            return false;
        if (uiExperience === 'prose')
            return true;
        if (state.scene.category !== 'evidence')
            return false;
        if (!policy.allowedViews.includes('prose'))
            return false;
        // 终审签字态或已落款态自动切入暖纸「言笺」人话核对视图（可通过 interaction.autoProseOnReady 关闭）
        if (policy.autoProseOnReady && uiExperience === 'flow' && (state.directive.mode === 'sovereign_signoff' || Boolean(state.finalized)))
            return true;
        return false;
    }
    function isFlowActive() {
        return Boolean(uiExperience === 'flow' &&
            !activeHandoffId &&
            state &&
            !state.forceAllFieldsView &&
            state.scene.category === 'evidence' &&
            !isProseActive());
    }
    async function triggerDemoSnapCard() {
        if (!state || !demoExtras.enableDemoSnapCard)
            return;
        const isEnterprise = state.scene.id === 'saas' || state.scene.id === 'expense';
        const canvas = document.createElement('canvas');
        canvas.width = 760;
        canvas.height = 440;
        const ctx = canvas.getContext('2d');
        if (!ctx)
            return;
        ctx.fillStyle = '#fdfbf6';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#181613';
        ctx.fillRect(0, 0, canvas.width, 16);
        ctx.strokeStyle = '#d6cfc2';
        ctx.lineWidth = 4;
        ctx.strokeRect(24, 34, canvas.width - 48, canvas.height - 58);
        ctx.fillStyle = '#181613';
        const bboxes = {};
        if (isEnterprise) {
            ctx.font = 'bold 34px "PingFang SC", sans-serif';
            ctx.fillText('星河智造科技有限公司', 54, 108);
            ctx.font = '24px "PingFang SC", sans-serif';
            ctx.fillStyle = '#3f3f46';
            ctx.fillText('统一社会信用代码：91440300MA5F00000X', 54, 168);
            ctx.fillText('法定代表人：林小禾    联系人手机：13800138000', 54, 224);
            ctx.fillText('注册地址：广东省深圳市南山区高新南一道88号', 54, 280);
            ctx.fillText('企业邮箱：ops@xinghe.example.test', 54, 336);
            bboxes.company_name = [0.06, 0.16, 0.62, 0.12];
            bboxes.credit_code = [0.06, 0.31, 0.84, 0.1];
            bboxes.legal_rep = [0.06, 0.44, 0.38, 0.1];
            bboxes.mobile = [0.46, 0.44, 0.46, 0.1];
        }
        else {
            ctx.font = 'bold 40px "PingFang SC", sans-serif';
            ctx.fillText('林小禾', 54, 108);
            ctx.font = '24px "PingFang SC", sans-serif';
            ctx.fillStyle = '#52525b';
            ctx.fillText('资深研发工程师 · 腾讯科技（深圳）有限公司', 54, 156);
            ctx.fillStyle = '#181613';
            ctx.font = '600 26px "PingFang SC", sans-serif';
            ctx.fillText('手机：13800138000', 54, 224);
            ctx.fillText('邮箱：linxiaohe@example.test', 54, 276);
            ctx.fillText('常住地址：广东省珠海市香洲区华发新城', 54, 328);
            ctx.fillText('入职年份：2021', 54, 380);
            bboxes.full_name = [0.06, 0.15, 0.28, 0.13];
            bboxes.company = [0.06, 0.29, 0.86, 0.1];
            bboxes.mobile = [0.06, 0.44, 0.56, 0.11];
            bboxes.email = [0.06, 0.56, 0.72, 0.11];
            bboxes.address = [0.06, 0.68, 0.86, 0.11];
            bboxes.work_start_time = [0.06, 0.8, 0.4, 0.11];
        }
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (!blob)
            return;
        const fileName = isEnterprise ? '模拟营业执照.png' : '林小禾-名片.png';
        const file = new File([blob], fileName, { type: 'image/png' });
        await ingestFiles([file], bboxes);
    }
    async function startScene(sceneId) {
        busyLabel = '';
        isEnriching = false;
        factsExpanded = false;
        editingKey = null;
        microDrawerOpen = false;
        ledgerExpanded = false;
        smsHintCode = '';
        activeSheet = null;
        smartPasteSuggestion = null;
        selectedChapterId = null;
        activeTrayKey = null;
        vaultSelection = new Map();
        vaultApplying = false;
        vaultSavedJustNow = 0;
        relaySimGrantId = null;
        relaySimView = null;
        relaySimValues = {};
        relaySimBusy = false;
        lastUtterance = '';
        mobileTurns = [];
        snapThumbnails = [];
        if (recording)
            stopVoiceRecord(true);
        shouldScrollMobileStream = false;
        recentTouchedKeys = new Set();
        justSettledKeys = new Set();
        prevRenderMeta = {
            sceneId: '',
            mode: '',
            activeChapId: '',
            settledCount: 0,
            completedChapIds: new Set(),
            hypKeys: new Set(),
            turnCount: 0,
            sheetType: '',
            trayKey: '',
            whisperSig: '',
            composerMode: mobileComposerMode,
            recording: false,
        };
        lastTimings = null;
        pipeline = createIdlePipeline();
        stopPipelineTicker();
        dirtyInputs.clear();
        if (dynamicSchema && transport.startSchema) {
            state = await transport.startSchema({
                schema: dynamicSchema,
                meta: dynamicMeta,
                dataHubFormKey: dynamicDataHubFormKey,
            });
        }
        else {
            state = await transport.start(sceneId);
        }
        render();
    }
    async function loadDynamicSchema(rawNextSchema, meta, dataHubFormKey) {
        const nextSchema = (0, jsonSchemaAdapter_1.ensureFormSchema)(rawNextSchema);
        dynamicSchema = nextSchema;
        dynamicMeta = meta;
        dynamicDataHubFormKey = dataHubFormKey;
        if (!transport.startSchema) {
            transport = (0, localTransport_1.createLocalCognitiveTransport)({
                schema: nextSchema,
                meta,
                providers: options.providers,
                extractionAdapter: options.extractionAdapter,
            });
        }
        await startScene(meta?.id || nextSchema.storageKey || 'dynamic_schema');
    }
    async function refreshState() {
        if (!state || !transport.refresh)
            return;
        try {
            state = await transport.refresh(state.sessionId);
            render();
        }
        catch {
            // ignore transient refresh failure
        }
    }
    async function loadHandoff(grantId) {
        if (!transport.getHandoff) {
            handoffError = '当前嵌入模式未配置协作接棒服务';
            render();
            return;
        }
        try {
            const res = await transport.getHandoff(grantId);
            handoffView = res.view;
            handoffDone = res.view.grant.status === 'completed';
            handoffValues = {};
            for (const f of res.view.fields) {
                if (f.currentValue !== undefined)
                    handoffValues[f.key] = f.currentValue;
            }
            handoffError = '';
        }
        catch (e) {
            handoffError = e?.message || '协作链接无效或已过期';
        }
        render();
    }
    async function flushDirtyInputs() {
        if (dirtyInputs.size === 0 || !state)
            return;
        const entries = [...dirtyInputs.entries()];
        dirtyInputs.clear();
        for (const [k, v] of entries) {
            state = await transport.edit(state.sessionId, k, v);
        }
    }
    function formatClock(ms) {
        const totalSec = Math.max(0, Math.floor(ms / 1000));
        const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
        const ss = String(totalSec % 60).padStart(2, '0');
        return `${mm}:${ss}`;
    }
    function formatSec(ms) {
        return `${Math.max(0.1, ms / 1000).toFixed(1)}s`;
    }
    function stopPipelineTicker() {
        if (pipelineTickTimer) {
            clearInterval(pipelineTickTimer);
            pipelineTickTimer = null;
        }
    }
    function startPipelineTicker() {
        stopPipelineTicker();
        pipelineTickTimer = setInterval(() => {
            if (!pipeline.active)
                return stopPipelineTicker();
            const el = host.querySelector('[data-el="pipeActiveTime"]');
            if (el && pipeline.activeStepStartedAt > 0) {
                el.textContent = formatSec(Date.now() - pipeline.activeStepStartedAt);
            }
        }, 100);
    }
    function syncLiveVoiceTextDom() {
        const nodes = host.querySelectorAll('[data-el="voiceLiveText"]');
        nodes.forEach((node) => {
            if (voiceLiveText) {
                node.classList.remove('placeholder', 'empty');
                node.innerHTML = `${esc(voiceLiveText)}<span class="live-caret"></span>`;
            }
            else {
                node.classList.add(node.classList.contains('m-voice-hud-live') ? 'empty' : 'placeholder');
                node.innerHTML = '请直接自然说话，识别文字会实时显示在这里…<span class="live-caret"></span>';
            }
        });
    }
    function renderVoiceCapsuleHtml() {
        if (!recording)
            return '';
        const bars = Array.from({ length: 14 }, () => '<i></i>').join('');
        const silentTooLong = Date.now() - voiceLastSoundAt > 2800 && !voiceLiveText;
        const statusText = silentTooLong ? '未检测到人声，请靠近麦克风' : voiceLiveText ? '正在实时转写…' : '正在聆听…';
        return ('<div class="voice-capsule" data-el="voiceCapsule">' +
            '<div class="voice-capsule-head">' +
            '<div class="voice-capsule-left">' +
            '<span class="live-dot"></span>' +
            `<span class="live-clock" data-el="voiceClock">${formatClock(Date.now() - voiceStartAt)}</span>` +
            `<span class="live-wave" data-el="voiceWave">${bars}</span>` +
            `<span class="live-status-tag${silentTooLong ? ' warn' : ''}" data-el="voiceStatusTag">${statusText}</span>` +
            '</div>' +
            '<div class="voice-capsule-actions">' +
            '<button type="button" class="voice-cap-cancel" data-action="cancel-voice">取消</button>' +
            '<button type="button" class="voice-cap-done" data-action="finish-voice">完成并整理 ↑</button>' +
            '</div></div>' +
            `<div class="live-transcript${voiceLiveText ? '' : ' placeholder'}" data-el="voiceLiveText">` +
            (voiceLiveText
                ? `${esc(voiceLiveText)}<span class="live-caret"></span>`
                : '请直接自然说话，识别文字会实时显示在这里…<span class="live-caret"></span>') +
            '</div></div>');
    }
    function renderPipelineStripHtml() {
        if (!pipeline.active) {
            return busyLabel ? `<div class="busy-overlay"><span class="spinner"></span>${esc(busyLabel)}</div>` : '';
        }
        const elapsedNow = pipeline.activeStepStartedAt ? formatSec(Date.now() - pipeline.activeStepStartedAt) : '0.1s';
        const stepHtml = (label, st, ms) => {
            if (st === 'done') {
                return `<span class="pipe-step done">✓ ${label}${ms !== null ? ` ${formatSec(ms)}` : ''}</span>`;
            }
            if (st === 'running') {
                return `<span class="pipe-step active"><span class="spinner" style="width:11px;height:11px;border-width:1.8px;"></span>${label} <span data-el="pipeActiveTime">${elapsedNow}</span></span>`;
            }
            return `<span class="pipe-step">○ ${label}</span>`;
        };
        const isEn = isEnglishScene(state);
        const parts = [];
        if (pipeline.fromVoice) {
            parts.push(stepHtml(isEn ? 'ASR' : '语音转写', pipeline.asrState, pipeline.asrMs));
            parts.push('<span class="pipe-arrow">→</span>');
        }
        parts.push(stepHtml(isEn ? 'Wave 0/1 Extract' : '分波抽取', pipeline.ingestState, pipeline.ingestMs));
        if (pipeline.enrichState !== 'idle') {
            parts.push('<span class="pipe-arrow">→</span>');
            parts.push(stepHtml(isEn ? 'Enrich' : '关联补全', pipeline.enrichState, pipeline.enrichMs));
        }
        return ('<div class="pipeline-strip" data-el="pipelineStrip">' +
            `<div class="pipeline-steps">${parts.join('')}</div>` +
            (pipeline.transcript
                ? `<div class="pipe-quote">“${esc(pipeline.transcript.slice(0, 120))}${pipeline.transcript.length > 120 ? '…' : ''}”</div>`
                : '') +
            '</div>');
    }
    function renderTimingReceiptHtml() {
        if (!lastTimings || pipeline.active || recording)
            return '';
        const segs = [];
        if (typeof lastTimings.asrMs === 'number')
            segs.push(`语音 <strong>${formatSec(lastTimings.asrMs)}</strong>`);
        if (typeof lastTimings.ingestMs === 'number')
            segs.push(`整理 <strong>${formatSec(lastTimings.ingestMs)}</strong>`);
        if (typeof lastTimings.enrichMs === 'number')
            segs.push(`补全 <strong>${formatSec(lastTimings.enrichMs)}</strong>`);
        if (segs.length === 0)
            return '';
        return `<span class="timing-receipt" data-el="timingReceipt">⚡ ${segs.join(' · ')}</span>`;
    }
    async function triggerWave2Enrichment() {
        if (!state || !state.directive?.enrichmentRequests?.length)
            return;
        isEnriching = true;
        const t0 = Date.now();
        const prevSnap = snapshotFieldStates(state);
        if (pipeline.active) {
            pipeline.enrichState = 'running';
            pipeline.activeStepStartedAt = t0;
            startPipelineTicker();
        }
        render();
        try {
            state = await transport.enrich(state.sessionId);
            captureStateDiff(prevSnap, state, { resetChapter: true });
            const ms = state.timings?.enrichMs ?? Date.now() - t0;
            lastTimings = { ...(lastTimings || {}), enrichMs: ms };
            if (pipeline.active) {
                pipeline.enrichState = 'done';
                pipeline.enrichMs = ms;
            }
        }
        catch {
            // fail-open silently
        }
        finally {
            isEnriching = false;
            pipeline = createIdlePipeline();
            stopPipelineTicker();
            render();
        }
    }
    async function ingestText(text, summary, opts = {}) {
        const clean = String(text || '').trim();
        if (!clean || !state)
            return;
        const t0 = Date.now();
        const baseSnap = snapshotFieldStates(state);
        lastUtterance = clean;
        mobileTurns.push({ kind: 'user', text: clean });
        if (mobileTurns.length > 8)
            mobileTurns = mobileTurns.slice(-8);
        shouldScrollMobileStream = true;
        recentTouchedKeys = new Set();
        selectedChapterId = null;
        busyLabel = '正在整理你提供的信息并推演关联项…';
        pipeline = {
            active: true,
            fromVoice: Boolean(opts.fromVoice),
            transcript: clean,
            asrState: opts.fromVoice ? 'done' : 'idle',
            asrMs: typeof opts.asrMs === 'number' ? opts.asrMs : null,
            ingestState: 'running',
            ingestMs: null,
            enrichState: 'idle',
            enrichMs: null,
            activeStepStartedAt: t0,
        };
        startPipelineTicker();
        render();
        // 优先使用流式 NDJSON 通道：Wave 0 (~15ms) 立即点亮首屏卡片 -> Wave 1 逐字段流式补齐 -> Wave 2 顺接补全
        if (transport.ingestStream) {
            let streamHandledWave2 = false;
            try {
                await transport.ingestStream({
                    sessionId: state.sessionId,
                    kind: 'utterance',
                    text: clean,
                    summary: summary || '口述/文本',
                }, (frame) => {
                    if (frame.state) {
                        const prevFrameSnap = snapshotFieldStates(state);
                        state = frame.state;
                        captureStateDiff(prevFrameSnap, state, { resetChapter: true });
                        captureStateDiff(baseSnap, state, { resetChapter: false });
                    }
                    options.onProgressFrame?.(frame);
                    if (frame.stage === 'wave0') {
                        microDrawerOpen = false;
                        busyLabel = '';
                        render();
                    }
                    else if (frame.stage === 'llm_field') {
                        render();
                    }
                    else if (frame.stage === 'wave1') {
                        const ingestMs = frame.state?.timings?.ingestMs ?? frame.elapsedMs ?? Date.now() - t0;
                        lastTimings = {
                            ...(typeof opts.asrMs === 'number' ? { asrMs: opts.asrMs } : {}),
                            ingestMs,
                        };
                        pipeline.ingestState = 'done';
                        pipeline.ingestMs = ingestMs;
                        microDrawerOpen = false;
                        if (state?.directive?.enrichmentRequests?.length) {
                            isEnriching = true;
                            pipeline.enrichState = 'running';
                            pipeline.activeStepStartedAt = Date.now();
                        }
                        render();
                    }
                    else if (frame.stage === 'wave2') {
                        streamHandledWave2 = true;
                        isEnriching = false;
                        const enrichMs = frame.state?.timings?.enrichMs ?? frame.elapsedMs ?? 0;
                        lastTimings = { ...(lastTimings || {}), enrichMs };
                        pipeline.enrichState = 'done';
                        pipeline.enrichMs = enrichMs;
                        render();
                    }
                });
            }
            catch (e) {
                showToast(e?.message || '整理失败');
            }
            finally {
                busyLabel = '';
                isEnriching = false;
                pipeline = createIdlePipeline();
                stopPipelineTicker();
                render();
            }
            if (!streamHandledWave2 && state?.directive?.enrichmentRequests?.length) {
                triggerWave2Enrichment();
            }
            return;
        }
        let hasWave2 = false;
        try {
            state = await transport.ingest({
                sessionId: state.sessionId,
                kind: 'utterance',
                text: clean,
                summary: summary || '口述/文本',
            });
            captureStateDiff(baseSnap, state, { resetChapter: true });
            const ingestMs = state.timings?.ingestMs ?? Date.now() - t0;
            lastTimings = {
                ...(typeof opts.asrMs === 'number' ? { asrMs: opts.asrMs } : {}),
                ingestMs,
            };
            pipeline.ingestState = 'done';
            pipeline.ingestMs = ingestMs;
            microDrawerOpen = false;
            hasWave2 = Boolean(state?.directive?.enrichmentRequests?.length);
            if (hasWave2) {
                pipeline.enrichState = 'running';
                pipeline.activeStepStartedAt = Date.now();
            }
        }
        catch (e) {
            showToast(e?.message || '整理失败');
            pipeline = createIdlePipeline();
            stopPipelineTicker();
        }
        finally {
            busyLabel = '';
            if (!hasWave2) {
                pipeline = createIdlePipeline();
                stopPipelineTicker();
            }
            render();
        }
        if (hasWave2) {
            triggerWave2Enrichment();
        }
    }
    function readFileAsDataUrl(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('读取图片失败'));
            reader.readAsDataURL(file);
        });
    }
    async function ingestFiles(fileList, bboxes) {
        const files = Array.from(fileList || []).filter(Boolean);
        if (files.length === 0 || !state)
            return;
        const baseSnap = snapshotFieldStates(state);
        mobileTurns.push({
            kind: 'media',
            text: files.length > 1 ? `已上传 ${files.length} 份材料` : `${files[0]?.name || '上传图片'}`,
        });
        if (mobileTurns.length > 8)
            mobileTurns = mobileTurns.slice(-8);
        shouldScrollMobileStream = true;
        recentTouchedKeys = new Set();
        selectedChapterId = null;
        try {
            for (let idx = 0; idx < files.length; idx++) {
                const file = files[idx];
                busyLabel =
                    files.length > 1
                        ? `正在依次识别第 ${idx + 1}/${files.length} 份材料（${file.name || '图片'}）…`
                        : '正在识别图片内容并自动关联附件…';
                render();
                const dataUrl = await readFileAsDataUrl(file);
                if (dataUrl.startsWith('data:image/')) {
                    snapThumbnails.push({ name: file.name || '已拍材料.png', dataUrl, bboxes });
                    if (snapThumbnails.length > 6)
                        snapThumbnails = snapThumbnails.slice(-6);
                }
                state = await transport.ingest({
                    sessionId: state.sessionId,
                    kind: 'image',
                    imageBase64: dataUrl,
                    fileName: file.name || '上传图片.png',
                    mimeType: file.type || 'image/png',
                    summary: file.name || '上传图片',
                });
                captureStateDiff(baseSnap, state, { resetChapter: true });
                microDrawerOpen = false;
            }
            showToast(files.length > 1 ? `已批量识别 ${files.length} 份材料并自动归档` : '已识别材料并自动关联附件');
        }
        catch (e) {
            showToast(e?.message || '图片识别失败');
        }
        finally {
            busyLabel = '';
            render();
        }
        if (state?.directive?.enrichmentRequests?.length) {
            triggerWave2Enrichment();
        }
    }
    async function applyProfileRecall() {
        if (!state)
            return;
        const prevSnap = snapshotFieldStates(state);
        try {
            const res = await transport.recall(state.sessionId);
            state = res;
            captureStateDiff(prevSnap, state, { resetChapter: true });
            showToast((res.appliedCount || 0) > 0 ? `已从本机档案一键带入 ${res.appliedCount} 项` : '暂无可带入的新字段');
            render();
            if (state?.directive?.enrichmentRequests?.length)
                triggerWave2Enrichment();
        }
        catch (e) {
            showToast(e?.message || '带入失败');
        }
    }
    async function confirmHypotheses(keys) {
        if (!state)
            return;
        await flushDirtyInputs();
        const prevSnap = snapshotFieldStates(state);
        try {
            state = await transport.confirmHypotheses(state.sessionId, keys);
            captureStateDiff(prevSnap, state, { resetChapter: false });
            editingKey = null;
            activeTrayKey = null;
            render();
        }
        catch (e) {
            showToast(e?.message || '确认失败');
        }
    }
    async function rejectHypotheses(keys) {
        if (!state)
            return;
        try {
            state = await transport.rejectHypotheses(state.sessionId, keys);
            editingKey = null;
            render();
        }
        catch (e) {
            showToast(e?.message || '撤销失败');
        }
    }
    async function resolveConflict(key, value) {
        if (!state)
            return;
        const prevSnap = snapshotFieldStates(state);
        try {
            state = await transport.resolveConflict(state.sessionId, key, value);
            captureStateDiff(prevSnap, state, { resetChapter: false });
            showToast('已采纳你选定的内容');
            render();
        }
        catch (e) {
            showToast(e?.message || '裁决失败');
        }
    }
    async function editField(key, value, opts = {}) {
        if (!state)
            return;
        dirtyInputs.delete(key);
        const prevSnap = snapshotFieldStates(state);
        const wasInTray = activeTrayKey === key;
        try {
            state = await transport.edit(state.sessionId, key, value);
            captureStateDiff(prevSnap, state, { resetChapter: false });
            editingKey = null;
            if (activeSheet && activeSheet.type === 'edit' && !opts.keepSheet)
                activeSheet = null;
            if (wasInTray && !opts.keepSheet) {
                // 连续无断点手填：在「言笺」单空托盘内确认当前空后，自动丝滑切进下一空（可通过 interaction.continuousTrayAdvance 配置）
                if (opts.autoAdvanceTray && policy.continuousTrayAdvance && state.directive.mode !== 'sovereign_signoff' && !state.finalized) {
                    const doc = buildProseDoc(state, null);
                    const nextSlot = (0, proseComposer_1.findNextUnfilledSlot)(doc, state, key);
                    activeTrayKey = nextSlot ? nextSlot.key : null;
                }
                else {
                    activeTrayKey = null;
                }
            }
            render();
            if (activeTrayKey && wasInTray) {
                const nextInp = host.querySelector('[data-el="proseTray"] [data-role="text-field"]');
                if (nextInp) {
                    nextInp.focus();
                    if (typeof nextInp.setSelectionRange === 'function') {
                        const len = nextInp.value.length;
                        nextInp.setSelectionRange(len, len);
                    }
                }
            }
            if (state?.directive?.enrichmentRequests?.length && !isEnriching) {
                triggerWave2Enrichment();
            }
        }
        catch (e) {
            showToast(e?.message || '保存失败');
        }
    }
    async function toggleAllFieldsView(force) {
        if (!state)
            return;
        await flushDirtyInputs();
        state = await transport.toggleMode(state.sessionId, force);
        render();
    }
    async function finalizeForm(confirmPending = false) {
        if (!state)
            return;
        await flushDirtyInputs();
        try {
            state = await transport.finalize(state.sessionId, confirmPending);
            if (state.finalizeBlockedReason) {
                if (!isEmbedded && isMobileUi() && state.directive.mode === 'sovereign_signoff' && !areSovereignFieldsComplete(state)) {
                    activeSheet = { type: 'signoff' };
                }
                showToast(state.finalizeBlockedReason);
            }
            else {
                activeSheet = null;
                triggerHaptic(18);
                showToast(state.scene.issuedTitle);
                if (state.finalized && options.onComplete) {
                    try {
                        options.onComplete(state.finalized);
                    }
                    catch { }
                }
            }
            render();
        }
        catch (e) {
            showToast(e?.message || '提交失败');
        }
    }
    async function clearSavedProfile() {
        if (!state)
            return;
        state = await transport.clearProfile(state.sessionId);
        showToast('已清除本机语义档案');
        render();
    }
    async function createHandoffGrant() {
        if (!state || !transport.createHandoff)
            return;
        const keys = [...delegateSelectedKeys];
        if (keys.length === 0) {
            showToast('请至少勾选 1 个需要同事协助的栏位');
            return;
        }
        try {
            const res = await transport.createHandoff({
                sessionId: state.sessionId,
                allowedKeys: keys,
                assigneeHint: delegateRole.trim() || '协作同事',
                note: delegateNote.trim() || undefined,
            });
            state = res.state;
            activeSheet = null;
            showToast('已生成受限协作链接（其余隐私已自动隔离）');
            render();
        }
        catch (e) {
            showToast(e?.message || '生成协作链接失败');
        }
    }
    async function submitColleagueHandoff() {
        if (!handoffView || !transport.submitHandoff)
            return;
        try {
            const res = await transport.submitHandoff({
                grantId: handoffView.grant.grantId,
                values: handoffValues,
                actorLabel: handoffView.grant.assigneeHint || '协作同事',
            });
            if (!res.ok) {
                showToast(res.reason || '请至少填写 1 项受邀信息');
                return;
            }
            handoffDone = true;
            if (res.view)
                handoffView = res.view;
            try {
                localStorage.setItem('apf_cip_handoff_sync', JSON.stringify({ grantId: handoffView.grant.grantId, ts: Date.now() }));
            }
            catch { }
            showToast('已安全提交并回流至发起人');
            render();
        }
        catch (e) {
            showToast(e?.message || '提交失败');
        }
    }
    function getCurrentVaultSnapshot() {
        return (0, localVault_1.resolveVaultSnapshot)(effectiveVaultProvider, { allowDemoSeed: Boolean(demoExtras.enableDemoVault) });
    }
    function openVaultConsentSheet() {
        if (!state)
            return;
        const plan = (0, localVault_1.matchVaultToState)(state, getCurrentVaultSnapshot());
        if (!plan || plan.matched.length === 0) {
            showToast('当前暂无可自动预填的资料');
            return;
        }
        vaultSelection = new Map(plan.matched.map((m) => [m.fieldKey, m.selected]));
        activeTrayKey = null;
        activeSheet = { type: 'vault' };
        render();
    }
    async function applyVaultConsent() {
        if (!state || vaultApplying)
            return;
        const plan = (0, localVault_1.matchVaultToState)(state, getCurrentVaultSnapshot(), vaultSelection);
        if (!plan)
            return;
        const chosen = plan.matched.filter((m) => m.selected);
        if (chosen.length === 0) {
            showToast('请至少勾选 1 项要填入的资料');
            return;
        }
        vaultApplying = true;
        render();
        const baseSnap = snapshotFieldStates(state);
        try {
            const ordered = [...chosen].sort((a, b) => {
                if (a.fieldKey === 'work_status')
                    return -1;
                if (b.fieldKey === 'work_status')
                    return 1;
                return 0;
            });
            for (const item of ordered) {
                if (!state)
                    break;
                state = await transport.edit(state.sessionId, item.fieldKey, item.resolvedValue);
            }
            captureStateDiff(baseSnap, state, { resetChapter: true });
            activeSheet = null;
            const remain = state?.directive?.missingExceptions?.length ?? 0;
            showToast(remain > 0
                ? `已授权预填 ${ordered.length} 项，仅剩 ${remain} 项差量`
                : `已授权预填 ${ordered.length} 项，全部信息已就位`);
        }
        catch (e) {
            showToast(e?.message || '授权填入失败');
        }
        finally {
            vaultApplying = false;
            render();
        }
    }
    function saveCurrentToLocalVault() {
        if (!state)
            return;
        const count = (0, localVault_1.saveStateToVaultProvider)(state, effectiveVaultProvider);
        if (count > 0) {
            vaultSavedJustNow = count;
            showToast(`已将 ${count} 项常用资料存入本机资料袋`);
            render();
        }
        else {
            showToast('暂无可保存的基础资料');
        }
    }
    function openParagraphRelay(keys, role) {
        if (!state)
            return;
        const missingSet = new Set((state.directive.missingExceptions || []).map((m) => m.key));
        const validKeys = keys.filter((k) => missingSet.has(k));
        delegateSelectedKeys = new Set(validKeys.length > 0 ? validKeys : keys);
        delegateRole = role || '紧急联系人';
        delegateNote = '';
        activeTrayKey = null;
        activeSheet = { type: 'handoff' };
        render();
    }
    async function openRelaySimulator(grantId) {
        if (!transport.getHandoff) {
            showToast('当前环境未启用协作回流服务');
            return;
        }
        relaySimGrantId = grantId;
        relaySimView = null;
        relaySimValues = {};
        relaySimBusy = true;
        activeTrayKey = null;
        activeSheet = { type: 'relay_sim' };
        render();
        try {
            const res = await transport.getHandoff(grantId);
            relaySimView = res.view;
            for (const f of res.view.fields) {
                if (f.currentValue !== undefined)
                    relaySimValues[f.key] = f.currentValue;
            }
        }
        catch (e) {
            showToast(e?.message || '打开接力微卡失败');
            activeSheet = null;
        }
        finally {
            relaySimBusy = false;
            render();
        }
    }
    function fillRelaySampleValues() {
        if (!relaySimView)
            return;
        for (const f of relaySimView.fields) {
            if (f.key === 'contact_type')
                relaySimValues[f.key] = '10201';
            else if (f.key === 'contact_name')
                relaySimValues[f.key] = '林芳';
            else if (f.key === 'contact_mobile' || f.key === 'contact_phone')
                relaySimValues[f.key] = '13700137000';
            else if (f.key === 'spouse_company')
                relaySimValues[f.key] = '星河设计事务所';
            else if (f.key === 'company')
                relaySimValues[f.key] = '腾讯科技（深圳）有限公司';
            else if (f.key === 'indiv_emp_type')
                relaySimValues[f.key] = '40';
            else if (f.key === 'work_start_time')
                relaySimValues[f.key] = '2021';
            else if (f.key === 'company_address')
                relaySimValues[f.key] = '广东省深圳市南山区海天二路33号';
            else if (Array.isArray(f.options) && f.options.length > 0)
                relaySimValues[f.key] = f.options[0].code;
            else
                relaySimValues[f.key] = '已核实填写';
        }
        render();
    }
    async function submitRelaySimulator() {
        if (!state || !relaySimView || !relaySimGrantId || !transport.submitHandoff || relaySimBusy)
            return;
        relaySimBusy = true;
        render();
        const baseSnap = snapshotFieldStates(state);
        try {
            const res = await transport.submitHandoff({
                grantId: relaySimGrantId,
                values: relaySimValues,
                actorLabel: relaySimView.grant.assigneeHint || '受邀协作人',
            });
            if (!res.ok) {
                showToast(res.reason || '请先填写受邀信息');
                return;
            }
            activeSheet = null;
            relaySimGrantId = null;
            relaySimView = null;
            if (transport.refresh) {
                state = await transport.refresh(state.sessionId);
                captureStateDiff(baseSnap, state, { resetChapter: false });
            }
            showToast('协作人已提交，相关段落已原地落墨');
        }
        catch (e) {
            showToast(e?.message || '提交回流失败');
        }
        finally {
            relaySimBusy = false;
            render();
        }
    }
    function renderVaultEntryBanner() {
        if (!state || state.finalized || !policy.capabilities.vault)
            return '';
        const plan = (0, localVault_1.matchVaultToState)(state, getCurrentVaultSnapshot());
        if (!plan || plan.matched.length === 0)
            return '';
        const hasEvidence = (state.directive.evidenceList || []).length > 0;
        if (hasEvidence || (state.directive.pendingHypotheses || []).length > 0)
            return '';
        if (plan.alreadySettled > 0 && plan.sourceKind !== 'host_account')
            return '';
        const deltaDesc = plan.deltaLabels.length > 0
            ? `仅剩 ${plan.deltaLabels.slice(0, 2).join('、')}${plan.deltaLabels.length > 2 ? ` 等 ${plan.deltaLabels.length} 项` : ''}待补`
            : '可一次性补齐全部基础项';
        const isHost = plan.sourceKind === 'host_account';
        const isDemo = plan.sourceKind === 'demo_seed';
        const title = isHost
            ? `${plan.ownerLabel} · 可一键预填 ${plan.matched.length} 项`
            : isDemo
                ? `体验资料袋 · 1 秒授权填 ${plan.matched.length} 项`
                : `${plan.ownerLabel} · 可秒填 ${plan.matched.length} 项`;
        const sub = isHost ? `已对接当前登录账号，授权后${deltaDesc}` : `授权后${deltaDesc} · 仅留本机`;
        const renderDefault = () => `<button type="button" class="vault-entry-card" data-action="open-vault-sheet" data-el="vaultEntryCard">` +
            '<div class="vault-entry-left">' +
            `<span class="vault-icon-badge">${(0, icons_1.uiIcon)(isHost ? 'shield' : 'vault', { size: 18 })}</span>` +
            '<div style="min-width:0;">' +
            `<div class="vault-entry-title">${esc(title)}</div>` +
            `<div class="vault-entry-sub">${esc(sub)}</div>` +
            '</div></div>' +
            `<span class="vault-entry-cta">授权 ${(0, icons_1.uiIcon)('arrowRight', { size: 12 })}</span>` +
            '</button>';
        if (slotRenderers.renderVaultBanner) {
            const custom = slotRenderers.renderVaultBanner(plan, {
                state,
                requestRender: () => render(),
                renderDefault,
            });
            if (custom !== null && custom !== undefined)
                return custom;
        }
        return renderDefault();
    }
    function renderVaultConsentBody() {
        if (!state)
            return '';
        const plan = (0, localVault_1.matchVaultToState)(state, getCurrentVaultSnapshot(), vaultSelection);
        if (!plan)
            return '';
        const selectedCount = plan.matched.filter((m) => m.selected).length;
        const deltaHtml = plan.deltaLabels.length > 0
            ? `授权后本表仅剩 <strong>${plan.deltaLabels.length} 项差量</strong>：${esc(plan.deltaLabels.slice(0, 4).join('、'))}${plan.deltaLabels.length > 4 ? ' 等' : ''}`
            : '授权后全部必填项即可齐备，直接核对签字';
        const shieldCopy = plan.sourceKind === 'host_account'
            ? `已接入宿主账号资料（${plan.ownerLabel}），按本次勾选范围安全写入，敏感字段可随时取消。`
            : plan.sourceKind === 'demo_seed'
                ? '演示体验资料袋（林小禾示例）：生产环境将接入宿主账号或你的本机已存资料，按勾选范围授权写入。'
                : '你的本机隐私资料袋：数据 100% 留在本机浏览器，仅按本次勾选范围授权写入当前表单。';
        return (`<div class="relay-shield-bar">${(0, icons_1.uiIcon)('shield', { size: 16 })}<span>${esc(shieldCopy)}</span></div>` +
            '<div class="vault-diff-list" data-el="vaultDiffList">' +
            plan.matched
                .map((m) => `<label class="vault-diff-row${m.selected ? ' checked' : ''}">` +
                '<div style="display:flex;align-items:center;gap:10px;min-width:0;">' +
                `<input type="checkbox" data-action="toggle-vault-key" data-key="${esc(m.fieldKey)}"${m.selected ? ' checked' : ''} />` +
                `<div style="min-width:0;"><div class="vault-diff-k">${esc(m.label)}</div><div class="vault-diff-v">${esc(showFullPii ? m.displayValue : m.maskedValue)}</div></div>` +
                '</div>' +
                (m.isPii ? '<span class="micro-src">脱敏</span>' : '') +
                '</label>')
                .join('') +
            '</div>' +
            `<div class="vault-delta-banner">${deltaHtml}</div>` +
            `<button type="button" class="primary-btn full" data-action="apply-vault-consent" data-el="applyVaultBtn" style="min-height:46px;"${vaultApplying || selectedCount === 0 ? ' disabled' : ''}>${vaultApplying ? '正在写入…' : `授权写入已选 ${selectedCount} 项 →`}</button>` +
            (plan.sourceKind === 'local_storage'
                ? '<button type="button" class="ghost-btn subtle" data-action="clear-local-vault" style="min-height:36px;font-size:12px;">清空本机资料袋</button>'
                : ''));
    }
    function renderScanSheetBody() {
        if (!state)
            return '';
        const d = state.directive;
        const isScanning = Boolean(busyLabel || pipeline.active || isEnriching);
        const docs = d.suggestedArtifacts && d.suggestedArtifacts.length > 0 ? d.suggestedArtifacts : ['名片', '证件', '营业执照 / 发票'];
        const verifiedFromPhoto = state.allGroups
            .flatMap((g) => g.fields)
            .filter((f) => f.visible && !f.isSovereign && (f.tier === 'verified' || Boolean(f.displayValue)));
        const filmstripHtml = snapThumbnails.length > 0
            ? '<div class="sn-filmstrip" data-el="snapFilmstrip">' +
                snapThumbnails
                    .map((th) => `<span class="sn-thumb-chip"><img class="sn-thumb-img" src="${esc(th.dataUrl)}" alt="" /><span>${esc(th.name)}</span></span>`)
                    .join('') +
                '</div>'
            : '';
        const extractedHtml = snapThumbnails.length > 0 && verifiedFromPhoto.length > 0
            ? '<div style="display:flex;flex-direction:column;gap:8px;" data-el="scanExtractedList">' +
                '<div style="font-size:12px;font-weight:700;color:#44403c;">已识别并写入以下字段（轻点任一项对照原图微调）：</div>' +
                '<div class="sn-kv-grid">' +
                verifiedFromPhoto
                    .map((f) => {
                    const val = showFullPii ? f.displayValue : f.maskedValue;
                    const isWide = val.length > 13 || f.key === 'email' || f.key === 'address' || f.key === 'company_address';
                    return `<button type="button" class="sn-kv-cell${isWide ? ' wide' : ''}" data-action="open-tray" data-key="${esc(f.key)}"><span class="sn-kv-k"><span>${esc(f.label)}</span><span style="opacity:0.75;">原图对照</span></span><span class="sn-kv-v">${esc(val)}</span></button>`;
                })
                    .join('') +
                '</div></div>'
            : '';
        return ('<section class="sn-viewfinder" data-el="dropZone">' +
            '<div class="sn-frame-box" data-action="pick-file" data-el="snapViewfinder">' +
            '<span class="sn-corner tl"></span><span class="sn-corner tr"></span><span class="sn-corner bl"></span><span class="sn-corner br"></span>' +
            (isScanning ? '<div class="sn-laser" data-el="snapLaser"></div>' : '') +
            `<div style="color:rgba(247,243,235,0.88);">${isScanning ? (0, icons_1.uiIcon)('sparkles', { size: 26 }) : (0, icons_1.uiIcon)('camera', { size: 26 })}</div>` +
            `<div style="font-size:14.5px;font-weight:700;color:#faf6ee;">${isScanning ? esc(busyLabel || '正在识别材料并写入表单…') : '拍照或批量选择证件 / 名片 / 发票'}</div>` +
            '<div class="sn-doc-chips">' +
            docs.map((docName) => `<span class="sn-doc-chip">${esc(docName)}</span>`).join('') +
            '</div></div>' +
            '<div class="sn-shutter-row">' +
            `<button type="button" class="sn-shutter-btn" data-action="pick-file"${isScanning ? ' disabled' : ''}>${(0, icons_1.uiIcon)('camera', { size: 17 })} 拍照 / 批量选相册</button>` +
            (demoExtras.enableDemoSnapCard
                ? `<button type="button" class="sn-demo-link" data-action="trigger-demo-snap" data-el="demoSnapBtn"${isScanning ? ' disabled' : ''}>${(0, icons_1.uiIcon)('photo', { size: 13 })} 体验示例名片识别</button>`
                : '') +
            '</div>' +
            filmstripHtml +
            '</section>' +
            extractedHtml);
    }
    function renderRelaySimulatorBody() {
        if (relaySimBusy && !relaySimView) {
            return '<div style="padding:26px 0;text-align:center;color:var(--muted);"><span class="spinner"></span> 正在载入协作微卡…</div>';
        }
        if (!relaySimView)
            return '';
        const hv = relaySimView;
        const fakeFields = hv.fields.map((f) => ({
            key: f.key,
            label: f.label,
            type: f.type,
            required: f.required,
            visible: true,
            isSovereign: false,
            policy: 'extractable',
            placeholder: f.placeholder || '',
            props: f.props || {},
            options: f.options || null,
            value: relaySimValues[f.key],
            displayValue: '',
            maskedValue: '',
            isPii: false,
            errMsg: '',
            tier: 'empty',
            sourceTag: '',
            claimReason: '',
        }));
        return (`<div class="relay-shield-bar">${(0, icons_1.uiIcon)('shield', { size: 16 })}<span><strong>对方视角 · 最小权限隔离</strong>：受邀人（${esc(hv.grant.assigneeHint || '协作人')}）仅可见以下 <strong>${hv.fields.length}</strong> 项，你的住址、学历、工作与其余隐私完全不可见。</span></div>` +
            '<div class="field-stack" style="gap:12px;" data-el="relaySimFields">' +
            fakeFields
                .map((f) => '<div class="field-block">' +
                `<div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ''}</label></div>` +
                renderControlHtml(f, { handoffMode: true }) +
                '</div>')
                .join('') +
            '</div>' +
            '<div style="display:flex;gap:8px;align-items:center;">' +
            '<button type="button" class="ghost-btn" data-action="fill-relay-sample" data-el="fillRelaySampleBtn" style="min-height:44px;flex-shrink:0;">填入 TA 的示例</button>' +
            `<button type="button" class="primary-btn full" data-action="submit-relay-sim" data-el="submitRelaySimBtn" style="min-height:44px;"${relaySimBusy ? ' disabled' : ''}>${relaySimBusy ? '回流中…' : '提交并回流到信笺 ✓'}</button>` +
            '</div>');
    }
    function pickRecorderMimeType() {
        if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function')
            return '';
        const candidates = [
            'audio/webm;codecs=opus',
            'audio/webm',
            'audio/ogg;codecs=opus',
            'audio/ogg',
            'audio/mp4',
        ];
        for (const mime of candidates) {
            try {
                if (MediaRecorder.isTypeSupported(mime))
                    return mime;
            }
            catch { }
        }
        return '';
    }
    function cleanupVoiceMonitors() {
        if (voiceRafId !== null) {
            cancelAnimationFrame(voiceRafId);
            voiceRafId = null;
        }
        if (voiceClockTimer) {
            clearInterval(voiceClockTimer);
            voiceClockTimer = null;
        }
        if (voiceStreamTimer) {
            clearInterval(voiceStreamTimer);
            voiceStreamTimer = null;
        }
        if (voiceSpeechRec) {
            try {
                voiceSpeechRec.abort();
            }
            catch { }
            voiceSpeechRec = null;
        }
        voiceAnalyser = null;
        if (voiceAudioCtx) {
            try {
                voiceAudioCtx.close();
            }
            catch { }
            voiceAudioCtx = null;
        }
        voiceStreamBusy = false;
    }
    function startVoiceMonitors(stream, actualMime) {
        cleanupVoiceMonitors();
        voiceLiveText = '';
        voiceStartAt = Date.now();
        voiceLastSoundAt = Date.now();
        voiceHasSound = false;
        voiceStreamSentChunks = 0;
        voiceGotLocalStreamText = false;
        // 1) Web Audio AnalyserNode：60fps 驱动真实跟随音量跳动的频谱柱（纯 DOM 局部更新，零重绘闪烁）
        try {
            const AudioCtxCtor = window.AudioContext || window.webkitAudioContext;
            if (AudioCtxCtor) {
                voiceAudioCtx = new AudioCtxCtor();
                const src = voiceAudioCtx.createMediaStreamSource(stream);
                voiceAnalyser = voiceAudioCtx.createAnalyser();
                voiceAnalyser.fftSize = 64;
                voiceAnalyser.smoothingTimeConstant = 0.72;
                src.connect(voiceAnalyser);
                const bins = new Uint8Array(voiceAnalyser.frequencyBinCount);
                const waveTick = () => {
                    if (!recording || !voiceAnalyser) {
                        voiceRafId = null;
                        return;
                    }
                    voiceAnalyser.getByteFrequencyData(bins);
                    let sum = 0;
                    for (let i = 0; i < 16 && i < bins.length; i++)
                        sum += bins[i];
                    const avg = sum / 16 / 255;
                    if (avg > 0.035) {
                        voiceLastSoundAt = Date.now();
                        voiceHasSound = true;
                    }
                    const desktopBars = host.querySelectorAll('[data-el="voiceWave"] i');
                    if (desktopBars.length > 0) {
                        const half = Math.ceil(desktopBars.length / 2);
                        desktopBars.forEach((bar, idx) => {
                            const mirrorIdx = idx < half ? half - 1 - idx : idx - half;
                            const binVal = (bins[Math.min(bins.length - 1, mirrorIdx + 1)] || 0) / 255;
                            const h = Math.round(4 + Math.min(1, binVal * 1.45) * 18);
                            bar.style.height = `${h}px`;
                        });
                    }
                    const mobBars = host.querySelectorAll('.m-eq i');
                    if (mobBars.length > 0) {
                        mobBars.forEach((bar, idx) => {
                            const binVal = (bins[Math.min(bins.length - 1, idx + 1)] || 0) / 255;
                            const h = Math.round(5 + Math.min(1, binVal * 1.5) * 22);
                            bar.style.height = `${h}px`;
                        });
                    }
                    const orb = host.querySelector('[data-el="voiceOrbBtn"]');
                    if (orb) {
                        const sc = (1 + Math.min(0.14, avg * 0.7)).toFixed(3);
                        orb.style.transform = `scale(${sc})`;
                    }
                    voiceRafId = requestAnimationFrame(waveTick);
                };
                voiceRafId = requestAnimationFrame(waveTick);
            }
        }
        catch {
            // fail-open without waveform
        }
        // 2) 实时计时器与静音提醒（200ms 局部更新时钟，不重建 DOM）
        voiceClockTimer = setInterval(() => {
            if (!recording)
                return;
            const elapsed = Date.now() - voiceStartAt;
            host.querySelectorAll('[data-el="voiceClock"]').forEach((el) => {
                el.textContent = formatClock(elapsed);
            });
            const silentTooLong = Date.now() - voiceLastSoundAt > 2800 && !voiceLiveText;
            const tag = host.querySelector('[data-el="voiceStatusTag"]');
            if (tag) {
                tag.classList.toggle('warn', silentTooLong);
                tag.textContent = silentTooLong
                    ? '未检测到人声，请靠近麦克风'
                    : voiceLiveText
                        ? '正在实时转写…'
                        : '正在聆听…';
            }
            // 仅保留实时音量波形与计时，彻底移除自研脆弱前端 VAD 自动断句循环
        }, 200);
        // 3) 轨道 A（可选极速首字预览）：若浏览器支持原生 SpeechRecognition，在本地 0.6B 首帧回来前抢先上字
        try {
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (SR) {
                const rec = new SR();
                rec.lang = 'zh-CN';
                rec.continuous = true;
                rec.interimResults = true;
                rec.onresult = (ev) => {
                    if (!recording || voiceGotLocalStreamText)
                        return;
                    let combined = '';
                    for (let i = 0; i < ev.results.length; i++) {
                        combined += String(ev.results[i]?.[0]?.transcript || '');
                    }
                    const clean = combined.trim();
                    if (clean && clean !== voiceLiveText) {
                        voiceLiveText = clean;
                        voiceHasSound = true;
                        voiceLastSoundAt = Date.now();
                        syncLiveVoiceTextDom();
                    }
                };
                rec.onerror = () => { };
                rec.start();
                voiceSpeechRec = rec;
            }
        }
        catch {
            // ignore unsupported browser speech recognition
        }
        // 4) 轨道 B（主轨道 · 100% 本地离线增量流式转写）：每 1.05s 将累计音频发送至本地 0.6B 模型实时更新字幕
        voiceStreamTimer = setInterval(async () => {
            if (!recording || voiceStreamBusy || !transport.transcribe)
                return;
            if (audioChunks.length <= voiceStreamSentChunks)
                return;
            if (!voiceHasSound && Date.now() - voiceStartAt < 1800)
                return;
            const snapChunks = audioChunks.slice();
            const snapCount = snapChunks.length;
            const blob = new Blob(snapChunks, { type: actualMime });
            if (blob.size < 1200)
                return;
            voiceStreamBusy = true;
            voiceStreamSentChunks = snapCount;
            try {
                const dataUrl = await new Promise((resolve, reject) => {
                    const r = new FileReader();
                    r.onload = () => resolve(String(r.result || ''));
                    r.onerror = () => reject(new Error('read'));
                    r.readAsDataURL(blob);
                });
                if (!recording)
                    return;
                const res = await transport.transcribe(dataUrl, {
                    partial: true,
                    sessionId: state?.sessionId,
                    mimeType: actualMime,
                });
                if (!recording)
                    return;
                if (!res?.busy && res?.text) {
                    voiceGotLocalStreamText = true;
                    voiceLiveText = String(res.text).trim();
                    syncLiveVoiceTextDom();
                }
            }
            catch {
                // partial preview is strictly fail-open
            }
            finally {
                voiceStreamBusy = false;
            }
        }, 1050);
    }
    async function startVoiceRecord() {
        if (recording)
            return true;
        if (!transport.transcribe) {
            showToast('当前环境未启用语音转写，请直接贴文字或打字');
            return false;
        }
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
            showToast('当前浏览器不支持麦克风录音，可直接打字或粘贴');
            return false;
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioChunks = [];
            voiceSlideCancel = false;
            voiceDiscardNext = false;
            const preferredMime = pickRecorderMimeType();
            mediaRecorder = preferredMime ? new MediaRecorder(stream, { mimeType: preferredMime }) : new MediaRecorder(stream);
            const actualMime = mediaRecorder.mimeType || preferredMime || 'audio/webm';
            mediaRecorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0)
                    audioChunks.push(e.data);
            };
            mediaRecorder.onstop = async () => {
                cleanupVoiceMonitors();
                stream.getTracks().forEach((t) => t.stop());
                const discard = voiceDiscardNext;
                const fallbackPreview = voiceLiveText;
                voiceDiscardNext = false;
                voiceSlideCancel = false;
                voiceLiveText = '';
                if (discard) {
                    showToast('已取消录音');
                    render();
                    return;
                }
                if (audioChunks.length === 0) {
                    showToast('录音时间太短，请再说一次');
                    render();
                    return;
                }
                const blob = new Blob(audioChunks, { type: actualMime });
                if (blob.size < 120) {
                    showToast('录音时间太短，请靠近麦克风说完整一句话');
                    render();
                    return;
                }
                const reader = new FileReader();
                reader.onerror = () => {
                    busyLabel = '';
                    pipeline = createIdlePipeline();
                    stopPipelineTicker();
                    showToast('读取录音失败，请重试');
                    render();
                };
                reader.onload = async () => {
                    const tAsr = Date.now();
                    busyLabel = '正在定稿语音转写…';
                    pipeline = {
                        active: true,
                        fromVoice: true,
                        transcript: fallbackPreview,
                        asrState: 'running',
                        asrMs: null,
                        ingestState: 'idle',
                        ingestMs: null,
                        enrichState: 'idle',
                        enrichMs: null,
                        activeStepStartedAt: tAsr,
                    };
                    startPipelineTicker();
                    render();
                    try {
                        const tr = await transport.transcribe(String(reader.result || ''), {
                            partial: false,
                            sessionId: state?.sessionId,
                            mimeType: actualMime,
                        });
                        const asrMs = tr?.elapsedMs ?? Date.now() - tAsr;
                        const spoken = String(tr?.text || '').trim() || fallbackPreview;
                        if (spoken) {
                            await ingestText(spoken, '语音口述', { fromVoice: true, asrMs });
                        }
                        else {
                            busyLabel = '';
                            pipeline = createIdlePipeline();
                            stopPipelineTicker();
                            showToast('没有听到清晰人声，请靠近麦克风再试一次');
                            render();
                        }
                    }
                    catch (e) {
                        busyLabel = '';
                        pipeline = createIdlePipeline();
                        stopPipelineTicker();
                        showToast(e?.message || '语音转写失败，请重试');
                        render();
                    }
                };
                reader.readAsDataURL(blob);
            };
            mediaRecorder.start(250);
            recording = true;
            startVoiceMonitors(stream, actualMime);
            render();
            return true;
        }
        catch (err) {
            cleanupVoiceMonitors();
            const name = String(err?.name || '');
            if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
                showToast('麦克风权限未开启：请在浏览器地址栏允许麦克风访问后重试');
            }
            else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
                showToast('未检测到可用麦克风设备，可直接打字或粘贴文字');
            }
            else {
                showToast('无法访问麦克风，请检查浏览器权限或改用文字输入');
            }
            return false;
        }
    }
    function stopVoiceRecord(discard = false) {
        if (!recording || !mediaRecorder)
            return;
        voiceDiscardNext = Boolean(discard);
        recording = false;
        voiceSlideCancel = false;
        cleanupVoiceMonitors();
        try {
            mediaRecorder.stop();
        }
        catch { }
        render();
    }
    function toggleVoiceRecord() {
        if (recording)
            return stopVoiceRecord(false);
        return startVoiceRecord();
    }
    function openFilePicker() {
        const inp = $el('fileInput');
        inp.value = '';
        inp.click();
    }
    function openDelegateModal() {
        if (!state)
            return;
        const missKeys = (state.directive.missingExceptions || []).map((m) => m.key);
        delegateSelectedKeys = new Set(missKeys);
        delegateRole = state.scene.id === 'saas' ? '财务同事' : '协作同事';
        delegateNote = '';
        activeSheet = { type: 'handoff' };
        render();
    }
    function renderControlHtml(field, opts = {}) {
        if (!opts.handoffMode && state && slotRenderers.renderFieldControl) {
            const custom = slotRenderers.renderFieldControl(field, {
                state,
                editField: (k, v) => editField(k, v),
                requestRender: () => render(),
                renderDefault: () => renderBuiltInControlHtml(field, opts),
            });
            if (custom !== null && custom !== undefined)
                return custom;
        }
        return renderBuiltInControlHtml(field, opts);
    }
    function renderBuiltInControlHtml(field, opts = {}) {
        const key = field.key;
        const val = opts.handoffMode ? handoffValues[key] : field.value;
        const options = field.options;
        const errCls = field.errMsg ? ' error' : '';
        const rolePrefix = opts.handoffMode ? 'handoff-' : '';
        if (field.type === 'radioGroup' || (field.type === 'select' && options && options.length <= 6)) {
            return ('<div class="pill-group">' +
                (options || [])
                    .map((o) => {
                    const active = String(val ?? '') === String(o.code) ? ' active' : '';
                    return `<button type="button" class="opt-pill${active}" data-action="${rolePrefix}set-opt" data-key="${esc(key)}" data-val="${esc(o.code)}">${esc(o.name)}</button>`;
                })
                    .join('') +
                '</div>');
        }
        if (field.type === 'select' && options && options.length > 6) {
            return (`<select class="text-input${errCls}" data-action="${rolePrefix}change-field" data-key="${esc(key)}">` +
                `<option value="">请选择${esc(field.label)}</option>` +
                options
                    .map((o) => `<option value="${esc(o.code)}"${String(val ?? '') === String(o.code) ? ' selected' : ''}>${esc(o.name)}</option>`)
                    .join('') +
                '</select>');
        }
        if (field.type === 'checkboxGroup' && options) {
            const arr = Array.isArray(val) ? val.map(String) : [];
            return ('<div class="pill-group">' +
                options
                    .map((o) => {
                    const active = arr.includes(String(o.code)) ? ' active' : '';
                    return `<button type="button" class="opt-pill${active}" data-action="${rolePrefix}toggle-multi" data-key="${esc(key)}" data-val="${esc(o.code)}">${esc(o.name)}</button>`;
                })
                    .join('') +
                '</div>');
        }
        if (field.type === 'switch') {
            const isOn = val === true || val === 'true' || val === 1;
            const onTxt = field.props?.activeText || '是';
            const offTxt = field.props?.inactiveText || '否';
            return ('<div class="pill-group">' +
                `<button type="button" class="opt-pill${isOn ? ' active' : ''}" data-action="${rolePrefix}set-bool" data-key="${esc(key)}" data-val="true">${esc(onTxt)}</button>` +
                `<button type="button" class="opt-pill${!isOn && val !== undefined && val !== '' ? ' active' : ''}" data-action="${rolePrefix}set-bool" data-key="${esc(key)}" data-val="false">${esc(offTxt)}</button>` +
                '</div>');
        }
        if (field.type === 'rate') {
            const max = Number(field.props?.max || 5);
            const cur = Number(val || 0);
            let html = '<div class="pill-group">';
            for (let i = 1; i <= max; i++) {
                html += `<button type="button" class="opt-pill${cur === i ? ' active' : ''}" data-action="${rolePrefix}set-num" data-key="${esc(key)}" data-val="${i}">${'★ '.repeat(i).trim()} (${i}分)</button>`;
            }
            return html + '</div>';
        }
        if (field.type === 'stepper') {
            const min = Number(field.props?.min ?? 1);
            const max = Number(field.props?.max ?? 10);
            const cur = Number(val ?? min);
            const unit = field.props?.suffix || field.props?.unit || '';
            return ('<div class="stepper">' +
                `<button type="button" class="step-btn" data-action="${rolePrefix}step" data-key="${esc(key)}" data-val="${Math.max(min, cur - 1)}">−</button>` +
                `<span class="step-val">${esc(cur)}${esc(unit)}</span>` +
                `<button type="button" class="step-btn" data-action="${rolePrefix}step" data-key="${esc(key)}" data-val="${Math.min(max, cur + 1)}">+</button>` +
                '</div>');
        }
        if (field.type === 'dateRange') {
            const arr = Array.isArray(val) ? val : ['', ''];
            return ('<div class="text-input-row">' +
                `<input type="date" class="text-input" data-role="${rolePrefix}dr-start" data-key="${esc(key)}" value="${esc(arr[0] || '')}" />` +
                '<span style="color:var(--muted);font-size:12px;">至</span>' +
                `<input type="text" class="text-input" data-role="${rolePrefix}dr-end" data-key="${esc(key)}" value="${esc(arr[1] || '')}" placeholder="YYYY-MM-DD 或 长期" />` +
                `<button type="button" class="ghost-btn" data-action="${rolePrefix}set-dr-long" data-key="${esc(key)}">长期</button>` +
                '</div>');
        }
        if (field.type === 'verifyCode') {
            return ('<div class="text-input-row">' +
                `<input type="text" class="text-input${errCls}" data-role="${rolePrefix}text-field" data-key="${esc(key)}" value="${esc(val ?? '')}" placeholder="请输入 6 位验证码" />` +
                `<button type="button" class="ghost-btn" data-action="send-sms" data-key="${esc(key)}">${smsHintCode ? '演示码 ' + smsHintCode : '获取验证码'}</button>` +
                '</div>');
        }
        if (field.type === 'imageUpload' || field.type === 'fileUpload') {
            const attached = Array.isArray(val) && val.length > 0 ? val.map((x) => x.name || '已上传材料').join('、') : '';
            return ('<div class="text-input-row">' +
                `<button type="button" class="media-btn" data-action="pick-file">📷 ${attached ? '已关联：' + esc(attached) + '（可重传）' : '上传图片/证件文件'}</button>` +
                '</div>');
        }
        if (field.type === 'textarea') {
            return `<textarea class="text-input${errCls}" rows="3" data-role="${rolePrefix}text-field" data-key="${esc(key)}" placeholder="${esc(field.placeholder || '请输入')}">${esc(val ?? '')}</textarea>`;
        }
        const keyLabel = `${key} ${field.label}`;
        const isPhoneField = field.type === 'phone' || /(mobile|phone|tel|手机|电话)/i.test(keyLabel);
        const isEmailField = /(email|mail|邮箱)/i.test(keyLabel);
        const isYearField = /(start_time|join_year|hire_year|入职年份)/i.test(keyLabel);
        const isNumericField = field.type === 'number' || isYearField || /(days|nights|天数|晚数|金额|amount)/i.test(keyLabel);
        const inputType = field.type === 'date'
            ? field.props?.dateType === 'month'
                ? 'month'
                : 'date'
            : isPhoneField
                ? 'tel'
                : isEmailField
                    ? 'email'
                    : 'text';
        const inputMode = isPhoneField ? 'tel' : isEmailField ? 'email' : isNumericField ? 'numeric' : 'text';
        const autoComplete = isPhoneField ? 'tel' : isEmailField ? 'email' : /(name|姓名)/i.test(keyLabel) ? 'name' : 'off';
        const enterKeyHint = opts.enterKeyHint || 'next';
        const strVal = String(val ?? '');
        const showClear = !opts.handoffMode && strVal.trim().length > 0 && field.type !== 'date';
        const showSideCommit = Boolean(opts.inlineSaveBtn && !opts.fullWidth && !opts.handoffMode);
        const quickChipsHtml = !opts.handoffMode && isEmailField
            ? '<div class="apf-quick-chips" data-el="emailDomainChips">' +
                ['@qq.com', '@163.com', '@gmail.com', '@foxmail.com']
                    .map((dom) => `<button type="button" class="apf-quick-chip" data-action="append-email-domain" data-key="${esc(key)}" data-domain="${esc(dom)}">${esc(dom)}</button>`)
                    .join('') +
                '</div>'
            : !opts.handoffMode && isYearField
                ? '<div class="apf-quick-chips" data-el="yearQuickChips">' +
                    ['2025', '2024', '2023', '2022', '2021', '2020']
                        .map((yr) => `<button type="button" class="apf-quick-chip${strVal === yr ? ' active' : ''}" data-action="set-opt" data-key="${esc(key)}" data-val="${yr}">${yr}</button>`)
                        .join('') +
                    '</div>'
                : '';
        const smartPasteHtml = !opts.handoffMode && smartPasteSuggestion && smartPasteSuggestion.fieldKey === key
            ? '<div class="apf-smart-paste-bar" data-el="smartPasteBanner">' +
                '<span>✦ 检测到粘贴了多条信息</span>' +
                '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">' +
                '<button type="button" class="apf-smart-paste-cta" data-action="apply-smart-paste">一键拆填到对应栏位 →</button>' +
                '<button type="button" class="apf-smart-paste-close" data-action="dismiss-smart-paste" aria-label="忽略">×</button>' +
                '</div></div>'
            : '';
        return ('<div class="text-input-row">' +
            '<div class="apf-input-wrap">' +
            `<input type="${inputType}" inputmode="${inputMode}" autocomplete="${autoComplete}" enterkeyhint="${esc(enterKeyHint)}" autocapitalize="off" class="text-input${errCls}${showClear ? ' has-clear' : ''}" data-role="${rolePrefix}text-field" data-key="${esc(key)}" value="${esc(strVal)}" placeholder="${esc(field.placeholder || '请输入' + field.label)}" />` +
            (showClear
                ? `<button type="button" class="apf-input-clear" data-action="clear-field" data-key="${esc(key)}" aria-label="清空">×</button>`
                : '') +
            '</div>' +
            (showSideCommit
                ? `<button type="button" class="ghost-btn" data-action="commit-field" data-key="${esc(key)}">${isEnglishScene(state) ? 'Save' : '确定'}</button>`
                : '') +
            '</div>' +
            quickChipsHtml +
            smartPasteHtml);
    }
    function renderInlineEditor(key) {
        if (!state)
            return '';
        const f = state.allGroups.flatMap((g) => g.fields).find((x) => x.key === key);
        if (!f)
            return '';
        return ('<div class="inline-edit-box">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
            `<span style="font-size:12.5px;font-weight:600;">修改「${esc(f.label)}」</span>` +
            '<button type="button" class="ghost-btn subtle" data-action="cancel-edit" style="padding:2px 8px;">取消</button>' +
            '</div>' +
            renderControlHtml(f, { inlineSaveBtn: true }) +
            '</div>');
    }
    function renderActiveHandoffsBar() {
        if (!state)
            return '';
        const grants = state.directive.activeHandoffs || [];
        if (grants.length === 0)
            return '';
        const fieldLabelMap = new Map(state.allGroups.flatMap((g) => g.fields).map((f) => [f.key, f.label]));
        return grants
            .map((g) => {
            const names = g.allowedKeys.map((k) => fieldLabelMap.get(k) || k).join('、');
            const url = buildHandoffUrl(g.grantId);
            if (g.status === 'completed') {
                return ('<div class="relay-card" data-el="relayDoneBanner">' +
                    `<div class="relay-card-head"><span>${(0, icons_1.uiIcon)('check', { size: 14 })} 「${esc(g.completedBy || g.assigneeHint || '协作人')}」已协同补齐：${esc(names)}</span></div>` +
                    '</div>');
            }
            return ('<div class="relay-card" data-el="relayPendingCard">' +
                `<div class="relay-card-head"><span>${(0, icons_1.uiIcon)('shield', { size: 14 })} 5 秒接力微卡已就绪 · 等待「${esc(g.assigneeHint || '协作人')}」</span></div>` +
                `<div class="relay-card-desc">对方仅可见「${esc(names)}」共 ${g.allowedKeys.length} 项，主表其余个人信息完全隔离。</div>` +
                '<div class="relay-card-actions">' +
                (demoExtras.enableInFrameRelaySim
                    ? `<button type="button" class="primary-btn" data-action="open-relay-sim" data-grant="${esc(g.grantId)}" data-el="openRelaySimBtn" style="min-height:36px;padding:6px 13px;font-size:12.5px;">同屏模拟 TA 填写</button>`
                    : '') +
                `<button type="button" class="ghost-btn" data-action="copy-handoff" data-url="${esc(url)}" style="min-height:36px;padding:6px 11px;font-size:12px;">复制邀请链接</button>` +
                (!demoExtras.enableInFrameRelaySim
                    ? '<button type="button" class="ghost-btn" data-action="refresh-session" style="min-height:36px;padding:6px 11px;font-size:12px;">刷新状态</button>'
                    : '') +
                '</div></div>');
        })
            .join('');
    }
    function renderDelegateFormHtml() {
        if (!state)
            return '';
        const candidates = (state.directive.missingExceptions || []).map((m) => ({ key: m.key, label: m.label }));
        return ('<div style="font-size:12.5px;color:var(--muted);line-height:1.5;">勾选需要同事协助的栏位，系统将生成最小权限协作链接；同事仅能看到所选栏位，无法查看你的其他个人信息。</div>' +
            '<div style="display:flex;flex-direction:column;gap:8px;">' +
            candidates
                .map((c) => {
                const checked = delegateSelectedKeys.has(c.key);
                return (`<label class="agree-row" style="padding:10px 12px;margin:0;">` +
                    `<input type="checkbox" data-action="toggle-delegate-key" data-key="${esc(c.key)}"${checked ? ' checked' : ''} />` +
                    `<span style="font-weight:600;">${esc(c.label)}</span></label>`);
            })
                .join('') +
            '</div>' +
            '<div class="field-block">' +
            '<label class="field-label" style="font-size:12.5px;">受邀协作角色</label>' +
            '<div class="pill-group">' +
            ['财务同事', '人事同事', '法务同事', '紧急联系人']
                .map((r) => `<button type="button" class="opt-pill${delegateRole === r ? ' active' : ''}" data-action="set-delegate-role" data-val="${esc(r)}" style="min-height:36px;padding:6px 12px;font-size:12.5px;">${esc(r)}</button>`)
                .join('') +
            '</div></div>' +
            '<div class="field-block">' +
            '<label class="field-label" style="font-size:12.5px;">附言（选填）</label>' +
            `<input type="text" class="text-input" data-role="delegate-note" value="${esc(delegateNote)}" placeholder="例如：麻烦补一下对公结算卡号，谢谢" />` +
            '</div>' +
            '<button type="button" class="primary-btn full" data-action="create-handoff" style="min-height:46px;">生成专属协作链接 →</button>');
    }
    function renderColleagueHandoffPage() {
        if (handoffError) {
            return ('<div class="card" style="padding:28px 22px;text-align:center;">' +
                '<h1 class="page-title" style="font-size:18px;">无法打开协作链接</h1>' +
                `<p class="page-sub">${esc(handoffError)}</p>` +
                '</div>');
        }
        if (!handoffView) {
            return '<div class="card" style="padding:28px 22px;text-align:center;"><span class="spinner"></span> 正在载入受邀协作任务…</div>';
        }
        const hv = handoffView;
        if (handoffDone) {
            return ('<div class="card"><div class="receipt-hero" style="border-bottom:none;">' +
                '<div class="receipt-check">✓</div>' +
                '<h1 class="page-title" style="font-size:20px;">已安全提交并回流给发起人</h1>' +
                `<p class="page-sub">感谢「${esc(hv.grant.assigneeHint || '协作同事')}」协助补填 ${hv.fields.length} 项资料，发起人核对后即可签字完成。你可以安全关闭此页。</p>` +
                '</div></div>');
        }
        const fakeUiFields = hv.fields.map((f) => ({
            key: f.key,
            label: f.label,
            type: f.type,
            required: f.required,
            visible: true,
            isSovereign: false,
            policy: 'extractable',
            placeholder: f.placeholder || '',
            props: f.props || {},
            options: f.options || null,
            value: handoffValues[f.key],
            displayValue: '',
            maskedValue: '',
            isPii: false,
            errMsg: '',
            tier: 'empty',
            sourceTag: '',
            claimReason: '',
        }));
        return ('<div class="hero-head">' +
            `<h1 class="page-title">${esc(hv.formTitle)} · 协作补填</h1>` +
            `<p class="page-sub">受邀角色：<strong>${esc(hv.grant.assigneeHint || '协作同事')}</strong>${hv.grant.note ? ' · 发起人附言：「' + esc(hv.grant.note) + '」' : ''}</p>` +
            '</div>' +
            `<div class="privacy-shield">🔒 最小权限隐私隔离：当前页面仅展示受邀协助的 <strong>${hv.fields.length}</strong> 项，主表其余个人信息与签字内容完全不可见。</div>` +
            '<div class="card exception-card">' +
            '<div class="field-stack">' +
            fakeUiFields
                .map((f) => '<div class="field-block">' +
                `<div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ''}</label></div>` +
                renderControlHtml(f, { handoffMode: true }) +
                '</div>')
                .join('') +
            '</div>' +
            '<div style="margin-top:20px;">' +
            '<button type="button" class="primary-btn full" data-action="submit-handoff">提交给发起人 ✓</button>' +
            '</div></div>');
    }
    /* ==================== Desktop Renderers ==================== */
    function renderTopBar() {
        if (activeHandoffId) {
            $el('sceneSelect').classList.add('hidden');
            $el('topActions').innerHTML = '<span style="font-size:12.5px;color:var(--green-ink);font-weight:600;">🔒 受限协作视图</span>';
            return;
        }
        if (!state)
            return;
        const sel = $el('sceneSelect');
        sel.classList.remove('hidden');
        const evScenes = state.scenes.filter((s) => s.category === 'evidence');
        const dirScenes = state.scenes.filter((s) => s.category === 'direct');
        sel.innerHTML =
            '<optgroup label="中长表 / 材料驱动（零空白体验）">' +
                evScenes.map((s) => `<option value="${esc(s.id)}"${s.id === state.scene.id ? ' selected' : ''}>${esc(s.menuLabel)}</option>`).join('') +
                '</optgroup><optgroup label="轻短表直达（零阻力）">' +
                dirScenes.map((s) => `<option value="${esc(s.id)}"${s.id === state.scene.id ? ' selected' : ''}>${esc(s.menuLabel)}</option>`).join('') +
                '</optgroup>';
        const mode = state.directive.mode;
        const mobileActive = isMobileUi();
        let html = '';
        if (state.scene.category === 'evidence' && !state.finalized && policy.allowedViews.length > 1) {
            const topViews = surfaceCatalog_1.INTAKE_VIEWS.filter((v) => policy.allowedViews.includes(v.id) || v.id === uiExperience);
            html +=
                '<div class="view-seg" role="group" aria-label="切换填写与核对视图">' +
                    topViews
                        .map((s) => {
                        const label = s.id === 'prose' && policy.copy.proseToggleLabel
                            ? policy.copy.proseToggleLabel
                            : s.id === 'flow' && policy.copy.flowToggleLabel
                                ? policy.copy.flowToggleLabel
                                : s.shortName;
                        return `<button type="button" class="view-seg-btn${uiExperience === s.id ? ' active' : ''}" data-action="set-ui-mode" data-ui="${s.id}">${(0, icons_1.uiIcon)(s.iconName, { size: 13 })} ${esc(label)}</button>`;
                    })
                        .join('') +
                    '</div>';
        }
        if (!isNativeMobile()) {
            html +=
                '<div class="view-seg" role="group" aria-label="切换视图">' +
                    `<button type="button" class="view-seg-btn${!mobileActive ? ' active' : ''}" data-action="set-view" data-view="desktop">${(0, icons_1.uiIcon)('desktop', { size: 13 })} 桌面</button>` +
                    `<button type="button" class="view-seg-btn${mobileActive ? ' active' : ''}" data-action="set-view" data-view="mobile">${(0, icons_1.uiIcon)('phone', { size: 13 })} 手机</button>` +
                    '</div>';
        }
        if (!state.finalized && !mobileActive) {
            if (mode === 'evidence_canvas') {
                html += '<button type="button" class="ghost-btn" data-action="toggle-all" data-force="true">直接逐项填写 →</button>';
            }
            else if (state.forceAllFieldsView && state.scene.category === 'evidence') {
                html += '<button type="button" class="ghost-btn" data-action="toggle-all" data-force="false">← 返回认知工作台</button>';
            }
            else if (mode === 'review_and_exceptions' || mode === 'sovereign_signoff') {
                html += `<button type="button" class="ghost-btn" data-action="toggle-all" data-force="true">完整明细 (${state.scene.totalFields})</button>`;
            }
        }
        if (state.hasSavedProfile) {
            html += '<button type="button" class="ghost-btn subtle" data-action="clear-profile" title="清空本机保存的通用档案">清除档案</button>';
        }
        $el('topActions').innerHTML = html;
    }
    function renderConflictCard(conflicts) {
        if (!conflicts || conflicts.length === 0)
            return '';
        return ('<div class="conflict-card">' +
            `<div class="conflict-head">⚠ 发现 ${conflicts.length} 处材料不一致，请你裁决</div>` +
            conflicts
                .map((c) => '<div class="conflict-item">' +
                `<div class="conflict-reason"><strong>${esc(c.label)}</strong>：${esc(c.reason)}</div>` +
                '<div class="conflict-choices">' +
                (c.alternatives || [])
                    .map((alt) => `<button type="button" class="choice-btn" data-action="resolve-conflict" data-key="${esc(c.key)}" data-val="${esc(JSON.stringify(alt.value))}">` +
                    `<div class="choice-val">${esc(alt.displayValue)}</div>` +
                    `<div class="choice-src">来自 ${esc(alt.sourceHint)}</div></button>`)
                    .join('') +
                '</div></div>')
                .join('') +
            '</div>');
    }
    function renderHypothesesCard(d) {
        const hyps = d.pendingHypotheses || [];
        const weaks = d.weakSuggestions || [];
        if (hyps.length === 0 && weaks.length === 0 && !isEnriching)
            return '';
        return ('<div class="hypo-card">' +
            '<div class="hypo-head">' +
            `<div><div class="hypo-title">✦ 顺手帮你推演了 ${hyps.length} 项</div>` +
            `<div class="hypo-sub">${hyps.length > 0 ? '有错点「改」或「×」，全对可直接填完下方后一并确认' : '以下为弱关联可选建议，按需点选'}</div></div>` +
            (hyps.length > 0 ? '<button type="button" class="confirm-all-btn" data-action="confirm-all-hyps">都对 ✓</button>' : '') +
            '</div>' +
            (hyps.length > 0
                ? '<div class="hypo-list">' +
                    hyps
                        .map((h) => '<div class="hypo-row">' +
                        `<div class="hypo-main"><span class="hypo-label">${esc(h.label)}</span><span class="hypo-val">${esc(h.displayValue)}</span><span class="hypo-reason">· ${esc(h.reason)}</span></div>` +
                        '<div class="hypo-actions">' +
                        `<button type="button" class="mini-btn" data-action="edit-inline" data-key="${esc(h.key)}">改</button>` +
                        `<button type="button" class="mini-btn danger" data-action="reject-hyp" data-key="${esc(h.key)}">×</button>` +
                        '</div>' +
                        (editingKey === h.key ? renderInlineEditor(h.key) : '') +
                        '</div>')
                        .join('') +
                    '</div>'
                : '') +
            (isEnriching ? '<div class="shimmer-row"><span class="spinner"></span>正在根据单位名称补充办公所在地与单位性质…</div>' : '') +
            (weaks.length > 0
                ? '<div class="weak-divider"><div class="weak-label">可选弱关联建议（默认不采用，点一下即填入）：</div><div class="weak-list">' +
                    weaks
                        .map((w) => `<button type="button" class="weak-pill" data-action="adopt-weak" data-key="${esc(w.key)}" title="${esc(w.reason)}">+ ${esc(w.label)}：${esc(w.displayValue)}</button>`)
                        .join('') +
                    '</div></div>'
                : '') +
            '</div>');
    }
    function renderDesktopEvidenceCanvas() {
        if (!state)
            return '';
        const d = state.directive;
        const hints = (d.topicHints || []).map((t) => `<span class="topic-pill">${esc(t)}</span>`).join('');
        const artifacts = (d.suggestedArtifacts || ['名片 / 营业执照 / 截图']).join('、');
        return ('<div class="hero-head">' +
            `<h1 class="page-title">${esc(state.scene.title)}</h1>` +
            '<p class="page-sub">不用一格格手填。把现成材料、截图或一段日常口述扔进来，其余我来拆解并推演关联项，你只需核对。</p>' +
            (hints ? `<div class="topic-row"><span class="topic-prefix">需要了解：</span>${hints}</div>` : '') +
            '</div>' +
            (d.recallCount > 0
                ? '<div class="recall-banner">' +
                    `<span>✨ 本机档案可一键免填 <strong>${d.recallCount}</strong> 项（${esc((d.recallLabels || []).slice(0, 4).join('、'))}${d.recallCount > 4 ? ' 等' : ''}）</span>` +
                    '<button type="button" class="recall-btn" data-action="apply-recall">一键带入</button></div>'
                : '') +
            '<div class="drop-canvas" data-el="dropZone">' +
            '<div class="drop-top">' +
            `<div><div class="drop-hint">拖入或粘贴 ${esc(artifacts)}</div><div class="drop-sub">支持一次拖入多张图片或 Ctrl/Cmd+V 贴截图，自动归档附件并交叉核验</div></div>` +
            '<div class="media-btns">' +
            '<button type="button" class="media-btn" data-action="pick-file">📷 选图 / 证件</button>' +
            `<button type="button" class="media-btn${recording ? ' recording' : ''}" data-action="toggle-voice">${recording ? '⏹ 说完了，点此整理' : '🎙 点击说话'}</button>` +
            '</div></div>' +
            '<textarea data-el="canvasText" class="canvas-textarea" placeholder="也可以直接随口打字或贴一段微信简介（比如学历、工作单位、入职时间、联系人等）…"></textarea>' +
            '<div class="canvas-foot">' +
            '<span class="shortcut-tip">提示：按 Cmd/Ctrl + Enter 立即整理 · 所有推测均会标明来源，由你拍板</span>' +
            `<button type="button" class="primary-btn" data-action="submit-canvas"${busyLabel ? ' disabled' : ''}>${busyLabel ? '正在整理…' : '开始整理 →'}</button>` +
            '</div>' +
            renderVoiceCapsuleHtml() +
            renderPipelineStripHtml() +
            '</div>' +
            (state.scene.samplePasteText
                ? '<div class="sample-row">' +
                    `<button type="button" class="sample-pill" data-action="use-sample">✦ ${esc(state.scene.samplePasteLabel || '试一试示例口述')}</button>` +
                    (state.scene.id === 'credit_intake'
                        ? '<button type="button" class="sample-pill" data-action="use-live-entity-sample">🌐 试试联网反查陌生企业：国家电网</button>'
                        : '') +
                    '</div>'
                : ''));
    }
    function renderDesktopReviewAndExceptions() {
        if (!state)
            return '';
        const d = state.directive;
        const facts = d.verifiedClaims || [];
        const allFieldsMap = new Map(state.allGroups.flatMap((g) => g.fields).map((f) => [f.key, f]));
        const previewNames = facts
            .slice(0, 4)
            .map((c) => {
            const mf = allFieldsMap.get(c.key);
            return mf ? (showFullPii ? mf.displayValue : mf.maskedValue) : c.displayValue;
        })
            .join(' · ');
        const exceptionKeys = [];
        const seen = new Set();
        for (const e of [...(d.validationErrors || []), ...(d.missingExceptions || [])]) {
            if (!seen.has(e.key)) {
                seen.add(e.key);
                exceptionKeys.push(e.key);
            }
        }
        const exceptionFields = exceptionKeys.map((k) => allFieldsMap.get(k)).filter(Boolean);
        const remainingText = d.conflicts.length > 0
            ? `请先裁决 ${d.conflicts.length} 处不一致`
            : exceptionFields.length > 0
                ? `已收齐 ${facts.length + d.pendingHypotheses.length} 项 · 仅剩 ${exceptionFields.length} 项需你填写`
                : `已收齐全部信息 · 待确认 ${d.pendingHypotheses.length} 项推演`;
        const canOneClickAdvance = d.conflicts.length === 0 && exceptionFields.length === 0 && d.pendingHypotheses.length > 0;
        return ('<div class="progress-header">' +
            `<div class="progress-top"><h1 class="page-title">${esc(state.scene.title)}</h1><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;">${renderTimingReceiptHtml()}<span class="progress-meta">${esc(remainingText)}</span></div></div>` +
            `<div class="progress-track"><div class="progress-fill" style="width:${Math.max(18, d.progress.percent)}%;"></div></div>` +
            '</div><div class="stack">' +
            renderPipelineStripHtml() +
            (facts.length > 0
                ? '<div class="verified-bar">' +
                    '<button type="button" class="verified-bar-head" data-action="toggle-facts">' +
                    `<span>✓ 已核验 ${facts.length} 项事实<span class="verified-preview">（${esc(previewNames)}${facts.length > 4 ? ' 等' : ''}）</span></span>` +
                    `<span style="font-size:12px;font-weight:500;">${factsExpanded ? '收起 ▴' : '展开查看来源 ▾'}</span>` +
                    '</button>' +
                    (factsExpanded
                        ? '<div class="verified-grid">' +
                            facts
                                .map((c) => {
                                const f = allFieldsMap.get(c.key);
                                const disp = f ? (showFullPii ? f.displayValue : f.maskedValue) : c.displayValue;
                                const quote = c.evidenceQuote || f?.evidenceQuote;
                                return (`<div class="fact-chip" data-action="edit-inline" data-key="${esc(c.key)}">` +
                                    `<div class="fact-chip-top"><span class="fact-label">${esc(c.label)}</span><span class="source-tag">${esc(c.sourceTag || '已核验')}</span></div>` +
                                    `<div class="fact-val">${esc(disp)}</div>` +
                                    (quote ? `<div class="fact-quote">原话：“${esc(quote)}”</div>` : '') +
                                    (editingKey === c.key ? renderInlineEditor(c.key) : '') +
                                    '</div>');
                            })
                                .join('') +
                            '</div>'
                        : '') +
                    '</div>'
                : '') +
            renderActiveHandoffsBar() +
            renderConflictCard(d.conflicts) +
            renderHypothesesCard(d) +
            (exceptionFields.length > 0
                ? '<div class="card exception-card">' +
                    '<div class="sec-head-row">' +
                    `<h2 class="section-title">还差这 ${exceptionFields.length} 项需要你直接决定</h2>` +
                    (transport.createHandoff
                        ? '<button type="button" class="ghost-btn" data-action="open-delegate">↗ 转给同事补填</button>'
                        : '') +
                    '</div><div class="field-stack">' +
                    exceptionFields
                        .map((f) => '<div class="field-block">' +
                        `<div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ''}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ''}</div>` +
                        (f.tier === 'empty' && f.claimReason ? `<div style="font-size:12px;color:var(--accent);margin:-2px 0 4px;">✦ ${esc(f.claimReason)}</div>` : '') +
                        renderControlHtml(f, { inlineSaveBtn: true }) +
                        '</div>')
                        .join('') +
                    '</div></div>'
                : '') +
            (canOneClickAdvance
                ? `<button type="button" class="primary-btn full" data-action="confirm-all-hyps">确认上述 ${d.pendingHypotheses.length} 项推演并前往签字 →</button>`
                : '') +
            '</div>');
    }
    function renderDesktopSovereignSignoff() {
        if (!state)
            return '';
        const agreeFields = state.sovereignFields.filter((f) => f.type === 'agreement');
        const sigFields = state.sovereignFields.filter((f) => f.type === 'signature');
        return ('<div class="progress-header">' +
            `<div class="progress-top"><h1 class="page-title">${esc(state.scene.title)}</h1><span class="progress-meta" style="color:var(--green-ink);">全部信息已核验就绪，请核对后签字</span></div>` +
            '<div class="progress-track"><div class="progress-fill" style="width:100%;background:var(--green-ink);"></div></div>' +
            '</div><div class="card dossier-card">' +
            '<div class="dossier-head"><h2 class="dossier-title">确认凭证（轻点任意项可修改）</h2>' +
            `<button type="button" class="ghost-btn" data-action="toggle-pii">${showFullPii ? '隐藏敏感号码' : '显示完整号码'}</button></div>` +
            '<div class="dossier-grid">' +
            state.dossierFields
                .map((f) => `<div class="dossier-cell" data-action="edit-inline" data-key="${esc(f.key)}">` +
                `<span class="dossier-k">${esc(f.label)}${f.sourceTag ? `<span class="micro-src">${esc(f.sourceTag)}</span>` : ''}</span>` +
                `<span class="dossier-v">${esc(showFullPii ? f.displayValue : f.maskedValue)}</span>` +
                (editingKey === f.key ? renderInlineEditor(f.key) : '') +
                '</div>')
                .join('') +
            '</div>' +
            (agreeFields.length > 0 || sigFields.length > 0 ? '<div class="tear-line"></div>' : '') +
            '<div class="sign-zone">' +
            agreeFields
                .map((af) => {
                const checked = af.value === true || af.value === 1 || af.value === '1';
                return `<label class="agree-row"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? ' checked' : ''} /><span>${esc(af.props?.text || af.label)}</span></label>`;
            })
                .join('') +
            sigFields
                .map((sf) => '<div class="sig-box">' +
                `<div class="sig-head"><span>${esc(sf.label)} *（请在下方框内手写签名）</span><button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">重写</button></div>` +
                `<canvas class="sig-canvas" id="sig_${esc(sf.key)}" data-sig-key="${esc(sf.key)}"></canvas></div>`)
                .join('') +
            `<button type="button" class="primary-btn full" data-action="finalize">${esc(state.scene.submitCta)}</button>` +
            '</div></div>');
    }
    function renderDesktopMicroDirect() {
        if (!state)
            return '';
        const d = state.directive;
        const nonSovGroups = state.allGroups
            .map((g) => ({ ...g, fields: g.fields.filter((f) => !f.isSovereign && f.visible) }))
            .filter((g) => g.fields.length > 0);
        const agreeFields = state.sovereignFields.filter((f) => f.type === 'agreement');
        const sigFields = state.sovereignFields.filter((f) => f.type === 'signature');
        const hasHyps = (d.pendingHypotheses || []).length > 0;
        return ('<div class="progress-header">' +
            `<div class="progress-top"><h1 class="page-title">${esc(state.scene.title)}</h1><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;">${renderTimingReceiptHtml()}<span class="progress-meta">${esc(state.scene.badge)}</span></div></div>` +
            (state.scene.description ? `<p class="page-sub">${esc(state.scene.description)}</p>` : '') +
            '</div><div class="accel-bar"><span class="accel-left">直接点选即可完成，也可顺手加速：</span><div class="accel-btns">' +
            (d.recallCount > 0 ? `<button type="button" class="recall-btn" data-action="apply-recall">⚡ 沿用档案 (${d.recallCount}项)</button>` : '') +
            '<button type="button" class="ghost-btn" data-action="toggle-micro-drawer">🎙 口述 / 贴文字</button>' +
            '<button type="button" class="ghost-btn" data-action="pick-file">📷 拍图</button>' +
            '</div></div>' +
            (microDrawerOpen
                ? '<div class="card" style="padding:14px 16px;margin-bottom:14px;">' +
                    '<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">' +
                    '<input data-el="microPasteInput" class="text-input" placeholder="说一句或贴一段文字，例如：买2张VIP票，给公司开票…" />' +
                    '<button type="button" class="primary-btn" data-action="submit-micro-paste" style="flex-shrink:0;">整理</button>' +
                    `<button type="button" class="media-btn${recording ? ' recording' : ''}" data-action="toggle-voice" style="flex-shrink:0;">${recording ? '⏹' : '🎙'}</button>` +
                    '</div>' +
                    (state.scene.samplePasteText ? `<button type="button" class="sample-pill" data-action="use-sample-micro">✦ ${esc(state.scene.samplePasteLabel)}</button>` : '') +
                    renderVoiceCapsuleHtml() +
                    renderPipelineStripHtml() +
                    '</div>'
                : '') +
            (d.conflicts.length > 0 ? `<div style="margin-bottom:14px;">${renderConflictCard(d.conflicts)}</div>` : '') +
            (hasHyps || (d.weakSuggestions || []).length > 0 ? `<div style="margin-bottom:14px;">${renderHypothesesCard(d)}</div>` : '') +
            nonSovGroups
                .map((grp) => '<div class="card group-card">' +
                (grp.title ? `<h2 class="group-title">${esc(grp.title)}</h2>` : '') +
                '<div class="field-stack">' +
                grp.fields
                    .map((f) => '<div class="field-block">' +
                    `<div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ''}${f.sourceTag ? ` <span class="micro-src">${esc(f.sourceTag)}</span>` : ''}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ''}</div>` +
                    renderControlHtml(f) +
                    '</div>')
                    .join('') +
                '</div></div>')
                .join('') +
            (agreeFields.length > 0 || sigFields.length > 0
                ? '<div class="card group-card"><div class="field-stack">' +
                    agreeFields
                        .map((af) => {
                        const checked = af.value === true || af.value === 1 || af.value === '1';
                        return `<label class="agree-row"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? ' checked' : ''} /><span>${esc(af.props?.text || af.label)}</span></label>`;
                    })
                        .join('') +
                    sigFields
                        .map((sf) => `<div class="sig-box"><div class="sig-head"><span>${esc(sf.label)} *</span><button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">重写</button></div><canvas class="sig-canvas" id="sig_${esc(sf.key)}" data-sig-key="${esc(sf.key)}"></canvas></div>`)
                        .join('') +
                    '</div></div>'
                : '') +
            `<button type="button" class="primary-btn full" data-action="finalize-micro">${hasHyps ? '确认推演并' + esc(state.scene.submitCta.replace(/^确认并?/, '')) : esc(state.scene.submitCta)}</button>`);
    }
    function renderDesktopFinalized() {
        if (!state || !state.finalized)
            return '';
        const fin = state.finalized;
        const rows = (fin.provenanceLedger || [])
            .map((e) => {
            const f = state.allGroups.flatMap((g) => g.fields).find((x) => x.key === e.key);
            const val = f ? (showFullPii ? f.displayValue : f.maskedValue) : String(fin.data?.[e.key] ?? '');
            return `<tr><td>${esc(e.label)}</td><td><strong>${esc(val)}</strong></td><td>${esc(e.sourceSummary)}</td><td style="color:var(--muted);">${esc(e.reason)}</td></tr>`;
        })
            .join('');
        return ('<div class="card"><div class="receipt-hero"><div class="receipt-check">✓</div>' +
            `<h1 class="page-title">${esc(state.scene.issuedTitle)}</h1>` +
            `<p class="page-sub">全部必填项与本人签字已核验封箱 · 提交时间 ${esc(new Date(fin.submittedAt).toLocaleTimeString('zh-CN'))}</p></div>` +
            '<div class="dossier-grid">' +
            state.dossierFields
                .map((f) => '<div class="dossier-cell" style="cursor:default;">' +
                `<span class="dossier-k">${esc(f.label)}${f.sourceTag ? `<span class="micro-src">${esc(f.sourceTag)}</span>` : ''}</span>` +
                `<span class="dossier-v">${esc(showFullPii ? f.displayValue : f.maskedValue)}</span></div>`)
                .join('') +
            '</div><div style="padding:0 22px 22px;display:flex;flex-direction:column;gap:12px;">' +
            `<button type="button" class="ghost-btn" data-action="toggle-ledger" style="width:fit-content;">${ledgerExpanded ? '收起信息来源记录 ▴' : `查看完整信息来源记录 (${fin.provenanceLedger?.length || 0}项) ▾`}</button>` +
            (ledgerExpanded ? `<table class="ledger-table"><thead><tr><th>栏位</th><th>确认值</th><th>来源</th><th>依据</th></tr></thead><tbody>${rows}</tbody></table>` : '') +
            '<div style="display:flex;gap:10px;margin-top:8px;"><button type="button" class="primary-btn" data-action="restart-scene">再填一份</button></div></div></div>');
    }
    /* ==================== Living Prose Stationery (言笺 · 自然语言完形手账) ==================== */
    function renderProseParagraphsHtml(doc) {
        if (!state)
            return '';
        const d = state.directive;
        const hypByKey = new Map((d.pendingHypotheses || []).map((h) => [h.key, h]));
        return ('<div class="lp-prose" data-el="proseBody">' +
            doc.paragraphs
                .map((p) => {
                // 绑定紧邻的中文标点（如“。”、“，”、“）”及前括号“（”），彻底消除标点孤立换行
                const segs = p.segments.map((s) => (s.kind === 'text' ? { ...s } : s));
                const parts = [];
                for (let i = 0; i < segs.length; i++) {
                    const seg = segs[i];
                    if (seg.kind === 'text') {
                        let txt = seg.text;
                        const nextSeg = segs[i + 1];
                        if (nextSeg && nextSeg.kind === 'slot' && /[（(]$/.test(txt)) {
                            txt = txt.slice(0, -1);
                        }
                        if (txt)
                            parts.push(esc(txt));
                        continue;
                    }
                    let prefixPunct = '';
                    const prevSeg = segs[i - 1];
                    if (prevSeg && prevSeg.kind === 'text' && /[（(]$/.test(prevSeg.text)) {
                        prefixPunct = prevSeg.text.slice(-1);
                    }
                    let suffixPunct = '';
                    const nextSeg = segs[i + 1];
                    if (nextSeg && nextSeg.kind === 'text') {
                        const m = nextSeg.text.match(/^([，。；：、）】》」』]+)/);
                        if (m) {
                            suffixPunct = m[1];
                            nextSeg.text = nextSeg.text.slice(m[1].length);
                        }
                    }
                    const f = seg.field;
                    const hypObj = hypByKey.get(f.key);
                    const isConflict = f.tier === 'conflict';
                    const isHyp = f.tier === 'hypothesis' || Boolean(hypObj);
                    const isVerified = f.tier === 'verified' || Boolean(f.displayValue && !isHyp && !isConflict);
                    const hasPartial = !isVerified && !isHyp && !isConflict && Boolean(f.claimReason && typeof f.value === 'string' && f.value.trim());
                    let slotHtml = '';
                    const isSpotlight = activeTrayKey === f.key ? ' active-spotlight' : '';
                    if (isConflict) {
                        slotHtml = `<button type="button" class="lp-slot conflict${isSpotlight}" data-action="open-tray" data-key="${esc(f.key)}" data-slot-key="${esc(f.key)}">${esc(f.label)}待拍板</button>`;
                    }
                    else if (isVerified) {
                        const text = showFullPii ? f.displayValue : f.maskedValue;
                        const dissolve = justSettledKeys.has(f.key) ? ' just-dissolved' : '';
                        slotHtml = `<button type="button" class="lp-slot verified${dissolve}${isSpotlight}" data-action="open-tray" data-key="${esc(f.key)}" data-slot-key="${esc(f.key)}" title="${esc(f.sourceTag || '点击微调')}">${esc(text)}</button>`;
                    }
                    else if (isHyp) {
                        const hypText = hypObj?.displayValue || f.displayValue || String(hypObj?.value ?? f.value ?? '');
                        const glow = frameMotion.newlyArrivedHypKeys.has(f.key) ? ' anim-hyp-slot' : '';
                        slotHtml = `<button type="button" class="lp-slot hyp${glow}${isSpotlight}" data-action="open-tray" data-key="${esc(f.key)}" data-slot-key="${esc(f.key)}" title="点击确认或修改">✦ ${esc(hypText)}</button>`;
                    }
                    else if (hasPartial) {
                        slotHtml = `<button type="button" class="lp-slot partial${isSpotlight}" data-action="open-tray" data-key="${esc(f.key)}" data-slot-key="${esc(f.key)}" title="${esc(f.claimReason)}">${esc(String(f.value))} · 补门牌</button>`;
                    }
                    else {
                        const isFocused = doc.focusedKey === f.key || activeTrayKey === f.key;
                        slotHtml = `<button type="button" class="lp-slot empty${isFocused ? ' focused' : ''}${isSpotlight}" data-action="open-tray" data-key="${esc(f.key)}" data-slot-key="${esc(f.key)}">${esc(seg.fallbackPlaceholder)}</button>`;
                    }
                    if (prefixPunct || suffixPunct) {
                        parts.push(`<span class="lp-atom">${esc(prefixPunct)}${slotHtml}${esc(suffixPunct)}</span>`);
                    }
                    else {
                        parts.push(slotHtml);
                    }
                }
                // 若该段支持多人分片接力（如紧急联系人/同事补填），在段末给出克制的“甩给 TA 补”入口
                const relayBtn = policy.capabilities.relay && p.relayHint && transport.createHandoff && !state.finalized && (doc.settledCount > 0 || p.id === 'p_contact')
                    ? `<button type="button" class="lp-para-relay-btn" data-action="open-para-relay" data-keys="${esc(p.relayHint.keys.join(','))}" data-role="${esc(p.relayHint.role)}" data-el="paraRelayBtn_${esc(p.id)}">${(0, icons_1.uiIcon)('relay', { size: 12 })}<span>${esc(p.relayHint.buttonLabel)}</span></button>`
                    : '';
                return `<p class="lp-para">${parts.join('')}${relayBtn}</p>`;
            })
                .join('') +
            '</div>');
    }
    function renderProseWhisperHtml(doc) {
        if (!state || state.finalized)
            return '';
        const w = doc.whisper;
        if (w.kind === 'none')
            return '';
        const anim = frameMotion.whisperJustChanged ? ' anim-whisper-in' : '';
        const d = state.directive;
        if (w.kind === 'conflict' && d.conflicts.length > 0) {
            const c = d.conflicts[0];
            return (`<div class="lp-whisper-shelf amber${anim}" data-el="proseWhisper">` +
                `<div class="lp-whisper-head"><span>⚠ ${esc(w.headline)}</span></div>` +
                '<div class="lp-whisper-pills">' +
                (c.alternatives || [])
                    .map((a) => `<button type="button" class="lp-quick-pill" data-action="resolve-conflict" data-key="${esc(c.key)}" data-val="${esc(JSON.stringify(a.value))}">${esc(a.displayValue)} · ${esc(a.sourceHint)}</button>`)
                    .join('') +
                '</div></div>');
        }
        if (w.kind === 'hypothesis' && w.field) {
            const k = w.field.key;
            return (`<div class="lp-whisper-shelf cobalt${anim}" data-el="proseWhisper">` +
                `<div class="lp-whisper-head"><span>✦ ${esc(w.headline)}</span>${(d.pendingHypotheses || []).length > 1 ? '<button type="button" class="ghost-btn subtle" data-action="confirm-all-hyps" style="padding:2px 8px;font-size:11.5px;color:var(--indigo-ink);">全部确认 ✓</button>' : ''}</div>` +
                `<div class="lp-whisper-val">${esc(w.hypValue || '')}</div>` +
                '<div class="lp-whisper-pills">' +
                `<button type="button" class="vn-confirm-btn" data-action="confirm-one-hyp" data-key="${esc(k)}" style="min-height:36px;padding:6px 15px;">✓ 对，就这个</button>` +
                `<button type="button" class="lp-quick-pill" data-action="open-tray" data-key="${esc(k)}">${/(address|地址)/i.test(k) ? '✎ 补楼栋 / 改' : '✎ 修改'}</button>` +
                `<button type="button" class="lp-quick-pill" data-action="reject-hyp" data-key="${esc(k)}">× 撤销</button>` +
                '</div></div>');
        }
        if (w.kind === 'quick_pick' && w.field && Array.isArray(w.field.options) && w.field.options.length > 0) {
            const f = w.field;
            return (`<div class="lp-whisper-shelf${anim}" data-el="proseWhisper">` +
                `<div class="lp-whisper-head"><span>${esc(w.headline)}</span><button type="button" class="ghost-btn subtle" data-action="open-tray" data-key="${esc(f.key)}" style="padding:2px 6px;font-size:11.5px;">展开</button></div>` +
                '<div class="lp-whisper-pills">' +
                (f.options || [])
                    .map((o) => `<button type="button" class="lp-quick-pill" data-action="set-opt" data-key="${esc(f.key)}" data-val="${esc(o.code)}">${esc(o.name)}</button>`)
                    .join('') +
                '</div></div>');
        }
        if (w.kind === 'partial_address' && w.field) {
            const f = w.field;
            return (`<div class="lp-whisper-shelf${anim}" data-el="proseWhisper">` +
                `<div class="lp-whisper-head"><span>✦ ${esc(w.headline)}</span></div>` +
                '<div class="lp-whisper-pills">' +
                `<button type="button" class="lp-quick-pill" data-action="open-tray" data-key="${esc(f.key)}">✎ 补充详细门牌</button>` +
                '</div></div>');
        }
        if (w.kind === 'signoff_ready') {
            return (`<div class="lp-whisper-shelf${anim}" data-el="proseWhisper">` +
                `<div class="lp-whisper-head" style="color:var(--green-ink);"><span>✓ ${esc(w.headline)}</span></div>` +
                '</div>');
        }
        return '';
    }
    function renderProseTrayHtml(doc, isDesktop) {
        if (!state || !activeTrayKey)
            return '';
        const f = doc.allSlots.find((s) => s.key === activeTrayKey);
        if (!f)
            return '';
        const d = state.directive;
        const hypObj = (d.pendingHypotheses || []).find((h) => h.key === f.key);
        const isHyp = f.tier === 'hypothesis' || Boolean(hypObj);
        const conflictObj = (d.conflicts || []).find((c) => c.key === f.key);
        const missingKeys = new Set((d.missingExceptions || []).map((m) => m.key));
        const nextBlank = (0, proseComposer_1.findNextUnfilledSlot)(doc, state, f.key);
        const remainCount = doc.allSlots.filter((s) => missingKeys.has(s.key) || s.tier === 'hypothesis').length;
        const reasonText = hypObj?.reason || f.claimReason || (f.evidenceQuote ? `原话：“${f.evidenceQuote}”` : '');
        const layerCls = `lp-tray-layer${isDesktop ? ' fixed-desktop' : ''}${frameMotion.trayJustOpened ? ' anim-sheet-open' : ''}`;
        const latestPhoto = snapThumbnails.length > 0 && (/图|名片|证件|发票/.test(f.sourceTag || '') || Boolean(snapThumbnails[snapThumbnails.length - 1]?.bboxes?.[f.key]))
            ? snapThumbnails[snapThumbnails.length - 1]
            : null;
        const fieldBbox = latestPhoto?.bboxes?.[f.key];
        const bboxHtml = fieldBbox
            ? `<span class="tray-photo-bbox" data-el="trayPhotoBbox" style="left:${(fieldBbox[0] * 100).toFixed(1)}%;top:${(fieldBbox[1] * 100).toFixed(1)}%;width:${(fieldBbox[2] * 100).toFixed(1)}%;height:${(fieldBbox[3] * 100).toFixed(1)}%;"></span>`
            : '';
        const isTextLikeTrayField = !conflictObj &&
            !(f.type === 'radioGroup' || f.type === 'checkboxGroup' || f.type === 'switch' || f.type === 'rate' || f.type === 'stepper' || f.type === 'imageUpload' || f.type === 'fileUpload' || (f.type === 'select' && f.options && f.options.length > 0));
        return (`<div class="${layerCls}" data-action="close-tray-backdrop" data-el="proseTrayLayer">` +
            '<div class="lp-tray" data-stop="true" data-el="proseTray">' +
            '<div class="m-sheet-grabber" data-role="sheet-grabber" aria-label="向下滑动关闭"><div class="m-sheet-handle"></div></div>' +
            '<div class="lp-tray-head">' +
            `<div style="display:flex;align-items:center;gap:7px;min-width:0;flex-wrap:wrap;"><h3 class="lp-tray-title">${esc(f.label)}</h3>${f.sourceTag ? `<span class="source-tag">${esc(f.sourceTag)}</span>` : ''}${remainCount > 1 ? `<span class="tray-progress-tag" data-el="trayAutoAdvanceTag">连填 · 剩 ${remainCount} 项</span>` : ''}</div>` +
            '<button type="button" class="ghost-btn subtle" data-action="close-tray" style="padding:4px 10px;flex-shrink:0;">完成</button>' +
            '</div>' +
            (latestPhoto
                ? '<div class="tray-photo-ref" data-el="trayPhotoRef">' +
                    `<div class="tray-photo-stage"><img src="${esc(latestPhoto.dataUrl)}" alt="${esc(latestPhoto.name)}" />${bboxHtml}</div>` +
                    `<div style="min-width:0;"><div style="font-size:12px;font-weight:700;color:var(--ink);">原图对照 · ${esc(latestPhoto.name)}</div><div style="font-size:11.5px;color:var(--muted);margin-top:2px;">${fieldBbox ? '绿框已定位该字段原图区域，有偏差直接改' : '对照识别原图，有单个字符偏差直接修改即可'}</div></div>` +
                    '</div>'
                : '') +
            (reasonText
                ? `<div style="font-size:12.5px;color:${isHyp ? 'var(--indigo-ink)' : 'var(--ink-2)'};background:${isHyp ? 'var(--indigo-bg)' : 'var(--surface-soft)'};padding:8px 11px;border-radius:10px;line-height:1.45;">${esc(reasonText)}</div>`
                : '') +
            (conflictObj
                ? '<div class="conflict-choices">' +
                    (conflictObj.alternatives || [])
                        .map((a) => `<button type="button" class="choice-btn" data-action="resolve-conflict" data-key="${esc(f.key)}" data-val="${esc(JSON.stringify(a.value))}"><div class="choice-val">${esc(a.displayValue)}</div><div class="choice-src">来自 ${esc(a.sourceHint)}</div></button>`)
                        .join('') +
                    '</div>'
                : (isHyp
                    ? '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                        `<button type="button" class="vn-confirm-btn" data-action="confirm-one-hyp" data-key="${esc(f.key)}" style="min-height:40px;flex:1;">${(0, icons_1.uiIcon)('check', { size: 14 })} 采用「${esc(hypObj?.displayValue || String(hypObj?.value ?? ''))}」</button>` +
                        `<button type="button" class="ghost-btn" data-action="reject-hyp" data-key="${esc(f.key)}" style="min-height:40px;color:var(--red-ink);border-color:#fecaca;">撤销</button>` +
                        '</div>'
                    : '') +
                    renderControlHtml(f, { inlineSaveBtn: true, fullWidth: true, enterKeyHint: nextBlank ? 'next' : 'done' }) +
                    (isTextLikeTrayField
                        ? `<button type="button" class="primary-btn full" data-action="commit-field" data-key="${esc(f.key)}" style="min-height:44px;">${nextBlank ? `确认并填「${esc(nextBlank.label)}」→` : '确认填入 ✓'}</button>`
                        : '')) +
            '<div class="lp-tray-foot">' +
            (policy.capabilities.relay && transport.createHandoff && (d.missingExceptions || []).length > 0 && !/(full_name|name|mobile|phone)/i.test(f.key)
                ? `<button type="button" class="ghost-btn subtle" data-action="open-para-relay" data-keys="${esc(f.key)}" data-role="协作同事" style="font-size:12px;padding:4px 8px;">${(0, icons_1.uiIcon)('relay', { size: 13 })} 甩给 TA 补这项</button>`
                : '<span></span>') +
            (nextBlank
                ? `<button type="button" class="ghost-btn" data-action="open-tray" data-key="${esc(nextBlank.key)}" style="font-size:12.5px;">跳过 → ${esc(nextBlank.label)}</button>`
                : '') +
            '</div></div></div>');
    }
    function isEnglishScene(st) {
        if (!st)
            return false;
        const sample = [
            st.scene?.title || '',
            ...(st.allGroups?.[0]?.fields || []).slice(0, 3).map((f) => f.label || ''),
        ].join(' ');
        return sample.trim().length > 0 && !/[\u4e00-\u9fff]/.test(sample);
    }
    function renderProseSignoffHtml(isMobile) {
        if (!state)
            return '';
        const readyForSignoff = state.directive.mode === 'sovereign_signoff' ||
            (state.directive.mode === 'micro_direct' &&
                (state.directive.missingExceptions || []).length === 0 &&
                (state.sovereignFields.length > 0 || (state.dossierFields || []).length > 0));
        if (!readyForSignoff)
            return '';
        const isEn = isEnglishScene(state);
        const agreeFields = state.sovereignFields.filter((f) => f.type === 'agreement');
        const sigFields = state.sovereignFields.filter((f) => f.type === 'signature');
        const submitAct = state.directive.mode === 'micro_direct' ? 'finalize-micro' : 'finalize';
        return ('<div class="lp-signoff-section" data-el="proseSignoff">' +
            `<div style="font-size:12.5px;font-weight:700;color:var(--green-ink);">${isEn ? '✓ All details complete — review and confirm below' : '✓ 整篇陈述已齐，请勾选并落款签字'}</div>` +
            agreeFields
                .map((af) => {
                const checked = af.value === true || af.value === 1 || af.value === '1';
                return `<label class="agree-row" style="background:var(--surface);color:var(--ink);"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? ' checked' : ''} /><span>${esc(af.props?.text || af.label)}</span></label>`;
            })
                .join('') +
            sigFields
                .map((sf) => '<div class="sig-box" style="background:var(--surface);color:var(--ink);"><div class="sig-head">' +
                `<span>${esc(sf.label)} *</span><div style="display:flex;gap:4px;">` +
                (isMobile
                    ? `<button type="button" class="ghost-btn subtle" data-action="open-sheet" data-sheet="signature" data-key="${esc(sf.key)}" style="padding:2px 8px;">${isEn ? '⛶ Expand' : '⛶ 放大签'}</button>`
                    : '') +
                `<button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">${isEn ? 'Clear' : '重写'}</button></div></div>` +
                `<canvas class="sig-canvas" id="sig_${esc(sf.key)}" data-sig-key="${esc(sf.key)}"></canvas></div>`)
                .join('') +
            (!isMobile ? `<button type="button" class="primary-btn full" data-action="${submitAct}">${esc(getSubmitCta(state))}</button>` : '') +
            '</div>');
    }
    function renderProseStartersHtml(isMobile) {
        if (!state || !demoExtras.enableSampleUtterances)
            return '';
        const d = state.directive;
        if (d.mode !== 'evidence_canvas' || (d.verifiedClaims || []).length > 0 || (d.pendingHypotheses || []).length > 0)
            return '';
        const sampleAct = isMobile ? 'use-sample-mobile' : 'use-sample';
        return ('<div class="lp-starter-strip" data-el="proseStarters">' +
            '<div class="lp-starter-label">体验示例口述：</div>' +
            '<div class="lp-starter-pills">' +
            (state.scene.id === 'credit_intake'
                ? '<button type="button" class="lp-starter-pill" data-action="use-half-sample">“我叫林小禾，我住在珠海”</button>'
                : '') +
            (state.scene.samplePasteText
                ? `<button type="button" class="lp-starter-pill" data-action="${sampleAct}">一口气口述 18 项</button>`
                : '') +
            (state.scene.id === 'credit_intake'
                ? '<button type="button" class="lp-starter-pill" data-action="use-live-entity-sample">反查单位：国家电网</button>'
                : '') +
            '</div></div>');
    }
    function renderProseDesktop() {
        if (!state)
            return '';
        const d = state.directive;
        const doc = buildProseDoc(state);
        const isComplete = Boolean(state.finalized) || (doc.settledCount >= doc.totalTracked && d.pendingHypotheses.length === 0 && d.conflicts.length === 0);
        const fin = state.finalized;
        const vaultBannerHtml = !fin ? `<div style="margin-bottom:14px;">${renderVaultEntryBanner()}</div>` : '';
        const recallHtml = !fin && d.mode === 'evidence_canvas' && d.recallCount > 0 && !vaultBannerHtml
            ? '<div class="recall-banner" style="margin-bottom:16px;">' +
                `<span>本机档案可一键写实 <strong>${d.recallCount}</strong> 处（${esc((d.recallLabels || []).slice(0, 4).join('、'))}）</span>` +
                '<button type="button" class="recall-btn" data-action="apply-recall">一键带入信中</button></div>'
            : '';
        const ledgerRows = fin
            ? (fin.provenanceLedger || [])
                .map((e) => {
                const f = state.allGroups.flatMap((g) => g.fields).find((x) => x.key === e.key);
                const val = f ? (showFullPii ? f.displayValue : f.maskedValue) : String(fin.data?.[e.key] ?? '');
                return `<tr><td>${esc(e.label)}</td><td><strong>${esc(val)}</strong></td><td>${esc(e.sourceSummary)}</td><td style="color:var(--muted);">${esc(e.reason)}</td></tr>`;
            })
                .join('')
            : '';
        const saveVaultCardHtml = fin
            ? '<div class="vault-save-card">' +
                `<span>${(0, icons_1.uiIcon)('vault', { size: 16 })} ${vaultSavedJustNow > 0 ? `已更新 ${vaultSavedJustNow} 项至本机资料袋（下次打开任意表可 1 秒复用）` : '将本次已核验的基础资料存入本机资料袋，下次填表 1 秒复用？'}</span>` +
                (vaultSavedJustNow > 0
                    ? `<span style="font-weight:700;">${(0, icons_1.uiIcon)('check', { size: 14 })} 已存</span>`
                    : '<button type="button" class="vn-confirm-btn" data-action="save-to-vault" style="padding:6px 12px;font-size:12px;">存入资料袋</button>') +
                '</div>'
            : '';
        return (vaultBannerHtml +
            recallHtml +
            `<article class="lp-stationery${isComplete ? ' complete' : ''}${frameMotion.welcomeJustEntered ? ' anim-welcome-in' : ''}" data-el="proseStationery">` +
            '<div class="lp-doc-head">' +
            '<div>' +
            `<h1 class="lp-doc-title">${esc(fin ? state.scene.issuedTitle : doc.title)}</h1>` +
            `<p class="lp-doc-sub">${esc(fin ? `全部必填项与本人签字已核验封箱 · ${new Date(fin.submittedAt).toLocaleTimeString('zh-CN')}` : doc.subtitle)}</p>` +
            '</div>' +
            '<div class="lp-doc-tools">' +
            (fin
                ? `<span class="lp-editorial-seal">${(0, icons_1.uiIcon)('seal', { size: 14 })} 已核验 · 落款签发</span>`
                : `<span class="vn-dossier-ratio${frameMotion.ratioJustIncreased ? ' anim-ratio-bump' : ''}">${doc.settledCount} / ${doc.totalTracked}</span>`) +
            `<button type="button" class="ghost-btn subtle" data-action="toggle-pii" style="padding:4px 9px;font-size:12px;">${(0, icons_1.uiIcon)(showFullPii ? 'eyeOff' : 'eye', { size: 13 })} ${showFullPii ? '隐号' : '明文'}</button>` +
            '</div></div>' +
            '<div style="margin-top:22px;display:flex;flex-direction:column;gap:14px;">' +
            renderActiveHandoffsBar() +
            renderProseParagraphsHtml(doc) +
            '</div>' +
            renderPipelineStripHtml() +
            (isEnriching ? '<div class="shimmer-row" style="margin-top:12px;"><span class="spinner"></span>正在核验地点与单位公开信息…</div>' : '') +
            renderProseStartersHtml(false) +
            (!fin ? renderProseSignoffHtml(false) : '') +
            (fin
                ? '<div class="lp-signoff-section">' +
                    saveVaultCardHtml +
                    `<button type="button" class="ghost-btn" data-action="toggle-ledger" style="width:fit-content;">${ledgerExpanded ? '收起信息来源记录 ▴' : `查看信息来源记录 (${fin.provenanceLedger?.length || 0}项) ▾`}</button>` +
                    (ledgerExpanded ? `<table class="ledger-table"><thead><tr><th>栏位</th><th>确认值</th><th>来源</th><th>依据</th></tr></thead><tbody>${ledgerRows}</tbody></table>` : '') +
                    '<div><button type="button" class="primary-btn" data-action="restart-scene">再写一份</button></div></div>'
                : '') +
            '</article>');
    }
    function renderProseDesktopDock() {
        if (!state || state.finalized)
            return '';
        const doc = buildProseDoc(state);
        const whisperHtml = renderProseWhisperHtml(doc);
        const showInputRow = policy.capabilities.voice || policy.capabilities.scan || policy.capabilities.textAssist;
        if (!whisperHtml && !showInputRow)
            return '';
        const ph = policy.copy.assistPlaceholder || '随口说一句或贴一段话，自动写进上方信里（Enter 发送）…';
        return ('<div class="lp-desktop-dock">' +
            '<div class="lp-desktop-dock-inner" data-el="dropZone">' +
            whisperHtml +
            (recording ? `<div style="padding:8px 12px 0;">${renderVoiceCapsuleHtml()}</div>` : '') +
            (showInputRow
                ? '<div class="lp-desktop-input-row">' +
                    (policy.capabilities.voice
                        ? `<button type="button" class="vn-tool-pill${recording ? ' recording' : ''}" data-action="toggle-voice">${(0, icons_1.uiIcon)(recording ? 'stop' : 'mic', { size: 14 })} ${recording ? '停止' : '说话'}</button>`
                        : '') +
                    (policy.capabilities.scan
                        ? `<button type="button" class="vn-tool-pill" data-action="open-scan-sheet">${(0, icons_1.uiIcon)('camera', { size: 14 })} 拍证件</button>`
                        : '') +
                    (policy.capabilities.textAssist
                        ? `<input type="text" data-el="proseDesktopInput" class="m-dock-inline-input" placeholder="${esc(ph)}" />` +
                            `<button type="button" class="m-dock-send" data-action="submit-prose-desktop" aria-label="发送"${busyLabel ? ' disabled' : ''}>${(0, icons_1.uiIcon)('send', { size: 15 })}</button>`
                        : '') +
                    '</div>'
                : '') +
            '</div></div>');
    }
    function renderProseMobileShell() {
        if (!state)
            return '';
        const d = state.directive;
        const fin = state.finalized;
        const doc = buildProseDoc(state);
        const canOneClickAdvance = !fin && d.conflicts.length === 0 && (d.missingExceptions || []).length === 0 && d.pendingHypotheses.length > 0;
        const canSwitchFlow = policy.allowedViews.includes('flow');
        const flowLabel = policy.copy.flowToggleLabel || '填写';
        const navRight = !fin
            ? '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">' +
                `<span class="vn-dossier-ratio${frameMotion.ratioJustIncreased ? ' anim-ratio-bump' : ''}" style="font-size:11.5px;padding:2px 8px;">${doc.settledCount}/${doc.totalTracked}</span>` +
                (d.mode !== 'sovereign_signoff' && canSwitchFlow
                    ? `<button type="button" class="m-nav-link" data-action="set-ui-mode" data-ui="flow" data-el="toggleViewBtn">${(0, icons_1.uiIcon)('layers', { size: 13 })} ${esc(flowLabel)}</button>`
                    : '') +
                '</div>'
            : `<span class="lp-editorial-seal" style="padding:2px 8px;font-size:11px;transform:none;">已落款</span>`;
        const vaultBannerHtml = !fin ? renderVaultEntryBanner() : '';
        const recallHtml = !fin && d.mode === 'evidence_canvas' && d.recallCount > 0 && !vaultBannerHtml
            ? `<div class="recall-banner" style="margin:0;padding:9px 12px;"><span style="font-size:12.5px;">档案可写实 <strong>${d.recallCount}</strong> 处</span><button type="button" class="recall-btn" data-action="apply-recall" style="min-height:32px;padding:4px 12px;">一键带入</button></div>`
            : '';
        const ledgerCards = fin
            ? (fin.provenanceLedger || [])
                .map((e) => {
                const f = state.allGroups.flatMap((g) => g.fields).find((x) => x.key === e.key);
                const val = f ? (showFullPii ? f.displayValue : f.maskedValue) : String(fin.data?.[e.key] ?? '');
                return `<div style="padding:9px 12px;border-bottom:1px solid var(--line);font-size:12px;"><div style="display:flex;justify-content:space-between;gap:8px;"><span style="color:var(--muted);">${esc(e.label)}</span><strong>${esc(val)}</strong></div><div style="color:var(--muted);margin-top:2px;font-size:11px;">${esc(e.sourceSummary)} · ${esc(e.reason)}</div></div>`;
            })
                .join('')
            : '';
        const bodyHtml = `<div class="lp-mobile-page${frameMotion.welcomeJustEntered ? ' anim-welcome-in' : ''}" data-el="proseMobilePage">` +
            '<div class="lp-doc-head">' +
            '<div style="min-width:0;">' +
            `<h1 class="lp-doc-title">${esc(fin ? state.scene.issuedTitle : doc.title)}</h1>` +
            `<p class="lp-doc-sub">${esc(fin ? `已核验封箱 · ${new Date(fin.submittedAt).toLocaleTimeString('zh-CN')}` : doc.subtitle)}</p>` +
            '</div>' +
            (fin
                ? `<span class="lp-editorial-seal">${(0, icons_1.uiIcon)('seal', { size: 13 })} 已落款</span>`
                : `<button type="button" class="ghost-btn subtle" data-action="toggle-pii" style="padding:4px 8px;font-size:11.5px;display:inline-flex;align-items:center;gap:4px;">${(0, icons_1.uiIcon)(showFullPii ? 'eyeOff' : 'eye', { size: 13 })} ${showFullPii ? '隐号' : '明文'}</button>`) +
            '</div>' +
            vaultBannerHtml +
            recallHtml +
            renderActiveHandoffsBar() +
            renderProseParagraphsHtml(doc) +
            renderPipelineStripHtml() +
            (isEnriching ? '<div class="shimmer-row"><span class="spinner"></span>正在核验地点与单位信息…</div>' : '') +
            renderProseStartersHtml(true) +
            (!fin ? renderProseSignoffHtml(true) : '') +
            (fin
                ? '<div class="lp-signoff-section">' +
                    '<div class="vault-save-card">' +
                    `<span>${(0, icons_1.uiIcon)('vault', { size: 15 })} ${vaultSavedJustNow > 0 ? `已存入本机资料袋（${vaultSavedJustNow} 项）` : '存入本机资料袋，下次 1 秒复用？'}</span>` +
                    (vaultSavedJustNow > 0
                        ? `<span style="font-weight:700;">${(0, icons_1.uiIcon)('check', { size: 14 })}</span>`
                        : '<button type="button" class="vn-confirm-btn" data-action="save-to-vault" style="padding:5px 11px;font-size:12px;">存入</button>') +
                    '</div>' +
                    `<button type="button" class="ghost-btn" data-action="toggle-ledger" style="min-height:40px;">${ledgerExpanded ? '收起信息来源记录 ▴' : `查看信息来源记录 (${fin.provenanceLedger?.length || 0}项) ▾`}</button>` +
                    (ledgerExpanded ? `<div class="card" style="overflow:hidden;">${ledgerCards}</div>` : '') +
                    '</div>'
                : '') +
            '</div>';
        const whisperHtml = !fin && !activeTrayKey ? renderProseWhisperHtml(doc) : '';
        const sovereignDone = areSovereignFieldsComplete(state);
        const hasSovereignStep = state.sovereignFields.some((sf) => sf.required);
        const dockHtml = fin
            ? '<button type="button" class="m-dock-cta" data-action="restart-scene">再写一份</button>'
            : d.mode === 'sovereign_signoff'
                ? hasSovereignStep && !sovereignDone
                    ? `<button type="button" class="m-dock-cta" data-action="open-signoff-sheet" data-el="openSignoffSheetBtn">核对无误，去签字落款 ↓</button>`
                    : `<button type="button" class="m-dock-cta ready-green" data-action="finalize" data-el="mobileFinalizeBtn">✓ ${esc(getSubmitCta(state))}</button>`
                : renderMobileVNextThumbDock(canOneClickAdvance);
        const now = new Date();
        const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        return ('<div class="m-preview-wrap"><div class="m-phone-frame">' +
            `<div class="m-status"><span>${clock}</span><div class="m-notch"></div><span>5G · 100%</span></div>` +
            '<div class="m-nav">' +
            '<button type="button" class="m-scene-btn" data-action="open-sheet" data-sheet="scene">' +
            '<span class="brand-dot" style="width:22px;height:22px;font-size:11px;border-radius:6px;flex-shrink:0;">智</span>' +
            `<span class="m-scene-name">${esc(state.scene.title)}</span><span style="font-size:11px;color:var(--muted);">▾</span></button>${navRight}</div>` +
            `<div class="lp-filament-track"><div class="lp-filament-fill" style="width:${fin ? 100 : Math.max(doc.settledCount > 0 ? 8 : 0, doc.percent)}%;"></div></div>` +
            `<div class="m-scroll" data-el="mobileScroll" style="padding:0;">${bodyHtml}</div>` +
            whisperHtml +
            `<div class="m-dock">${dockHtml}</div>` +
            (recording
                ? `<div class="m-voice-hud${voiceSlideCancel ? ' cancel' : ''}${frameMotion.hudJustOpened ? ' anim-hud-in' : ''}">` +
                    `<div class="m-voice-hud-top"><span class="live-dot"></span><span data-el="voiceClock">${formatClock(Date.now() - voiceStartAt)}</span></div>` +
                    '<div class="m-eq"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
                    `<div class="m-voice-hud-title">${voiceSlideCancel ? '松手取消录音' : '正在聆听…'}</div>` +
                    `<div class="m-voice-hud-live${voiceLiveText ? '' : ' empty'}" data-el="voiceLiveText">${voiceLiveText ? `${esc(voiceLiveText)}<span class="live-caret"></span>` : '请直接说话，字会写进信里…<span class="live-caret"></span>'}</div>` +
                    `<div class="m-voice-hud-sub">${voiceSlideCancel ? '已上滑至取消区' : voiceGesture ? '松开结束并落墨 · 上滑取消' : '说完点「⏹ 停止」落墨'}</div></div>`
                : '') +
            renderProseTrayHtml(doc, false) +
            renderMobileSheet() +
            '</div></div>');
    }
    /* ==================== Chromeless Embedded Shell (chrome: 'embedded' · 无壳嵌入宿主 App / 对话流) ==================== */
    function renderEmbeddedShell() {
        if (!state)
            return '';
        const d = state.directive;
        const fin = state.finalized;
        const isEn = isEnglishScene(state);
        const isDirect = state.scene.category === 'direct' &&
            uiExperience === 'flow' &&
            !policy.allowedViews.includes('prose') &&
            !policy.allowedViews.includes('classic');
        const classicNow = !isDirect && uiExperience === 'classic';
        const proseNow = !isDirect && !classicNow && isProseActive();
        const doc = buildProseDoc(state);
        const plan = (0, focusDeck_1.buildFocusDeckPlan)(state, { selectedChapterId, recentTouchedKeys, lastUtterance });
        const ctaText = getSubmitCta(state);
        if (fin) {
            const renderDefaultFin = () => '<div class="apf-embedded-wrap" data-el="embeddedRoot">' +
                '<div class="lp-stationery complete" style="padding:20px 18px;box-shadow:none;">' +
                '<div class="lp-doc-head" style="padding-bottom:10px;">' +
                `<div><h2 class="lp-doc-title" style="font-size:18px;">${esc(state.scene.issuedTitle)}</h2><p class="lp-doc-sub">${isEn ? 'Verified & synced to host' : '已核验回传宿主系统'} · ${new Date(fin.submittedAt).toLocaleTimeString(isEn ? 'en-US' : 'zh-CN')}</p></div>` +
                `<span class="lp-editorial-seal" style="font-size:11.5px;padding:3px 9px;">${(0, icons_1.uiIcon)('seal', { size: 13 })} ${isEn ? 'Sealed' : '已落款'}</span>` +
                '</div>' +
                `<div style="margin-top:14px;">${renderProseParagraphsHtml(doc)}</div>` +
                `<div style="margin-top:14px;"><button type="button" class="ghost-btn" data-action="restart-scene">${isEn ? 'Start Over' : '重新填写'}</button></div>` +
                '</div></div>';
            if (slotRenderers.renderFinalized) {
                const custom = slotRenderers.renderFinalized(state, {
                    state,
                    requestRender: () => render(),
                    renderDefault: renderDefaultFin,
                });
                if (custom !== null && custom !== undefined)
                    return custom;
            }
            return renderDefaultFin();
        }
        // 轻短表（1~5 项，如 AI 对话内嵌微卡）：零顶栏、零冗余，直接紧凑出字段与主按钮！
        if (isDirect) {
            const nonSovGroups = state.allGroups
                .map((g) => ({ ...g, fields: g.fields.filter((f) => !f.isSovereign && f.visible) }))
                .filter((g) => g.fields.length > 0);
            const agreeFields = state.sovereignFields.filter((f) => f.type === 'agreement');
            const sigFields = state.sovereignFields.filter((f) => f.type === 'signature');
            return ('<div class="apf-embedded-wrap" data-el="embeddedRoot">' +
                renderVaultEntryBanner() +
                renderConflictCard(d.conflicts) +
                '<div class="card" style="padding:var(--card-pad, 14px);">' +
                '<div class="field-stack" style="gap:var(--field-gap, 12px);">' +
                nonSovGroups
                    .flatMap((g) => g.fields)
                    .map((f) => '<div class="field-block">' +
                    `<div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ''}${f.sourceTag ? ` <span class="micro-src">${esc(f.sourceTag)}</span>` : ''}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ''}</div>` +
                    renderControlHtml(f) +
                    '</div>')
                    .join('') +
                agreeFields
                    .map((af) => {
                    const checked = af.value === true || af.value === 1 || af.value === '1';
                    return `<label class="agree-row" style="padding:9px 11px;margin:0;"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? ' checked' : ''} /><span>${esc(af.props?.text || af.label)}</span></label>`;
                })
                    .join('') +
                sigFields
                    .map((sf) => `<div class="sig-box"><div class="sig-head"><span>${esc(sf.label)} *</span><button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">重写</button></div><canvas class="sig-canvas" id="sig_${esc(sf.key)}" data-sig-key="${esc(sf.key)}" style="height:108px;"></canvas></div>`)
                    .join('') +
                '</div>' +
                '<div style="margin-top:14px;display:flex;gap:8px;align-items:center;">' +
                (policy.capabilities.scan
                    ? `<button type="button" class="ghost-btn" data-action="open-scan-sheet" style="min-height:40px;flex-shrink:0;">${(0, icons_1.uiIcon)('camera', { size: 15 })} 拍图</button>`
                    : '') +
                `<button type="button" class="primary-btn full" data-action="finalize-micro" style="min-height:40px;">${esc(ctaText)}</button>` +
                '</div></div></div>');
        }
        // 复杂表无壳嵌入（如银行 App 授信页内嵌）：紧凑进度条 + 焦点卡 / 言笺终审 / 全量清单 + 吸底多模态条
        const segs = plan.chapters
            .map((c) => {
            const isAct = plan.activeChapter?.id === c.id;
            const cls = c.isComplete ? ' done' : c.hypFields.length > 0 ? ' hyp' : isAct ? ' active' : '';
            return `<span class="m-wallet-seg${cls}" title="${esc(c.title)}"></span>`;
        })
            .join('');
        const canSwitchProse = policy.allowedViews.includes('prose') && policy.allowedViews.includes('flow');
        const proseLabel = policy.copy.proseToggleLabel || (isEn ? 'Prose Review' : '言笺核对');
        const flowLabel = policy.copy.flowToggleLabel || (isEn ? 'Focus Flow' : '聚焦填写');
        const topBar = '<div class="apf-emb-bar">' +
            `<div class="apf-emb-segs">${segs}</div>` +
            `<span class="vn-dossier-ratio" style="font-size:11.5px;padding:2px 8px;">${plan.settledCount}/${plan.totalTracked}</span>` +
            (classicNow
                ? `<span class="source-tag">${isEn ? 'Classic List' : '全量清单'}</span>`
                : d.mode !== 'sovereign_signoff'
                    ? canSwitchProse
                        ? `<button type="button" class="ghost-btn" data-action="set-ui-mode" data-ui="${proseNow ? 'flow' : 'prose'}" data-el="embToggleViewBtn" style="padding:4px 10px;font-size:12px;">${(0, icons_1.uiIcon)(proseNow ? 'layers' : 'doc', { size: 13 })} ${esc(proseNow ? flowLabel : proseLabel)}</button>`
                        : ''
                    : `<span class="source-tag">${isEn ? 'Final Review' : '终审核对'}</span>`) +
            '</div>';
        const renderEmbeddedConfidenceBadge = (f) => {
            if (f.tier === 'conflict') {
                return `<span class="apf-tier-badge conflict">${isEn ? '⚠ Conflict' : '⚠ 冲突待裁'}</span>`;
            }
            if (f.tier === 'hypothesis') {
                return `<span class="apf-tier-badge hyp">${isEn ? '✦ Inferred' : '✦ 推演待核'}</span>`;
            }
            if (f.tier === 'weak') {
                return `<span class="apf-tier-badge weak">${isEn ? '○ Weak hint' : '○ 弱建议'}</span>`;
            }
            if (f.tier === 'verified' && f.displayValue) {
                return `<span class="apf-tier-badge verified">${isEn ? '✓ Verified' : '✓ 已核验'}</span>`;
            }
            return f.sourceTag ? `<span class="micro-src">${esc(f.sourceTag)}</span>` : '';
        };
        const renderEmbeddedHypothesesBanner = () => {
            const hyps = d.pendingHypotheses || [];
            if (hyps.length === 0)
                return '';
            return ('<div class="apf-emb-hyp-card" data-el="embHypBanner">' +
                '<div class="apf-emb-hyp-head">' +
                `<span>${isEn ? `✦ Inferred (${hyps.length}) · Confirm or edit` : `✦ 关联推演（${hyps.length} 项）· 请核对`}</span>` +
                `<button type="button" class="vn-confirm-btn" data-action="confirm-all-hyps" style="min-height:28px;padding:3px 10px;font-size:11.5px;">${isEn ? '✓ Confirm All' : '✓ 全部确认'}</button>` +
                '</div>' +
                hyps
                    .map((h) => {
                    const bandLabel = h.confidenceBand === 'high' ? (isEn ? 'High' : '高置信') : (isEn ? 'Medium' : '中置信');
                    return ('<div class="apf-emb-hyp-row">' +
                        '<div class="apf-emb-hyp-info">' +
                        `<div class="apf-emb-hyp-main"><strong>${esc(h.label)}</strong>: <span>${esc(h.displayValue)}</span> <span class="apf-tier-badge hyp">${bandLabel}</span></div>` +
                        (h.reason ? `<div class="apf-emb-hyp-reason">${esc(h.reason)}</div>` : '') +
                        '</div>' +
                        '<div class="apf-emb-hyp-acts">' +
                        `<button type="button" class="vn-confirm-btn" data-action="confirm-one-hyp" data-key="${esc(h.key)}" style="min-height:28px;padding:3px 9px;font-size:11.5px;">✓</button>` +
                        `<button type="button" class="m-touch-mini" data-action="reject-hyp" data-key="${esc(h.key)}" style="min-height:28px;padding:3px 8px;">×</button>` +
                        '</div></div>');
                })
                    .join('') +
                '</div>');
        };
        const renderEmbeddedWeakSuggestions = () => {
            const weaks = d.weakSuggestions || [];
            if (weaks.length === 0)
                return '';
            return ('<div class="apf-weak-strip" data-el="embWeakStrip">' +
                `<div class="apf-weak-title">${isEn ? '○ Optional weak suggestions (low confidence · tap to adopt)' : '○ 可选弱建议（低置信 · 不预选，轻点采纳）'}</div>` +
                '<div class="apf-weak-pills">' +
                weaks
                    .map((w) => '<span class="apf-weak-pill">' +
                    `<button type="button" class="apf-weak-accept" data-action="confirm-one-hyp" data-key="${esc(w.key)}" title="${esc(w.reason || '')}">+ ${esc(w.label)}：<strong>${esc(w.displayValue)}</strong></button>` +
                    `<button type="button" class="apf-weak-dismiss" data-action="reject-hyp" data-key="${esc(w.key)}" aria-label="${isEn ? 'Dismiss' : '忽略'}">×</button>` +
                    '</span>')
                    .join('') +
                '</div></div>');
        };
        let mainBlock = '';
        if (classicNow) {
            const nonSovGroups = state.allGroups
                .map((g) => ({ ...g, fields: g.fields.filter((f) => !f.isSovereign && f.visible) }))
                .filter((g) => g.fields.length > 0);
            const agreeFields = state.sovereignFields.filter((f) => f.type === 'agreement');
            const sigFields = state.sovereignFields.filter((f) => f.type === 'signature');
            const groupsHtml = nonSovGroups
                .map((g) => '<div class="card apf-classic-group" style="padding:var(--card-pad, 15px);box-shadow:none;">' +
                `<div class="vn-focus-head" style="margin-bottom:10px;"><h3 class="vn-focus-title" style="font-size:14.5px;">${esc(g.title)}</h3><span style="font-size:11.5px;color:var(--muted);">${g.fields.length} ${isEn ? 'fields' : '项'}</span></div>` +
                '<div class="field-stack" style="gap:var(--field-gap, 12px);">' +
                g.fields
                    .map((f) => '<div class="field-block">' +
                    `<div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ''} ${renderEmbeddedConfidenceBadge(f)}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ''}</div>` +
                    renderControlHtml(f) +
                    '</div>')
                    .join('') +
                '</div></div>')
                .join('');
            const sovBlock = agreeFields.length > 0 || sigFields.length > 0
                ? '<div class="card" style="padding:var(--card-pad, 15px);box-shadow:none;display:flex;flex-direction:column;gap:10px;">' +
                    `<div style="font-size:12px;font-weight:700;color:var(--muted);">${isEn ? 'Sovereign Red Line · Human Confirmation Only' : '主权红线 · 仅限本人手动确认'}</div>` +
                    agreeFields
                        .map((af) => {
                        const checked = af.value === true || af.value === 1 || af.value === '1';
                        return `<label class="agree-row" style="padding:9px 11px;margin:0;"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? ' checked' : ''} /><span>${esc(af.props?.text || af.label)}</span></label>`;
                    })
                        .join('') +
                    sigFields
                        .map((sf) => `<div class="sig-box"><div class="sig-head"><span>${esc(sf.label)} *</span><button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">${isEn ? 'Clear' : '重写'}</button></div><canvas class="sig-canvas" id="sig_${esc(sf.key)}" data-sig-key="${esc(sf.key)}" style="height:108px;"></canvas></div>`)
                        .join('') +
                    `<button type="button" class="primary-btn full" data-action="finalize-micro" style="min-height:42px;">${esc(ctaText)}</button>` +
                    '</div>'
                : `<button type="button" class="primary-btn full" data-action="finalize-micro" style="min-height:42px;">${esc(ctaText)}</button>`;
            mainBlock =
                renderActiveHandoffsBar() +
                    renderConflictCard(d.conflicts) +
                    renderEmbeddedHypothesesBanner() +
                    renderEmbeddedWeakSuggestions() +
                    '<div class="apf-classic-stack" data-el="classicFormRoot" style="display:flex;flex-direction:column;gap:12px;">' +
                    groupsHtml +
                    sovBlock +
                    '</div>';
        }
        else if (proseNow) {
            mainBlock =
                renderConflictCard(d.conflicts) +
                    renderEmbeddedHypothesesBanner() +
                    renderEmbeddedWeakSuggestions() +
                    '<div class="lp-stationery" style="padding:18px 18px 20px;box-shadow:none;">' +
                    renderActiveHandoffsBar() +
                    renderProseParagraphsHtml(doc) +
                    renderProseSignoffHtml(false) +
                    '</div>';
        }
        else if (d.mode === 'sovereign_signoff') {
            // 当宿主禁用了 autoProseOnReady 或仅允许 flow 视图时，仍提供原生无壳终审落款卡
            mainBlock =
                renderEmbeddedWeakSuggestions() +
                    '<div class="card" style="padding:var(--card-pad, 16px);box-shadow:none;">' +
                    renderProseSignoffHtml(false) +
                    '</div>';
        }
        else {
            const activeChap = plan.activeChapter;
            const chapTabs = '<div class="m-vn-chap-scroll" style="padding:0;">' +
                plan.chapters
                    .map((c) => {
                    const isAct = activeChap?.id === c.id;
                    const remain = c.pendingFields.length + c.hypFields.length;
                    return `<button type="button" class="vn-chap-pill${isAct ? ' active' : c.isComplete ? ' done' : ''}" data-action="pick-chapter" data-chapter="${esc(c.id)}" style="padding:4px 10px;font-size:11.5px;"><span>${esc(c.title)}</span><span class="vn-chap-badge">${c.isComplete ? '✓' : remain}</span></button>`;
                })
                    .join('') +
                '</div>';
            const echo = plan.echo;
            const hasLiveContext = Boolean(activeChap && (activeChap.hypFields.length > 0 || activeChap.hasPartialHint || (plan.settledCount > 0 && recentTouchedKeys.size > 0)));
            const settledSummaryFields = (state.dossierFields || []).slice(0, 8);
            const fallbackPendingCard = '<div class="m-focus-card" style="box-shadow:none;" data-el="focusCard">' +
                '<div class="vn-focus-head" style="margin-bottom:4px;">' +
                `<h3 class="vn-focus-title" style="font-size:15px;">${isEn ? 'Extracted Dossier Summary' : '已自动填齐信息汇总'}</h3>` +
                `<span class="vn-dossier-ratio" style="font-size:11.5px;padding:2px 8px;">${plan.settledCount}/${plan.totalTracked}</span>` +
                '</div>' +
                (settledSummaryFields.length > 0
                    ? '<div class="verified-grid" style="border-top:none;padding:2px 0;background:transparent;grid-template-columns:1fr;">' +
                        settledSummaryFields
                            .map((sf) => '<div class="fact-chip" style="background:var(--surface-soft);border-color:var(--line);display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
                            `<span style="font-size:12px;color:var(--muted);">${esc(sf.label)}</span>` +
                            `<span style="font-size:13px;font-weight:600;color:var(--ink);text-align:right;">${esc(sf.maskedValue || sf.displayValue)}</span>` +
                            '</div>')
                            .join('') +
                        '</div>'
                    : '') +
                (canSwitchProse
                    ? `<button type="button" class="ghost-btn full" data-action="set-ui-mode" data-ui="prose" style="margin-top:4px;">${isEn ? 'Open Living Prose Review →' : '切换到言笺全文核对 →'}</button>`
                    : '') +
                renderProseSignoffHtml(false) +
                '</div>';
            const chapExtraFields = activeChap && activeChap.pendingFields.length === 0 && activeChap.hypFields.length === 0
                ? activeChap.fields
                : [];
            mainBlock =
                chapTabs +
                    renderActiveHandoffsBar() +
                    renderConflictCard(d.conflicts) +
                    renderEmbeddedWeakSuggestions() +
                    (activeChap
                        ? '<div class="m-focus-card" style="box-shadow:none;" data-el="focusCard">' +
                            '<div class="vn-focus-head" style="margin-bottom:0;">' +
                            `<h3 class="vn-focus-title" style="font-size:15px;">${esc(activeChap.title)}</h3>` +
                            '<div style="display:flex;align-items:center;gap:6px;">' +
                            `<span style="font-size:11.5px;color:var(--muted);">${isEn ? `${activeChap.pendingFields.length + activeChap.hypFields.length} left` : `剩 ${activeChap.pendingFields.length + activeChap.hypFields.length} 项`}</span>` +
                            (policy.capabilities.relay && transport.createHandoff && activeChap.pendingFields.length > 0 && isChapterDelegatable(activeChap)
                                ? `<button type="button" class="ghost-btn" data-action="open-para-relay" data-keys="${esc(activeChap.pendingFields.map((f) => f.key).join(','))}" data-role="${isEn ? 'Teammate' : '协作同事'}" data-el="embRelayBtn" style="padding:4px 9px;font-size:11.5px;">${(0, icons_1.uiIcon)('relay', { size: 12 })} ${isEn ? 'Delegate' : '甩给 TA'}</button>`
                                : '') +
                            '</div></div>' +
                            (echo && hasLiveContext
                                ? `<div class="vn-echo${activeChap.hypFields.length > 0 || activeChap.hasPartialHint ? ' cobalt' : ''}" style="padding:9px 11px;margin-bottom:0;">` +
                                    `<div class="vn-echo-head" style="font-size:12.5px;">${esc(echo.headline)}</div>` +
                                    (echo.detail ? `<div class="vn-echo-detail" style="font-size:12px;">${esc(echo.detail)}</div>` : '') +
                                    '</div>'
                                : '') +
                            activeChap.hypFields
                                .map((hf) => {
                                const hypObj = (d.pendingHypotheses || []).find((h) => h.key === hf.key);
                                const disp = hypObj?.displayValue || hf.displayValue || String(hypObj?.value ?? hf.value ?? '');
                                const reason = hypObj?.reason || hf.claimReason || (isEn ? 'Inferred' : '关联推演');
                                return ('<div class="vn-inline-hyp" style="padding:11px;margin-bottom:0;">' +
                                    `<div class="vn-inline-hyp-k">${isEn ? 'Suggested · ' : '顺手帮你补齐 · '}${esc(hf.label)}</div>` +
                                    `<div class="vn-inline-hyp-v" style="font-size:15px;">${esc(disp)}</div>` +
                                    `<div class="vn-inline-hyp-r">${esc(reason)}</div>` +
                                    '<div class="vn-inline-hyp-btns">' +
                                    `<button type="button" class="vn-confirm-btn" data-action="confirm-one-hyp" data-key="${esc(hf.key)}" style="min-height:34px;padding:5px 12px;">${isEn ? '✓ Confirm' : '✓ 对，就这个'}</button>` +
                                    `<button type="button" class="m-touch-mini" data-action="open-tray" data-key="${esc(hf.key)}">${isEn ? 'Edit' : '改'}</button>` +
                                    `<button type="button" class="m-touch-mini" data-action="reject-hyp" data-key="${esc(hf.key)}">×</button>` +
                                    '</div></div>');
                            })
                                .join('') +
                            (activeChap.pendingFields.length > 0 || chapExtraFields.length > 0
                                ? '<div class="field-stack" style="gap:var(--field-gap, 12px);">' +
                                    (activeChap.pendingFields.length > 0 ? activeChap.pendingFields : chapExtraFields)
                                        .map((f) => '<div class="field-block">' +
                                        `<div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ''}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ''}</div>` +
                                        renderControlHtml(f, { inlineSaveBtn: true }) +
                                        '</div>')
                                        .join('') +
                                    '</div>'
                                : '') +
                            '</div>'
                        : fallbackPendingCard);
        }
        const showAssistRow = policy.capabilities.scan || policy.capabilities.voice || policy.capabilities.textAssist;
        const assistPh = d.mode === 'sovereign_signoff'
            ? isEn
                ? 'Need a last-minute edit? Speak or type here…'
                : '还要补充或修改某一项？直接说或输入…'
            : policy.copy.assistPlaceholder ||
                (isEn ? 'Speak or paste details (e.g. "I\'m Alice, alice@acme.dev...")' : '贴一段话或说一句（如：出差去上海，高铁2人）…');
        const inlineAssist = showAssistRow
            ? '<div class="apf-emb-action-bar" data-el="dropZone">' +
                (policy.capabilities.scan
                    ? `<button type="button" class="m-fab" data-action="open-scan-sheet" data-el="embScanBtn" aria-label="${isEn ? 'Scan document or card' : '拍证件或名片'}" style="width:38px;height:38px;">${(0, icons_1.uiIcon)('camera', { size: 17 })}</button>`
                    : '') +
                (policy.capabilities.voice
                    ? `<button type="button" class="m-fab${recording ? ' recording' : ''}" data-action="toggle-voice" data-el="embVoiceBtn" aria-label="${isEn ? 'Voice input' : '说话输入'}" style="width:38px;height:38px;">${(0, icons_1.uiIcon)(recording ? 'stop' : 'mic', { size: 17 })}</button>`
                    : '') +
                (policy.capabilities.textAssist
                    ? `<input type="text" data-el="embeddedInlineInput" class="apf-emb-input" placeholder="${esc(assistPh)}" />` +
                        `<button type="button" class="m-dock-send" data-action="submit-embedded-inline" aria-label="${isEn ? 'Extract & Fill' : '整理填入'}" style="width:36px;height:36px;">${(0, icons_1.uiIcon)('send', { size: 15 })}</button>`
                    : '') +
                '</div>'
            : '';
        return ('<div class="apf-embedded-wrap" data-el="embeddedRoot">' +
            topBar +
            renderVaultEntryBanner() +
            mainBlock +
            renderPipelineStripHtml() +
            inlineAssist +
            '</div>');
    }
    /* ==================== vNext: Living Dossier + Contextual Focus Stage ==================== */
    function renderVNextLivingDossier(plan) {
        if (!state)
            return '';
        const d = state.directive;
        const hyps = d.pendingHypotheses || [];
        const hypByKey = new Map(hyps.map((h) => [h.key, h]));
        const evList = (d.evidenceList || []).filter((ev) => ev.kind !== 'manual_edit');
        const isAllReady = plan.pendingCount === 0 && hyps.length === 0 && d.conflicts.length === 0;
        const isWelcome = d.mode === 'evidence_canvas' && !selectedChapterId;
        const activeChapId = isWelcome ? '' : plan.activeChapter?.id || '';
        const sectionsHtml = plan.chapters
            .map((chap) => {
            const rowsHtml = chap.fields
                .map((f) => {
                const hypObj = hypByKey.get(f.key);
                const isHyp = f.tier === 'hypothesis' || Boolean(hypObj);
                const isConflict = f.tier === 'conflict';
                const isVerified = f.tier === 'verified' || Boolean(f.displayValue && !isHyp && !isConflict);
                const hasPartial = !isVerified && !isHyp && Boolean(f.claimReason && typeof f.value === 'string' && f.value.trim());
                const settledGlow = justSettledKeys.has(f.key) ? ' just-settled' : '';
                const inActiveChap = chap.id === activeChapId && !isVerified ? ' active-focus' : '';
                const cls = isConflict ? ' conflict' : isHyp ? ' hyp' : '';
                const dotCls = isConflict ? ' conflict' : isHyp ? ' hyp' : isVerified ? ' verified' : hasPartial ? ' partial' : '';
                const hypDisp = hypObj?.displayValue || f.displayValue || String(hypObj?.value ?? f.value ?? '');
                const displayVal = isVerified
                    ? showFullPii
                        ? f.displayValue
                        : f.maskedValue
                    : isHyp
                        ? hypDisp
                        : hasPartial
                            ? `${String(f.value)}…`
                            : '';
                const rowAction = isVerified || isHyp ? 'edit-inline' : 'focus-dossier-field';
                return (`<div class="vn-row${cls}${inActiveChap}${settledGlow}" data-action="${rowAction}" data-key="${esc(f.key)}" data-chapter="${esc(chap.id)}">` +
                    `<span class="vn-row-k"><span class="vn-dot${dotCls}"></span>${esc(f.label)}</span>` +
                    '<span class="vn-row-v">' +
                    (isVerified
                        ? `<span class="vn-val-text">${esc(displayVal)}</span>` +
                            (f.sourceTag ? `<span class="vn-row-meta">${esc(f.sourceTag)}</span>` : '')
                        : isHyp
                            ? `<span class="vn-val-hyp">${esc(displayVal)}</span><span class="vn-row-meta" style="color:var(--indigo-ink);">待确认推演</span>`
                            : hasPartial
                                ? `<span class="vn-val-partial">${esc(displayVal)}</span><span class="vn-row-meta">待补详细门牌</span>`
                                : '<span class="vn-val-empty">待补充</span>') +
                    '</span></div>' +
                    (editingKey === f.key && editingZone === 'dossier' ? `<div style="margin:6px 0 10px;">${renderInlineEditor(f.key)}</div>` : ''));
            })
                .join('');
            return ('<div class="vn-d-sec">' +
                `<div class="vn-d-sec-head" data-action="pick-chapter" data-chapter="${esc(chap.id)}">` +
                `<span>${esc(chap.title)}</span>` +
                `<span>${chap.isComplete ? '✓ 已齐' : `${chap.filledCount}/${chap.totalCount}`}</span></div>` +
                rowsHtml +
                '</div>');
        })
            .join('');
        const dossierTitle = state.scene.title.replace(/补充表$|表$/, '凭证');
        return (`<aside class="vn-dossier${isAllReady ? ' complete' : ''}" data-el="livingDossier">` +
            '<div class="vn-dossier-head">' +
            '<div class="vn-dossier-title-row">' +
            `<h2 class="vn-dossier-title">${esc(dossierTitle)}</h2>` +
            `<span class="vn-dossier-ratio${frameMotion.ratioJustIncreased ? ' anim-ratio-bump' : ''}">${plan.settledCount} / ${plan.totalTracked}</span>` +
            '</div>' +
            '<div class="vn-dossier-track">' +
            `<div class="vn-dossier-fill" style="width:${Math.max(plan.settledCount > 0 ? 10 : 0, plan.percent)}%;"></div>` +
            '</div>' +
            '<div class="vn-dossier-meta">' +
            `<span>${isAllReady ? '✓ 全部信息已就位，可签字封箱' : '实时凭证 · 点任意行直接修改或跳转'}</span>` +
            `<button type="button" class="ghost-btn subtle" data-action="toggle-pii" style="padding:2px 8px;font-size:11.5px;">${showFullPii ? '隐号' : '明文'}</button>` +
            '</div></div>' +
            (hyps.length > 0
                ? '<div class="vn-dossier-hyp-banner">' +
                    `<span>✦ ${hyps.length} 项智能推演待确认</span>` +
                    '<button type="button" class="vn-confirm-btn" data-action="confirm-all-hyps" style="padding:4px 10px;font-size:11.5px;">全部确认 ✓</button>' +
                    '</div>'
                : '') +
            `<div class="vn-dossier-body">${sectionsHtml}</div>` +
            '<div class="vn-dossier-foot">' +
            (evList.length > 0
                ? '<div class="vn-ev-pills">' +
                    evList
                        .slice(-4)
                        .map((ev) => `<span class="vn-ev-pill">${ev.kind === 'image' ? '📷 ' : ev.kind === 'handoff' ? '🤝 ' : '💬 '}${esc(ev.summary)}</span>`)
                        .join('') +
                    '</div>'
                : '<span style="font-size:11.5px;color:#8a8378;">每项来源自动留痕，提交前可随时核对</span>') +
            (renderTimingReceiptHtml() || '') +
            '</div></aside>');
    }
    function renderVNextComposer(opts = {}) {
        const compact = Boolean(opts.compact);
        const ph = opts.placeholder ||
            (compact
                ? '直接回答上面的问题，或跨题随口补充其他信息 / 拖入证件截图（Enter 发送）…'
                : '像和顾问聊天一样随口说说，或贴一段简介、拖入名片/证件截图（Enter 立即整理）…');
        return ('<div class="vn-composer" data-el="dropZone">' +
            `<textarea data-el="vnComposerInput" class="vn-composer-input${compact ? ' compact' : ''}" rows="${compact ? 2 : 3}" placeholder="${esc(ph)}"></textarea>` +
            renderVoiceCapsuleHtml() +
            '<div class="vn-composer-bar">' +
            '<div class="vn-composer-tools">' +
            `<button type="button" class="vn-tool-pill${recording ? ' recording' : ''}" data-action="toggle-voice">${recording ? '⏹ 停止并整理' : '🎙 点击说话'}</button>` +
            '<button type="button" class="vn-tool-pill" data-action="pick-file">📷 传证件 / 截图</button>' +
            `<span class="shortcut-tip">${compact ? 'Enter 发送 · 随时支持跨题口述' : 'Enter 立即整理 · 支持拖拽或 Cmd+V 贴图'}</span>` +
            '</div>' +
            `<button type="button" class="primary-btn" data-action="submit-vn-composer" style="padding:8px 18px;font-size:13px;"${busyLabel ? ' disabled' : ''}>${busyLabel ? '整理中…' : compact ? '补充 ↑' : '开始整理 ↑'}</button>` +
            '</div>' +
            renderPipelineStripHtml() +
            '</div>');
    }
    function renderVNextDesktop() {
        if (!state)
            return '';
        if (state.finalized)
            return renderDesktopFinalized();
        const d = state.directive;
        const plan = (0, focusDeck_1.buildFocusDeckPlan)(state, {
            selectedChapterId,
            recentTouchedKeys,
            lastUtterance,
        });
        // 1) 终局主权签字阶段：左侧签字仪式 + 右侧完整活凭证
        if (d.mode === 'sovereign_signoff') {
            const agreeFields = state.sovereignFields.filter((f) => f.type === 'agreement');
            const sigFields = state.sovereignFields.filter((f) => f.type === 'signature');
            const leftSignoff = '<div class="vn-left">' +
                '<div class="vn-card">' +
                '<div class="vn-kicker"><span class="vn-kicker-dot"></span>全部资料已收齐 · 最后一步</div>' +
                `<h1 class="vn-hero-title">核对右侧凭证并完成本人签字</h1>` +
                '<p class="vn-hero-sub">右侧任意一项仍可点击微调；确认无误后勾选并手写签字即可生成正式回执。</p>' +
                '<div class="sign-zone" style="padding:4px 0 0;">' +
                agreeFields
                    .map((af) => {
                    const checked = af.value === true || af.value === 1 || af.value === '1';
                    return `<label class="agree-row"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? ' checked' : ''} /><span>${esc(af.props?.text || af.label)}</span></label>`;
                })
                    .join('') +
                sigFields
                    .map((sf) => '<div class="sig-box">' +
                    `<div class="sig-head"><span>${esc(sf.label)} *（请在下方框内手写签名）</span><button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">重写</button></div>` +
                    `<canvas class="sig-canvas" id="sig_${esc(sf.key)}" data-sig-key="${esc(sf.key)}"></canvas></div>`)
                    .join('') +
                `<button type="button" class="primary-btn full" data-action="finalize">${esc(state.scene.submitCta)}</button>` +
                '</div></div></div>';
            return `<div class="vn-shell">${leftSignoff}${renderVNextLivingDossier(plan)}</div>`;
        }
        // 2) 直接进入单焦点推进态（零空屏等待：左侧可立即手填/拍图/口述，右侧活凭证实时同步）
        const activeChap = plan.activeChapter;
        const chapterRailHtml = '<div class="vn-chapter-rail" data-el="chapterRail">' +
            plan.chapters
                .map((c) => {
                const isAct = activeChap?.id === c.id;
                const remain = c.pendingFields.length + c.hypFields.length;
                const badge = c.isComplete ? '✓' : String(remain);
                return `<button type="button" class="vn-chap-pill${isAct ? ' active' : c.isComplete ? ' done' : ''}" data-action="pick-chapter" data-chapter="${esc(c.id)}"><span>${esc(c.title)}</span><span class="vn-chap-badge">${badge}</span></button>`;
            })
                .join('') +
            '</div>';
        const weakSuggestions = d.weakSuggestions || [];
        const weakHtml = weakSuggestions.length > 0
            ? '<div class="weak-divider" style="margin-top:16px;"><div class="weak-label">可选弱关联建议（默认不采用，点一下填入）：</div><div class="weak-list">' +
                weakSuggestions
                    .map((w) => `<button type="button" class="weak-pill" data-action="adopt-weak" data-key="${esc(w.key)}" title="${esc(w.reason)}">+ ${esc(w.label)}：${esc(w.displayValue)}</button>`)
                    .join('') +
                '</div></div>'
            : '';
        let focusCardHtml = '';
        if (activeChap) {
            const echo = plan.echo;
            const hasCobalt = activeChap.hypFields.length > 0 || activeChap.hasPartialHint;
            const echoHtml = echo
                ? `<div class="vn-echo${hasCobalt ? ' cobalt' : ''}" data-el="contextualEcho">` +
                    `<div class="vn-echo-top"><span class="vn-echo-head">${esc(echo.headline)}</span></div>` +
                    (echo.detail ? `<div class="vn-echo-detail">${esc(echo.detail)}</div>` : '') +
                    (echo.prompt ? `<div class="vn-echo-prompt">${esc(echo.prompt)}</div>` : '') +
                    '</div>'
                : '';
            const hypRowsHtml = activeChap.hypFields
                .map((hf) => {
                const hypObj = (d.pendingHypotheses || []).find((h) => h.key === hf.key);
                const disp = hypObj?.displayValue || hf.displayValue || String(hf.value ?? '');
                const reason = hypObj?.reason || hf.claimReason || '根据上下文推演';
                return (`<div class="vn-inline-hyp${frameMotion.newlyArrivedHypKeys.has(hf.key) ? ' anim-hyp-reveal' : ''}" data-el="focusHypothesis">` +
                    '<div class="vn-inline-hyp-top">' +
                    '<div>' +
                    `<div class="vn-inline-hyp-k">✦ 顺手帮你补齐 · ${esc(hf.label)}</div>` +
                    `<div class="vn-inline-hyp-v">${esc(disp)}</div>` +
                    `<div class="vn-inline-hyp-r">${esc(reason)}</div>` +
                    '</div>' +
                    '<div class="vn-inline-hyp-btns">' +
                    `<button type="button" class="vn-confirm-btn" data-action="confirm-one-hyp" data-key="${esc(hf.key)}">✓ 对，就这个</button>` +
                    `<button type="button" class="mini-btn" data-action="edit-inline" data-zone="focus" data-key="${esc(hf.key)}">✎ 修改</button>` +
                    `<button type="button" class="mini-btn danger" data-action="reject-hyp" data-key="${esc(hf.key)}">×</button>` +
                    '</div></div>' +
                    (editingKey === hf.key && editingZone === 'focus' ? renderInlineEditor(hf.key) : '') +
                    '</div>');
            })
                .join('');
            const fieldsToShow = activeChap.pendingFields.length > 0 ? activeChap.pendingFields : [];
            const fieldsHtml = fieldsToShow.length > 0
                ? '<div class="field-stack">' +
                    fieldsToShow
                        .map((f) => '<div class="field-block">' +
                        `<div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ''}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ''}</div>` +
                        (f.tier === 'empty' && f.claimReason && f.claimReason !== echo?.detail ? `<div style="font-size:12px;color:var(--accent);margin:-2px 0 4px;">✦ ${esc(f.claimReason)}</div>` : '') +
                        renderControlHtml(f, { inlineSaveBtn: true }) +
                        '</div>')
                        .join('') +
                    '</div>'
                : '';
            const nextIncomplete = plan.chapters.find((c) => !c.isComplete && c.id !== activeChap.id);
            const canFinishToSignoff = d.conflicts.length === 0 && (d.missingExceptions || []).length === 0 && (d.pendingHypotheses || []).length > 0;
            focusCardHtml =
                `<div class="vn-card${frameMotion.chapterJustChanged ? ' anim-card-glide' : ''}" data-el="focusCard">` +
                    '<div class="vn-focus-head">' +
                    `<h2 class="vn-focus-title">${esc(activeChap.title)}</h2>` +
                    `<span style="font-size:12px;color:#78716c;">本组只需处理 ${activeChap.pendingFields.length + activeChap.hypFields.length} 项</span>` +
                    '</div>' +
                    echoHtml +
                    hypRowsHtml +
                    fieldsHtml +
                    (isEnriching ? '<div class="shimmer-row" style="margin-top:12px;"><span class="spinner"></span>正在自动核验地点与单位信息…</div>' : '') +
                    weakHtml +
                    '<div class="vn-focus-foot">' +
                    (transport.createHandoff && (d.missingExceptions || []).length > 0
                        ? '<button type="button" class="ghost-btn" data-action="open-delegate">↗ 转给同事补填</button>'
                        : '<span></span>') +
                    (canFinishToSignoff
                        ? `<button type="button" class="primary-btn" data-action="confirm-all-hyps">确认全部推演并前往签字 →</button>`
                        : nextIncomplete
                            ? `<button type="button" class="ghost-btn" data-action="pick-chapter" data-chapter="${esc(nextIncomplete.id)}">先看下一组：${esc(nextIncomplete.title)} →</button>`
                            : '') +
                    '</div></div>';
        }
        else if ((d.pendingHypotheses || []).length > 0) {
            focusCardHtml =
                `<div class="vn-card${frameMotion.chapterJustChanged ? ' anim-card-glide' : ''}" data-el="focusCard">` +
                    '<div class="vn-kicker"><span class="vn-kicker-dot"></span>信息已全部收齐</div>' +
                    `<h2 class="vn-hero-title" style="font-size:21px;">核对最后 ${d.pendingHypotheses.length} 项智能推演即可签字</h2>` +
                    '<p class="vn-hero-sub">右侧活凭证里已用蓝色标出所有推演项，确认无误一键进入签字。</p>' +
                    `<button type="button" class="primary-btn full" data-action="confirm-all-hyps">确认上述 ${d.pendingHypotheses.length} 项推演并前往签字 →</button>` +
                    '</div>';
        }
        const leftStage = '<div class="vn-left">' +
            renderVaultEntryBanner() +
            chapterRailHtml +
            renderActiveHandoffsBar() +
            renderConflictCard(d.conflicts) +
            focusCardHtml +
            renderVNextComposer({ compact: true }) +
            '</div>';
        return `<div class="vn-shell">${leftStage}${renderVNextLivingDossier(plan)}</div>`;
    }
    /* ==================== Mobile Renderers ==================== */
    function renderMobileSheet() {
        if (!activeSheet || !state)
            return '';
        const allFields = state.allGroups.flatMap((g) => g.fields);
        let title = '';
        let body = '';
        if (activeSheet.type === 'scan') {
            title = '拍证件 / 名片 / 发票识别';
            body = renderScanSheetBody();
        }
        else if (activeSheet.type === 'vault') {
            title = '本机资料袋 · 授权填入';
            body = renderVaultConsentBody();
        }
        else if (activeSheet.type === 'relay_sim') {
            title = '受邀协作微卡（对方视角）';
            body = renderRelaySimulatorBody();
        }
        else if (activeSheet.type === 'scene') {
            title = '切换填写场景';
            const evScenes = state.scenes.filter((s) => s.category === 'evidence');
            const dirScenes = state.scenes.filter((s) => s.category === 'direct');
            body =
                '<div style="font-size:12px;color:var(--muted);font-weight:600;">中长表 / 材料驱动（零空白体验）</div>' +
                    evScenes
                        .map((s) => `<button type="button" class="m-scene-opt${s.id === state.scene.id ? ' active' : ''}" data-action="pick-scene" data-scene="${esc(s.id)}"><div><div class="m-scene-opt-title">${esc(s.menuLabel)}</div><div class="m-scene-opt-badge">${esc(s.badge)}</div></div>${s.id === state.scene.id ? '<span style="font-weight:700;">✓</span>' : ''}</button>`)
                        .join('') +
                    '<div style="font-size:12px;color:var(--muted);font-weight:600;margin-top:4px;">轻短表直达（零阻力）</div>' +
                    dirScenes
                        .map((s) => `<button type="button" class="m-scene-opt${s.id === state.scene.id ? ' active' : ''}" data-action="pick-scene" data-scene="${esc(s.id)}"><div><div class="m-scene-opt-title">${esc(s.menuLabel)}</div><div class="m-scene-opt-badge">${esc(s.badge)}</div></div>${s.id === state.scene.id ? '<span style="font-weight:700;">✓</span>' : ''}</button>`)
                        .join('') +
                    (state.hasSavedProfile
                        ? '<button type="button" class="ghost-btn" data-action="clear-profile" style="margin-top:6px;min-height:42px;">清空本机保存的通用档案</button>'
                        : '');
        }
        else if (activeSheet.type === 'dossier') {
            const plan = (0, focusDeck_1.buildFocusDeckPlan)(state, { selectedChapterId, recentTouchedKeys, lastUtterance });
            const hyps = state.directive.pendingHypotheses || [];
            const hypByKey = new Map(hyps.map((h) => [h.key, h]));
            title = `实时活凭证 (${plan.settledCount}/${plan.totalTracked})`;
            body =
                '<div style="display:flex;justify-content:space-between;align-items:center;">' +
                    '<span style="font-size:12.5px;color:var(--muted);">轻点任意一项可直接修改或跳到该组</span>' +
                    `<button type="button" class="ghost-btn" data-action="toggle-pii">${showFullPii ? '隐藏号码' : '明文'}</button></div>` +
                    (hyps.length > 0
                        ? `<div class="vn-dossier-hyp-banner" style="border-radius:12px;border:1px solid var(--indigo-line);"><span>✦ ${hyps.length} 项智能推演待确认</span><button type="button" class="vn-confirm-btn" data-action="confirm-all-hyps" style="padding:5px 12px;font-size:12px;">全部确认 ✓</button></div>`
                        : '') +
                    plan.chapters
                        .map((chap) => '<div class="card" style="overflow:hidden;">' +
                        `<div style="padding:8px 14px;background:#faf8f2;border-bottom:1px solid var(--line);font-size:12px;font-weight:700;color:#6b655c;display:flex;justify-content:space-between;"><span>${esc(chap.title)}</span><span>${chap.isComplete ? '✓ 已齐' : `${chap.filledCount}/${chap.totalCount}`}</span></div>` +
                        chap.fields
                            .map((f) => {
                            const hypObj = hypByKey.get(f.key);
                            const isHyp = f.tier === 'hypothesis' || Boolean(hypObj);
                            const isVerified = f.tier === 'verified' || Boolean(f.displayValue && !isHyp);
                            const disp = isVerified
                                ? showFullPii
                                    ? f.displayValue
                                    : f.maskedValue
                                : isHyp
                                    ? hypObj?.displayValue || f.displayValue || String(hypObj?.value ?? f.value ?? '')
                                    : '待补充';
                            return (`<button type="button" class="m-list-row" data-action="${isVerified || isHyp ? 'open-sheet' : 'focus-dossier-field'}" data-sheet="edit" data-key="${esc(f.key)}" data-chapter="${esc(chap.id)}">` +
                                `<span class="m-list-k">${esc(f.label)}</span>` +
                                `<span class="m-list-r"><span class="m-list-r-top"><span class="m-list-v" style="${!isVerified && !isHyp ? 'color:#a8a29e;font-weight:400;' : isHyp ? 'color:var(--indigo-ink);' : ''}">${esc(disp)}</span>${f.sourceTag ? `<span class="source-tag">${esc(f.sourceTag)}</span>` : ''}</span></span></button>`);
                        })
                            .join('') +
                        '</div>')
                        .join('');
        }
        else if (activeSheet.type === 'facts') {
            const facts = state.directive.verifiedClaims || [];
            const evList = (state.directive.evidenceList || []).filter((ev) => ev.kind !== 'manual_edit');
            const map = new Map(allFields.map((f) => [f.key, f]));
            title = `已核验事实 (${facts.length} 项)`;
            body =
                '<div style="display:flex;justify-content:space-between;align-items:center;">' +
                    '<span style="font-size:12.5px;color:var(--muted);">轻点任意一项可直接修改</span>' +
                    `<button type="button" class="ghost-btn" data-action="toggle-pii">${showFullPii ? '隐藏完整号码' : '显示完整号码'}</button></div>` +
                    (evList.length > 0
                        ? '<div class="m-evidence-strip">' +
                            evList.map((ev) => `<span class="m-evidence-chip">${ev.kind === 'image' ? '📷 ' : ev.kind === 'handoff' ? '🤝 ' : '💬 '}${esc(ev.summary)}</span>`).join('') +
                            '</div>'
                        : '') +
                    '<div class="card" style="overflow:hidden;">' +
                    facts
                        .map((c) => {
                        const f = map.get(c.key);
                        const disp = f ? (showFullPii ? f.displayValue : f.maskedValue) : c.displayValue;
                        const quote = c.evidenceQuote || f?.evidenceQuote;
                        return (`<button type="button" class="m-list-row" data-action="open-sheet" data-sheet="edit" data-key="${esc(c.key)}">` +
                            `<span class="m-list-k">${esc(c.label)}</span>` +
                            '<span class="m-list-r">' +
                            `<span class="m-list-r-top"><span class="m-list-v">${esc(disp)}</span><span class="source-tag">${esc(c.sourceTag || '已核验')}</span></span>` +
                            (quote ? `<span class="fact-quote">原话：“${esc(quote)}”</span>` : '') +
                            '</span></button>');
                    })
                        .join('') +
                    '</div>';
        }
        else if (activeSheet.type === 'edit') {
            const f = allFields.find((x) => x.key === activeSheet.key);
            if (!f)
                return '';
            const isHyp = state.directive.pendingHypotheses.some((h) => h.key === f.key);
            title = `修改「${f.label}」`;
            body =
                (f.claimReason ? `<div style="font-size:12.5px;color:var(--indigo-ink);background:var(--indigo-bg);padding:8px 12px;border-radius:10px;">依据：${esc(f.claimReason)}</div>` : '') +
                    renderControlHtml(f, { inlineSaveBtn: true }) +
                    (isHyp ? `<button type="button" class="ghost-btn" data-action="reject-hyp" data-key="${esc(f.key)}" style="min-height:42px;color:var(--red-ink);border-color:#fecaca;">撤销这条推演</button>` : '');
        }
        else if (activeSheet.type === 'paste') {
            title = state.directive.mode === 'evidence_canvas' ? '贴一段文字或自我介绍' : '补充一句或粘贴新材料';
            body =
                '<textarea data-el="mobilePasteText" class="canvas-textarea" style="min-height:116px;font-size:15px;" placeholder="把微信简介、聊天记录或补充说明贴在这里…"></textarea>' +
                    (state.scene.samplePasteText
                        ? `<button type="button" class="sample-pill" data-action="use-sample-mobile" style="min-height:42px;text-align:left;">✦ ${esc(state.scene.samplePasteLabel || '填入示例口述')}</button>`
                        : '') +
                    (state.scene.id === 'credit_intake'
                        ? '<button type="button" class="sample-pill" data-action="use-live-entity-sample" style="min-height:42px;text-align:left;">🌐 试试联网反查陌生企业：国家电网（自动识别总部与国企性质）</button>'
                        : '') +
                    '<button type="button" class="primary-btn full" data-action="submit-mobile-paste" style="min-height:46px;">开始整理 →</button>';
        }
        else if (activeSheet.type === 'signature') {
            const key = activeSheet.key || 'signature';
            title = '放大手写签名';
            body =
                '<div class="sig-box">' +
                    `<div class="sig-head"><span>请用手指在下方空白处从容书写</span><button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(key)}">重写</button></div>` +
                    `<canvas class="sig-canvas" id="sig_sheet_${esc(key)}" data-sig-key="${esc(key)}" style="height:220px;"></canvas></div>` +
                    '<button type="button" class="primary-btn full" data-action="close-sheet" style="min-height:46px;">完成签名</button>';
        }
        else if (activeSheet.type === 'signoff') {
            const agreeFields = state.sovereignFields.filter((f) => f.type === 'agreement');
            const sigFields = state.sovereignFields.filter((f) => f.type === 'signature');
            const readyNow = areSovereignFieldsComplete(state);
            title = '核验落款与签字';
            body =
                '<div style="font-size:12.5px;color:var(--green-ink);background:var(--green-bg);border:1px solid var(--green-line);padding:9px 12px;border-radius:11px;">✓ 全部信息已核验齐备，完成下方勾选与签字即可正式提交</div>' +
                    agreeFields
                        .map((af) => {
                        const checked = af.value === true || af.value === 1 || af.value === '1';
                        return `<label class="agree-row" style="margin:0;"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? ' checked' : ''} /><span>${esc(af.props?.text || af.label)}</span></label>`;
                    })
                        .join('') +
                    sigFields
                        .map((sf) => '<div class="sig-box">' +
                        `<div class="sig-head"><span>${esc(sf.label)} *</span><button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">重写</button></div>` +
                        `<canvas class="sig-canvas" id="sig_drawer_${esc(sf.key)}" data-sig-key="${esc(sf.key)}" style="height:170px;"></canvas></div>`)
                        .join('') +
                    `<button type="button" class="primary-btn full${readyNow ? ' ready-green' : ''}" data-action="finalize" data-el="signoffDrawerSubmitBtn" style="min-height:48px;">${readyNow ? `✓ ${esc(getSubmitCta(state))}` : '勾选并签字后确认提交'}</button>`;
        }
        else if (activeSheet.type === 'handoff') {
            title = '转给同事补填（隐私隔离）';
            body = renderDelegateFormHtml();
        }
        return (`<div class="m-sheet-layer${frameMotion.sheetJustOpened ? ' anim-sheet-open' : ''}" data-action="sheet-backdrop">` +
            '<div class="m-sheet" data-stop="true" data-el="mobileSheet">' +
            '<div class="m-sheet-grabber" data-role="sheet-grabber" aria-label="向下滑动关闭"><div class="m-sheet-handle"></div></div>' +
            `<div class="m-sheet-head"><h3 class="m-sheet-title">${esc(title)}</h3><button type="button" class="ghost-btn subtle" data-action="close-sheet" style="padding:4px 10px;">完成</button></div>` +
            `<div class="m-sheet-body">${body}</div></div></div>`);
    }
    function renderMobileHypothesesCard(d) {
        const hyps = d.pendingHypotheses || [];
        const weaks = d.weakSuggestions || [];
        if (hyps.length === 0 && weaks.length === 0 && !isEnriching)
            return '';
        return ('<div class="m-hypo-card">' +
            '<div class="hypo-head" style="margin-bottom:8px;">' +
            `<div><div class="hypo-title">✦ 帮你推演了 ${hyps.length} 项</div><div class="hypo-sub">${hyps.length > 0 ? '点「改」可呼出底部面板微调' : '以下为弱关联建议，按需点选'}</div></div>` +
            (hyps.length > 0 ? '<button type="button" class="confirm-all-btn" data-action="confirm-all-hyps" style="min-height:34px;">都对 ✓</button>' : '') +
            '</div>' +
            (hyps.length > 0
                ? '<div class="hypo-list">' +
                    hyps
                        .map((h) => '<div class="m-hypo-row"><div class="m-hypo-top">' +
                        `<div class="m-hypo-kv"><span class="m-hypo-k">${esc(h.label)}</span><span class="m-hypo-v">${esc(h.displayValue)}</span></div>` +
                        '<div style="display:flex;gap:6px;">' +
                        `<button type="button" class="m-touch-mini" data-action="open-sheet" data-sheet="edit" data-key="${esc(h.key)}">改</button>` +
                        `<button type="button" class="m-touch-mini" data-action="reject-hyp" data-key="${esc(h.key)}">×</button>` +
                        `</div></div><div class="m-hypo-reason">· ${esc(h.reason)}</div></div>`)
                        .join('') +
                    '</div>'
                : '') +
            (isEnriching ? '<div class="shimmer-row"><span class="spinner"></span>正在补充办公所在地与单位性质…</div>' : '') +
            (weaks.length > 0
                ? '<div class="weak-divider"><div class="weak-label">可选弱建议（默认不采用，点一下填入）：</div><div class="weak-list">' +
                    weaks.map((w) => `<button type="button" class="weak-pill" data-action="adopt-weak" data-key="${esc(w.key)}">+ ${esc(w.label)}：${esc(w.displayValue)}</button>`).join('') +
                    '</div></div>'
                : '') +
            '</div>');
    }
    function renderMobileWalletBar(plan) {
        if (!state)
            return '';
        const activeChap = plan.activeChapter;
        const activeId = activeChap?.id || '';
        const segs = plan.chapters
            .map((c) => {
            const cls = c.isComplete ? ' done' : c.hypFields.length > 0 ? ' hyp' : c.id === activeId ? ' active' : '';
            const sweep = frameMotion.newlyCompletedChapIds.has(c.id) ? ' anim-seg-sweep' : '';
            return `<span class="m-wallet-seg${cls}${sweep}" title="${esc(c.title)}"></span>`;
        })
            .join('');
        const chapPills = '<div class="m-vn-chap-scroll" data-el="chapterRail">' +
            plan.chapters
                .map((c) => {
                const isAct = activeChap?.id === c.id;
                const remain = c.pendingFields.length + c.hypFields.length;
                return `<button type="button" class="vn-chap-pill${isAct ? ' active' : c.isComplete ? ' done' : ''}" data-action="pick-chapter" data-chapter="${esc(c.id)}" style="padding:4px 10px;font-size:11.5px;"><span>${esc(c.title)}</span><span class="vn-chap-badge">${c.isComplete ? '✓' : remain}</span></button>`;
            })
                .join('') +
            '</div>';
        return ('<div class="m-vnext-compact">' +
            '<button type="button" class="m-vnext-compact-top" data-el="mobileWalletBar" data-action="open-sheet" data-sheet="dossier">' +
            `<div class="m-vnext-compact-segs">${segs}</div>` +
            `<span class="vn-dossier-ratio${frameMotion.ratioJustIncreased ? ' anim-ratio-bump' : ''}" style="font-size:11.5px;padding:2px 8px;">${plan.settledCount}/${plan.totalTracked} ▾</span>` +
            '</button>' +
            chapPills +
            '</div>');
    }
    function renderMobileVNextThumbDock(canOneClickAdvance) {
        if (!state)
            return '';
        const d = state.directive;
        const voiceBtn = policy.capabilities.voice
            ? `<button type="button" class="m-fab m-omni-mic${recording ? ' recording' : ''}" data-role="hold-voice" aria-label="按住或点按说话">${(0, icons_1.uiIcon)(recording ? 'stop' : 'mic', { size: 19 })}</button>`
            : '';
        const scanBtn = policy.capabilities.scan
            ? `<button type="button" class="m-fab" data-action="open-scan-sheet" aria-label="拍证件或名片">${(0, icons_1.uiIcon)('camera', { size: 19 })}</button>`
            : '';
        if (canOneClickAdvance) {
            return `${scanBtn}<button type="button" class="m-dock-cta" data-action="confirm-all-hyps">确认 ${d.pendingHypotheses.length} 项推演并核对签字 →</button>${voiceBtn}`;
        }
        if (d.conflicts.length > 0) {
            return `${scanBtn}<button type="button" class="m-dock-cta amber" disabled>先裁决上方 ${d.conflicts.length} 处冲突</button>${voiceBtn}`;
        }
        if (!policy.capabilities.textAssist && !policy.capabilities.scan && !policy.capabilities.voice)
            return '';
        if (!policy.capabilities.textAssist && policy.capabilities.voice) {
            return (scanBtn +
                `<button type="button" class="m-hold-voice${recording ? ' recording' : ''}" data-role="hold-voice">${(0, icons_1.uiIcon)(recording ? 'stop' : 'mic', { size: 17 })}<span>${recording ? (voiceSlideCancel ? '松开手指 · 取消录音' : '松开整理 · 上滑取消') : '按住说话 · 随口填'}</span></button>`);
        }
        const ph = policy.copy.assistPlaceholder || (policy.capabilities.voice ? '贴一段话，或点右侧说话…' : '输入或贴一段话自动拆填…');
        return (scanBtn +
            '<div class="m-omni-pill" data-el="mobileOmnibar">' +
            `<input type="text" data-el="mobileInlineInput" class="m-omni-input" enterkeyhint="send" placeholder="${esc(ph)}" />` +
            `<button type="button" class="m-omni-send" data-action="submit-mobile-inline" aria-label="发送整理"${busyLabel ? ' disabled' : ''}>${(0, icons_1.uiIcon)('send', { size: 15 })}</button>` +
            '</div>' +
            voiceBtn);
    }
    function renderMobileShell() {
        if (!state)
            return '';
        const mode = state.directive.mode;
        const flowOn = isFlowActive();
        let navRight = '';
        if (!state.finalized) {
            if (state.scene.category === 'evidence' && !state.forceAllFieldsView && policy.allowedViews.includes('prose')) {
                navRight =
                    '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">' +
                        `<button type="button" class="m-nav-link" data-action="set-ui-mode" data-ui="prose" data-el="toggleViewBtn">${(0, icons_1.uiIcon)('doc', { size: 13 })} ${esc(policy.copy.proseToggleLabel || '言笺核对')}</button>` +
                        '</div>';
            }
            else if (state.forceAllFieldsView && state.scene.category === 'evidence') {
                navRight = '<button type="button" class="m-nav-link" data-action="toggle-all" data-force="false">← 返回</button>';
            }
        }
        let stickyTop = '';
        let body = '';
        let dock = '';
        const d = state.directive;
        if (state.finalized) {
            const fin = state.finalized;
            const ledgerCards = (fin.provenanceLedger || [])
                .map((e) => {
                const f = state.allGroups.flatMap((g) => g.fields).find((x) => x.key === e.key);
                const val = f ? (showFullPii ? f.displayValue : f.maskedValue) : String(fin.data?.[e.key] ?? '');
                return `<div style="padding:10px 14px;border-bottom:1px solid var(--line);font-size:12.5px;"><div style="display:flex;justify-content:space-between;gap:8px;"><span style="color:var(--muted);">${esc(e.label)}</span><strong>${esc(val)}</strong></div><div style="color:var(--muted);margin-top:3px;font-size:11.5px;">${esc(e.sourceSummary)} · ${esc(e.reason)}</div></div>`;
            })
                .join('');
            body =
                '<div class="card" style="overflow:hidden;"><div class="receipt-hero" style="padding:22px 16px 16px;"><div class="receipt-check">✓</div>' +
                    `<h1 class="m-h1">${esc(state.scene.issuedTitle)}</h1><p class="m-sub">提交时间 ${esc(new Date(fin.submittedAt).toLocaleTimeString('zh-CN'))}</p></div>` +
                    '<div class="m-dossier-list">' +
                    state.dossierFields
                        .map((f) => `<div class="m-list-row" style="cursor:default;"><span class="m-list-k">${esc(f.label)}</span><span class="m-list-r"><span class="m-list-r-top"><span class="m-list-v">${esc(showFullPii ? f.displayValue : f.maskedValue)}</span>${f.sourceTag ? `<span class="micro-src">${esc(f.sourceTag)}</span>` : ''}</span></span></div>`)
                        .join('') +
                    '</div></div>' +
                    `<button type="button" class="ghost-btn" data-action="toggle-ledger" style="min-height:42px;">${ledgerExpanded ? '收起信息来源记录 ▴' : `查看完整信息来源记录 (${fin.provenanceLedger?.length || 0}项) ▾`}</button>` +
                    (ledgerExpanded ? `<div class="card" style="overflow:hidden;">${ledgerCards}</div>` : '');
            dock = '<button type="button" class="m-dock-cta" data-action="restart-scene">再填一份</button>';
        }
        else if (flowOn) {
            // 统一零阻力「聚焦填写」：打开即直接呈现首个焦点分组卡片（静默手填零阻力），
            // 上方可 1 秒授权资料袋，底栏随时拍图/说话/贴字，不再制造“空屏选择焦虑”！
            const plan = (0, focusDeck_1.buildFocusDeckPlan)(state, { selectedChapterId, recentTouchedKeys, lastUtterance });
            const activeChap = plan.activeChapter;
            const canOneClickAdvance = d.conflicts.length === 0 && (d.missingExceptions || []).length === 0 && d.pendingHypotheses.length > 0;
            stickyTop = renderMobileWalletBar(plan);
            const latestTurn = mobileTurns.length > 0 ? mobileTurns[mobileTurns.length - 1] : null;
            const recentTurnsHtml = latestTurn
                ? `<div class="m-bubble-user-row"><div class="m-bubble-user${frameMotion.newestTurnJustAdded ? ' anim-bubble-in' : ''}">${esc(latestTurn.text)}</div></div>`
                : '';
            const demoStripHtml = demoExtras.enableSampleUtterances && plan.settledCount === 0
                ? '<div class="flow-demo-strip" data-el="flowDemoStrip">' +
                    (state.scene.id === 'credit_intake'
                        ? '<button type="button" class="flow-demo-chip" data-action="use-half-sample">试一句：“我叫林小禾，我住在珠海”</button>'
                        : '') +
                    (state.scene.id === 'credit_intake'
                        ? '<button type="button" class="flow-demo-chip" data-action="use-live-entity-sample">反查单位：国家电网</button>'
                        : '') +
                    '</div>'
                : '';
            const echo = plan.echo;
            const hasLiveContext = Boolean(latestTurn ||
                (activeChap && (activeChap.hypFields.length > 0 || activeChap.hasPartialHint)) ||
                (plan.settledCount > 0 && recentTouchedKeys.size > 0));
            const chapIndex = activeChap ? plan.chapters.findIndex((c) => c.id === activeChap.id) : -1;
            const hasTextPending = Boolean(activeChap?.pendingFields.some((f) => !(f.type === 'radioGroup' ||
                f.type === 'checkboxGroup' ||
                f.type === 'switch' ||
                f.type === 'rate' ||
                f.type === 'stepper' ||
                (f.type === 'select' && f.options && f.options.length <= 6))));
            const prevChap = chapIndex > 0 ? plan.chapters[chapIndex - 1] : null;
            const nextChap = chapIndex >= 0 && chapIndex < plan.chapters.length - 1 ? plan.chapters[chapIndex + 1] : null;
            const mobFocusHtml = activeChap
                ? `<div class="m-focus-card${frameMotion.chapterJustChanged ? ' anim-card-glide' : ''}" data-el="focusCard" data-chap-id="${esc(activeChap.id)}" data-chap-index="${chapIndex}" data-chap-count="${plan.chapters.length}">` +
                    '<div class="vn-focus-head" style="margin-bottom:0;">' +
                    `<h2 class="vn-focus-title" style="font-size:15.5px;">${esc(activeChap.title)}</h2>` +
                    '<div style="display:flex;align-items:center;gap:6px;">' +
                    `<span style="font-size:11.5px;color:var(--muted);">剩 ${activeChap.pendingFields.length + activeChap.hypFields.length} 项</span>` +
                    (policy.capabilities.relay && transport.createHandoff && activeChap.pendingFields.length > 0 && isChapterDelegatable(activeChap)
                        ? `<button type="button" class="ghost-btn" data-action="open-para-relay" data-keys="${esc(activeChap.pendingFields.map((f) => f.key).join(','))}" data-role="协作同事" style="padding:4px 9px;font-size:11.5px;">${(0, icons_1.uiIcon)('relay', { size: 12 })} 甩给 TA</button>`
                        : '') +
                    '</div></div>' +
                    (echo && hasLiveContext
                        ? `<div class="vn-echo${activeChap.hypFields.length > 0 || activeChap.hasPartialHint ? ' cobalt' : ''}" style="padding:10px 12px;margin-bottom:0;" data-el="contextualEcho">` +
                            `<div class="vn-echo-head" style="font-size:13px;">${esc(echo.headline)}</div>` +
                            (echo.detail ? `<div class="vn-echo-detail" style="font-size:12.5px;">${esc(echo.detail)}</div>` : '') +
                            (echo.prompt ? `<div class="vn-echo-prompt" style="font-size:12.5px;">${esc(echo.prompt)}</div>` : '') +
                            '</div>'
                        : '') +
                    activeChap.hypFields
                        .map((hf) => {
                        const hypObj = (d.pendingHypotheses || []).find((h) => h.key === hf.key);
                        const disp = hypObj?.displayValue || hf.displayValue || String(hypObj?.value ?? hf.value ?? '');
                        const reason = hypObj?.reason || hf.claimReason || '关联推演';
                        return (`<div class="vn-inline-hyp${frameMotion.newlyArrivedHypKeys.has(hf.key) ? ' anim-hyp-reveal' : ''}" style="padding:12px;margin-bottom:0;" data-el="focusHypothesis">` +
                            `<div class="vn-inline-hyp-k">✦ 顺手帮你补齐 · ${esc(hf.label)}</div>` +
                            `<div class="vn-inline-hyp-v" style="font-size:15.5px;">${esc(disp)}</div>` +
                            `<div class="vn-inline-hyp-r">${esc(reason)}</div>` +
                            '<div class="vn-inline-hyp-btns">' +
                            `<button type="button" class="vn-confirm-btn" data-action="confirm-one-hyp" data-key="${esc(hf.key)}" style="min-height:36px;padding:6px 14px;">✓ 对，就这个</button>` +
                            `<button type="button" class="m-touch-mini" data-action="open-tray" data-key="${esc(hf.key)}">改</button>` +
                            `<button type="button" class="m-touch-mini" data-action="reject-hyp" data-key="${esc(hf.key)}">×</button>` +
                            '</div></div>');
                    })
                        .join('') +
                    (activeChap.pendingFields.length > 0
                        ? '<div class="field-stack" style="gap:14px;">' +
                            activeChap.pendingFields
                                .map((f, idx) => '<div class="field-block">' +
                                `<div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ''}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ''}</div>` +
                                (f.tier === 'empty' && f.claimReason && f.claimReason !== echo?.detail
                                    ? `<div style="font-size:12px;color:var(--accent);margin:-2px 0 4px;">✦ ${esc(f.claimReason)}</div>`
                                    : '') +
                                renderControlHtml(f, {
                                    inlineSaveBtn: false,
                                    fullWidth: true,
                                    enterKeyHint: idx < activeChap.pendingFields.length - 1 ? 'next' : 'done',
                                }) +
                                '</div>')
                                .join('') +
                            '</div>'
                        : '') +
                    (isEnriching ? '<div class="shimmer-row"><span class="spinner"></span>正在自动核验地点与单位信息…</div>' : '') +
                    (hasTextPending || plan.chapters.length > 1
                        ? '<div class="m-focus-foot">' +
                            (hasTextPending
                                ? `<button type="button" class="primary-btn full" data-action="save-focus-card" data-el="saveFocusCardBtn" style="min-height:44px;">${nextChap ? `保存并继续「${esc(nextChap.title)}」→` : '保存本组 ✓'}</button>`
                                : '') +
                            (plan.chapters.length > 1
                                ? '<div class="m-focus-pager">' +
                                    (prevChap
                                        ? `<button type="button" class="m-pager-link" data-action="step-chapter" data-chapter="${esc(prevChap.id)}">← ${esc(prevChap.title)}</button>`
                                        : '<span></span>') +
                                    `<span class="m-pager-hint">${chapIndex + 1}/${plan.chapters.length} · 左右轻滑切换</span>` +
                                    (nextChap
                                        ? `<button type="button" class="m-pager-link" data-action="step-chapter" data-chapter="${esc(nextChap.id)}">跳过 →</button>`
                                        : '<span></span>') +
                                    '</div>'
                                : '') +
                            '</div>'
                        : '') +
                    '</div>'
                : '';
            body =
                '<div class="m-stream">' +
                    renderVaultEntryBanner() +
                    recentTurnsHtml +
                    renderPipelineStripHtml() +
                    renderActiveHandoffsBar() +
                    renderConflictCard(d.conflicts) +
                    mobFocusHtml +
                    demoStripHtml +
                    '</div>';
            dock = renderMobileVNextThumbDock(canOneClickAdvance);
        }
        else if (mode === 'evidence_canvas') {
            const hints = (d.topicHints || []).map((t) => `<span class="m-topic-chip">${esc(t)}</span>`).join('');
            const artifacts = (d.suggestedArtifacts || ['名片 / 证件 / 截图']).join('、');
            body =
                `<div><h1 class="m-h1">${esc(state.scene.title)}</h1><p class="m-sub">不用逐格敲键盘。拍张材料或按住说几句，其余自动整理推演。</p></div>` +
                    (hints ? `<div class="m-topic-scroll">${hints}</div>` : '') +
                    (d.recallCount > 0
                        ? `<div class="recall-banner" style="margin-bottom:0;padding:11px 12px;"><span style="font-size:13px;">✨ 档案可免填 <strong>${d.recallCount}</strong> 项</span><button type="button" class="recall-btn" data-action="apply-recall" style="min-height:36px;">一键带入</button></div>`
                        : '') +
                    '<button type="button" class="m-camera-hero" data-action="pick-file">' +
                    `<div class="m-camera-icon">📷</div><div class="m-camera-title">拍 ${esc(artifacts)} / 批量选相册</div><div class="m-camera-sub">支持一次连选多张图片，自动识别、归档附件并交叉核验</div></button>` +
                    '<div class="m-quick-row">' +
                    '<button type="button" class="m-quick-card" data-action="open-sheet" data-sheet="paste">✎ 贴文字 / 打字</button>' +
                    (state.scene.samplePasteText
                        ? '<button type="button" class="m-quick-card dashed" data-action="use-sample-mobile">✦ 试一试口述</button>'
                        : '<button type="button" class="m-quick-card dashed" data-action="toggle-all" data-force="true">直接逐项填写</button>') +
                    '</div>' +
                    renderPipelineStripHtml();
            dock =
                '<button type="button" class="m-fab" data-action="pick-file" aria-label="拍照或批量选图">📷</button>' +
                    `<button type="button" class="m-hold-voice${recording ? ' recording' : ''}" data-role="hold-voice">${recording ? (voiceSlideCancel ? '松开手指 · 取消录音' : voiceGesture ? '松开整理 · 上滑取消' : '⏹ 说完了，点此整理') : '🎙 按住说话（也可轻点）'}</button>`;
        }
        else if (mode === 'review_and_exceptions') {
            const facts = d.verifiedClaims || [];
            const allFieldsMap = new Map(state.allGroups.flatMap((g) => g.fields).map((f) => [f.key, f]));
            const previewNames = facts
                .slice(0, 3)
                .map((c) => {
                const mf = allFieldsMap.get(c.key);
                return mf ? (showFullPii ? mf.displayValue : mf.maskedValue) : c.displayValue;
            })
                .join(' · ');
            const exceptionKeys = [];
            const seen = new Set();
            for (const e of [...(d.validationErrors || []), ...(d.missingExceptions || [])]) {
                if (!seen.has(e.key)) {
                    seen.add(e.key);
                    exceptionKeys.push(e.key);
                }
            }
            const exceptionFields = exceptionKeys.map((k) => allFieldsMap.get(k)).filter(Boolean);
            const canOneClickAdvance = d.conflicts.length === 0 && exceptionFields.length === 0 && d.pendingHypotheses.length > 0;
            const remainHint = d.conflicts.length > 0
                ? `待裁决 ${d.conflicts.length} 处冲突`
                : exceptionFields.length > 0
                    ? `已收齐 ${facts.length + d.pendingHypotheses.length} 项 · 剩 ${exceptionFields.length} 项`
                    : `待确认 ${d.pendingHypotheses.length} 项推演`;
            body =
                `<div><div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;gap:6px;"><span style="font-size:13px;font-weight:700;">${esc(remainHint)}</span><span style="font-size:12px;color:var(--muted);">${d.progress.percent}%</span></div>` +
                    `<div class="progress-track"><div class="progress-fill" style="width:${Math.max(18, d.progress.percent)}%;"></div></div>${lastTimings ? `<div style="margin-top:6px;">${renderTimingReceiptHtml()}</div>` : ''}</div>` +
                    renderPipelineStripHtml() +
                    (facts.length > 0
                        ? `<button type="button" class="m-verified-pill" data-action="open-sheet" data-sheet="facts"><span style="white-space:nowrap;">✓ 已核验 ${facts.length} 项</span><span class="m-verified-trunc">${esc(previewNames)}</span><span style="white-space:nowrap;font-size:12px;">查看 ▸</span></button>`
                        : '') +
                    renderActiveHandoffsBar() +
                    renderConflictCard(d.conflicts) +
                    renderMobileHypothesesCard(d) +
                    (exceptionFields.length > 0
                        ? '<div class="card" style="padding:14px;">' +
                            '<div class="sec-head-row" style="margin-bottom:12px;">' +
                            `<h2 class="section-title" style="font-size:14px;">还差这 ${exceptionFields.length} 项需要你决定</h2>` +
                            (transport.createHandoff ? '<button type="button" class="ghost-btn" data-action="open-delegate" style="padding:5px 11px;font-size:12px;">↗ 转同事</button>' : '') +
                            '</div><div class="field-stack" style="gap:14px;">' +
                            exceptionFields
                                .map((f) => '<div class="field-block">' +
                                `<div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ''}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ''}</div>` +
                                (f.tier === 'empty' && f.claimReason ? `<div style="font-size:12px;color:var(--accent);margin:-2px 0 4px;">✦ ${esc(f.claimReason)}</div>` : '') +
                                renderControlHtml(f, { inlineSaveBtn: true }) +
                                '</div>')
                                .join('') +
                            '</div></div>'
                        : '');
            const dockMain = canOneClickAdvance
                ? `<button type="button" class="m-dock-cta" data-action="confirm-all-hyps">确认 ${d.pendingHypotheses.length} 项推演并签字 →</button>`
                : d.conflicts.length > 0
                    ? `<button type="button" class="m-dock-cta amber" disabled>先裁决上方 ${d.conflicts.length} 处冲突</button>`
                    : `<button type="button" class="m-dock-cta muted" disabled>完成上方 ${exceptionFields.length} 项即可签字</button>`;
            dock =
                `<button type="button" class="m-fab${recording ? ' recording' : ''}" data-action="toggle-voice" aria-label="补充说话">${recording ? '⏹' : '🎙'}</button>` +
                    '<button type="button" class="m-fab" data-action="pick-file" aria-label="补传图片">📷</button>' +
                    '<button type="button" class="m-fab" data-action="open-sheet" data-sheet="paste" aria-label="贴文字补充">✎</button>' +
                    dockMain;
        }
        else if (mode === 'sovereign_signoff') {
            const agreeFields = state.sovereignFields.filter((f) => f.type === 'agreement');
            const sigFields = state.sovereignFields.filter((f) => f.type === 'signature');
            body =
                '<div><div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;"><span style="font-size:13.5px;font-weight:700;color:var(--green-ink);">全部信息已核验就绪，请核对后签字</span>' +
                    `<button type="button" class="ghost-btn subtle" data-action="toggle-pii" style="padding:2px 6px;font-size:12px;">${showFullPii ? '隐藏号码' : '完整号码'}</button></div>` +
                    '<div class="progress-track"><div class="progress-fill" style="width:100%;background:var(--green-ink);"></div></div></div>' +
                    '<div class="card" style="overflow:hidden;"><div style="padding:11px 16px;border-bottom:1px solid var(--line);font-size:12.5px;color:var(--muted);display:flex;justify-content:space-between;"><span>确认凭证</span><span>轻点任意项修改</span></div>' +
                    '<div class="m-dossier-list">' +
                    state.dossierFields
                        .map((f) => `<button type="button" class="m-list-row" data-action="open-sheet" data-sheet="edit" data-key="${esc(f.key)}">` +
                        `<span class="m-list-k">${esc(f.label)}</span>` +
                        `<span class="m-list-r"><span class="m-list-r-top"><span class="m-list-v">${esc(showFullPii ? f.displayValue : f.maskedValue)}</span>${f.sourceTag ? `<span class="micro-src">${esc(f.sourceTag)}</span>` : ''}</span></span></button>`)
                        .join('') +
                    '</div></div>' +
                    agreeFields
                        .map((af) => {
                        const checked = af.value === true || af.value === 1 || af.value === '1';
                        return `<label class="agree-row" style="background:#fff;"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? ' checked' : ''} /><span>${esc(af.props?.text || af.label)}</span></label>`;
                    })
                        .join('') +
                    sigFields
                        .map((sf) => '<div class="sig-box"><div class="sig-head">' +
                        `<span>${esc(sf.label)} *（手指轻签）</span><div style="display:flex;gap:4px;">` +
                        `<button type="button" class="ghost-btn subtle" data-action="open-sheet" data-sheet="signature" data-key="${esc(sf.key)}" style="padding:2px 8px;">⛶ 放大签</button>` +
                        `<button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">重写</button></div></div>` +
                        `<canvas class="sig-canvas" id="sig_${esc(sf.key)}" data-sig-key="${esc(sf.key)}"></canvas></div>`)
                        .join('');
            dock = `<button type="button" class="m-dock-cta" data-action="finalize">${esc(state.scene.submitCta)}</button>`;
        }
        else {
            const nonSovGroups = state.allGroups
                .map((g) => ({ ...g, fields: g.fields.filter((f) => !f.isSovereign && f.visible) }))
                .filter((g) => g.fields.length > 0);
            const agreeFields = state.sovereignFields.filter((f) => f.type === 'agreement');
            const sigFields = state.sovereignFields.filter((f) => f.type === 'signature');
            const hasHyps = (d.pendingHypotheses || []).length > 0;
            body =
                '<div class="m-topic-scroll" style="padding-bottom:2px;">' +
                    (d.recallCount > 0 ? `<button type="button" class="recall-btn" data-action="apply-recall" style="white-space:nowrap;flex-shrink:0;min-height:36px;">⚡ 沿用档案 (${d.recallCount})</button>` : '') +
                    `<button type="button" class="ghost-btn" data-action="toggle-voice" style="min-height:36px;">${recording ? '⏹ 停止' : '🎙 说一句'}</button>` +
                    '<button type="button" class="ghost-btn" data-action="open-sheet" data-sheet="paste" style="min-height:36px;">✎ 贴文字</button>' +
                    '<button type="button" class="ghost-btn" data-action="pick-file" style="min-height:36px;">📷 拍图</button></div>' +
                    (lastTimings && !pipeline.active ? `<div>${renderTimingReceiptHtml()}</div>` : '') +
                    renderPipelineStripHtml() +
                    renderConflictCard(d.conflicts) +
                    (hasHyps || (d.weakSuggestions || []).length > 0 ? renderMobileHypothesesCard(d) : '') +
                    nonSovGroups
                        .map((grp) => '<div class="card" style="padding:14px;">' +
                        (grp.title ? `<div class="group-title" style="margin-bottom:12px;">${esc(grp.title)}</div>` : '') +
                        '<div class="field-stack" style="gap:14px;">' +
                        grp.fields
                            .map((f) => '<div class="field-block">' +
                            `<div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ''}${f.sourceTag ? ` <span class="micro-src">${esc(f.sourceTag)}</span>` : ''}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ''}</div>` +
                            renderControlHtml(f) +
                            '</div>')
                            .join('') +
                        '</div></div>')
                        .join('') +
                    agreeFields
                        .map((af) => {
                        const checked = af.value === true || af.value === 1 || af.value === '1';
                        return `<label class="agree-row" style="background:#fff;"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? ' checked' : ''} /><span>${esc(af.props?.text || af.label)}</span></label>`;
                    })
                        .join('') +
                    sigFields
                        .map((sf) => `<div class="sig-box"><div class="sig-head"><span>${esc(sf.label)} *</span><button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">重写</button></div><canvas class="sig-canvas" id="sig_${esc(sf.key)}" data-sig-key="${esc(sf.key)}"></canvas></div>`)
                        .join('');
            const ctaLabel = hasHyps ? '确认推演并' + state.scene.submitCta.replace(/^确认并?/, '') : state.scene.submitCta;
            dock = `<button type="button" class="m-dock-cta" data-action="finalize-micro">${esc(ctaLabel)}</button>`;
        }
        const now = new Date();
        const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        return ('<div class="m-preview-wrap"><div class="m-phone-frame">' +
            `<div class="m-status"><span>${clock}</span><div class="m-notch"></div><span>5G · 100%</span></div>` +
            '<div class="m-nav">' +
            '<button type="button" class="m-scene-btn" data-action="open-sheet" data-sheet="scene">' +
            '<span class="brand-dot" style="width:22px;height:22px;font-size:11px;border-radius:6px;flex-shrink:0;">智</span>' +
            `<span class="m-scene-name">${esc(state.scene.title)}</span><span style="font-size:11px;color:var(--muted);">▾</span></button>${navRight}</div>` +
            stickyTop +
            `<div class="m-scroll" data-el="mobileScroll">${body}</div>` +
            `<div class="m-dock">${dock}</div>` +
            (recording
                ? `<div class="m-voice-hud${voiceSlideCancel ? ' cancel' : ''}${frameMotion.hudJustOpened ? ' anim-hud-in' : ''}">` +
                    `<div class="m-voice-hud-top"><span class="live-dot"></span><span data-el="voiceClock">${formatClock(Date.now() - voiceStartAt)}</span></div>` +
                    '<div class="m-eq"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
                    `<div class="m-voice-hud-title">${voiceSlideCancel ? '松手取消录音' : '正在聆听…'}</div>` +
                    `<div class="m-voice-hud-live${voiceLiveText ? '' : ' empty'}" data-el="voiceLiveText">${voiceLiveText ? `${esc(voiceLiveText)}<span class="live-caret"></span>` : '请直接说话，文字将实时出现…<span class="live-caret"></span>'}</div>` +
                    `<div class="m-voice-hud-sub">${voiceSlideCancel ? '已上滑至取消区' : voiceGesture ? '松开结束并整理 · 上滑取消' : '说完点「⏹ 停止」结束并整理'}</div></div>`
                : '') +
            (activeTrayKey ? renderProseTrayHtml(buildProseDoc(state), false) : '') +
            renderMobileSheet() +
            '</div></div>');
    }
    function renderAmbientBar() {
        const ambient = $el('ambientHost');
        if (isEmbedded || activeHandoffId || !state || state.finalized || isMobileUi()) {
            ambient.innerHTML = '';
            return;
        }
        if (isProseActive()) {
            ambient.innerHTML = renderProseDesktopDock();
            return;
        }
        if (isFlowActive() || state.directive.mode !== 'review_and_exceptions') {
            ambient.innerHTML = '';
            return;
        }
        ambient.innerHTML =
            '<div class="ambient-bar">' +
                (recording ? `<div style="max-width:860px;margin:0 auto 10px;">${renderVoiceCapsuleHtml()}</div>` : '') +
                '<div class="ambient-inner">' +
                `<button type="button" class="media-btn${recording ? ' recording' : ''}" data-action="toggle-voice" style="padding:7px 12px;">${(0, icons_1.uiIcon)(recording ? 'stop' : 'mic', { size: 14 })} ${recording ? '停止' : '补充说'}</button>` +
                `<button type="button" class="media-btn" data-action="open-scan-sheet" style="padding:7px 12px;">${(0, icons_1.uiIcon)('camera', { size: 14 })} 拍证件</button>` +
                '<input data-el="ambientInput" class="ambient-input" placeholder="补充一句信息或贴一段新材料（也可直接拖图/粘贴截图）…" />' +
                '<button type="button" class="primary-btn" data-action="submit-ambient" style="padding:8px 16px;font-size:13px;">补充 ↑</button>' +
                '</div></div>';
    }
    function renderDesktopModal() {
        const modal = $el('modalHost');
        if (!isEmbedded && isMobileUi()) {
            modal.innerHTML = '';
            return;
        }
        if (activeSheet && (activeSheet.type === 'handoff' || activeSheet.type === 'vault' || activeSheet.type === 'relay_sim' || activeSheet.type === 'scan')) {
            const vaultPlanTitle = getCurrentVaultSnapshot()?.sourceKind === 'host_account' ? '宿主账号资料 · 授权填入' : '本机资料袋 · 授权填入';
            const modalTitle = activeSheet.type === 'vault'
                ? vaultPlanTitle
                : activeSheet.type === 'relay_sim'
                    ? '受邀协作微卡（对方视角）'
                    : activeSheet.type === 'scan'
                        ? '拍证件 / 名片 / 发票识别'
                        : '甩给同事/联系人补填（隐私隔离）';
            const modalBody = activeSheet.type === 'vault'
                ? renderVaultConsentBody()
                : activeSheet.type === 'relay_sim'
                    ? renderRelaySimulatorBody()
                    : activeSheet.type === 'scan'
                        ? renderScanSheetBody()
                        : renderDelegateFormHtml();
            modal.innerHTML =
                '<div class="modal-mask" data-action="sheet-backdrop"><div class="modal-box" data-stop="true">' +
                    `<div class="m-sheet-head"><h3 class="m-sheet-title">${esc(modalTitle)}</h3><button type="button" class="ghost-btn subtle" data-action="close-sheet">关闭</button></div>` +
                    `<div class="m-sheet-body">${modalBody}</div></div></div>`;
            return;
        }
        if (activeTrayKey && state) {
            const doc = buildProseDoc(state);
            modal.innerHTML = renderProseTrayHtml(doc, true);
            return;
        }
        modal.innerHTML = '';
    }
    function bindSignatureCanvases() {
        if (!state)
            return;
        host.querySelectorAll('canvas[data-sig-key]').forEach((canvas) => {
            const key = canvas.dataset.sigKey || 'signature';
            const dpr = Math.max(window.devicePixelRatio || 1, 2);
            const rect = canvas.getBoundingClientRect();
            if (!rect.width)
                return;
            canvas.width = Math.round(rect.width * dpr);
            canvas.height = Math.round(rect.height * dpr);
            const ctx = canvas.getContext('2d');
            if (!ctx)
                return;
            ctx.scale(dpr, dpr);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = 2.4;
            ctx.strokeStyle = '#18181b';
            const sf = state.sovereignFields.find((x) => x.key === key);
            if (sf && typeof sf.value === 'string' && sf.value.startsWith('data:image')) {
                const img = new Image();
                img.onload = () => ctx.drawImage(img, 0, 0, rect.width, rect.height);
                img.src = sf.value;
            }
            let drawing = false;
            let hasInk = false;
            const pos = (e) => {
                const r = canvas.getBoundingClientRect();
                return { x: e.clientX - r.left, y: e.clientY - r.top };
            };
            canvas.onpointerdown = (e) => {
                try {
                    canvas.setPointerCapture(e.pointerId);
                }
                catch { }
                drawing = true;
                hasInk = true;
                const p = pos(e);
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
            };
            canvas.onpointermove = (e) => {
                if (!drawing)
                    return;
                const p = pos(e);
                ctx.lineTo(p.x, p.y);
                ctx.stroke();
            };
            const finish = () => {
                if (!drawing)
                    return;
                drawing = false;
                if (hasInk)
                    editField(key, canvas.toDataURL('image/png'));
            };
            canvas.onpointerup = finish;
            canvas.onpointercancel = finish;
        });
    }
    let voiceStarting = false;
    let voicePendingRelease = null;
    const onWindowVoicePointerMove = (e) => {
        if (!voiceGesture || e.pointerId !== voiceGesture.pointerId)
            return;
        const nextCancel = voiceGesture.startY - e.clientY > 48;
        if (nextCancel !== voiceSlideCancel) {
            voiceSlideCancel = nextCancel;
            if (nextCancel && navigator.vibrate)
                navigator.vibrate(15);
            const hud = host.querySelector('.m-voice-hud');
            if (hud) {
                hud.classList.toggle('cancel', voiceSlideCancel);
                const t = hud.querySelector('.m-voice-hud-title');
                const s = hud.querySelector('.m-voice-hud-sub');
                if (t)
                    t.textContent = voiceSlideCancel ? '松手取消录音' : '正在聆听…';
                if (s)
                    s.textContent = voiceSlideCancel ? '已上滑至取消区' : '松开结束并整理 · 上滑取消';
            }
            const btn = host.querySelector('[data-role="hold-voice"]');
            if (btn)
                btn.textContent = voiceSlideCancel ? '松开手指 · 取消录音' : '松开整理 · 上滑取消';
        }
    };
    const onWindowVoicePointerUp = (e) => {
        if (!voiceGesture || e.pointerId !== voiceGesture.pointerId)
            return;
        const heldMs = Date.now() - voiceGesture.downAt;
        const shouldCancel = voiceSlideCancel;
        voiceGesture = null;
        if (voiceStarting) {
            voicePendingRelease = { heldMs, cancel: shouldCancel };
            return;
        }
        if (heldMs >= 280 && recording) {
            stopVoiceRecord(shouldCancel);
        }
        else if (recording) {
            // 短按进入免提模式：刷新提示为“说完再点停止”
            render();
        }
    };
    const onWindowVoicePointerCancel = (e) => {
        if (!voiceGesture || e.pointerId !== voiceGesture.pointerId)
            return;
        voiceGesture = null;
        voicePendingRelease = null;
        if (recording)
            stopVoiceRecord(true);
    };
    function bindHoldToTalkGesture() {
        const btn = host.querySelector('[data-role="hold-voice"]');
        if (!btn)
            return;
        btn.onpointerdown = async (e) => {
            if (e.button !== 0 && e.pointerType === 'mouse')
                return;
            if (recording) {
                stopVoiceRecord(false);
                return;
            }
            if (voiceStarting)
                return;
            voiceStarting = true;
            voicePendingRelease = null;
            voiceGesture = { startY: e.clientY, downAt: Date.now(), pointerId: e.pointerId };
            const ok = await startVoiceRecord();
            voiceStarting = false;
            if (!ok) {
                voiceGesture = null;
                voicePendingRelease = null;
                return;
            }
            const rel = voicePendingRelease;
            if (rel) {
                voicePendingRelease = null;
                if (rel.heldMs >= 280 && recording) {
                    stopVoiceRecord(rel.cancel);
                }
                else {
                    render();
                }
            }
        };
    }
    function bindSheetDragGesture() {
        const grabbers = host.querySelectorAll('[data-role="sheet-grabber"]');
        grabbers.forEach((grabber) => {
            const sheet = grabber.closest('.m-sheet, .lp-tray');
            const layer = sheet?.closest('.m-sheet-layer, .lp-tray-layer');
            if (!sheet || !layer)
                return;
            let startY = 0;
            let lastY = 0;
            let lastTime = 0;
            let velocity = 0;
            let dragging = false;
            let pointerId = -1;
            const snapBack = () => {
                dragging = false;
                sheet.style.willChange = '';
                sheet.style.transition = '';
                sheet.style.transform = '';
                layer.style.transition = '';
                layer.style.opacity = '';
            };
            grabber.onpointerdown = (e) => {
                if (e.button !== 0 && e.pointerType === 'mouse')
                    return;
                pointerId = e.pointerId;
                try {
                    grabber.setPointerCapture(pointerId);
                }
                catch { }
                dragging = true;
                startY = e.clientY;
                lastY = e.clientY;
                lastTime = e.timeStamp;
                velocity = 0;
                sheet.style.willChange = 'transform';
                sheet.style.transition = 'none';
                layer.style.transition = 'none';
            };
            grabber.onpointermove = (e) => {
                if (!dragging || e.pointerId !== pointerId)
                    return;
                const h = Math.max(120, sheet.offsetHeight);
                const dy = Math.max(0, Math.min(h, e.clientY - startY));
                const dt = Math.max(1, e.timeStamp - lastTime);
                velocity = (e.clientY - lastY) / dt;
                lastY = e.clientY;
                lastTime = e.timeStamp;
                sheet.style.transform = `translate3d(0, ${dy}px, 0)`;
                layer.style.opacity = String(Math.max(0, Math.min(1, 1 - dy / (h * 1.5))));
            };
            grabber.onpointerup = (e) => {
                if (!dragging || e.pointerId !== pointerId)
                    return;
                const h = Math.max(120, sheet.offsetHeight);
                const dy = Math.max(0, e.clientY - startY);
                const shouldDismiss = dy > 0 && (dy > h * 0.28 || velocity > 0.55);
                if (!shouldDismiss) {
                    snapBack();
                    return;
                }
                dragging = false;
                triggerHaptic(6);
                const isTray = sheet.dataset.el === 'proseTray';
                sheet.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
                layer.style.transition = 'opacity 200ms ease-out';
                requestAnimationFrame(() => {
                    sheet.style.transform = `translate3d(0, ${h}px, 0)`;
                    layer.style.opacity = '0';
                });
                setTimeout(() => {
                    if (isTray)
                        activeTrayKey = null;
                    else
                        activeSheet = null;
                    render();
                }, 210);
            };
            grabber.onpointercancel = () => {
                if (dragging)
                    snapBack();
            };
        });
    }
    function bindFocusCardSwipeGesture() {
        if (!state)
            return;
        const card = host.querySelector('.m-focus-card[data-chap-count]');
        if (!card)
            return;
        const total = Number(card.dataset.chapCount || 0);
        if (total <= 1)
            return;
        let startX = 0;
        let startY = 0;
        let lastX = 0;
        let lastTime = 0;
        let velocityX = 0;
        let tracking = false;
        let lockedHorizontal = false;
        let pointerId = -1;
        const reset = () => {
            tracking = false;
            lockedHorizontal = false;
            card.style.transition = '';
            card.style.transform = '';
        };
        card.onpointerdown = (e) => {
            if (e.pointerType === 'mouse' && e.button !== 0)
                return;
            const target = e.target;
            if (target.closest('input, textarea, select, button, canvas, label'))
                return;
            pointerId = e.pointerId;
            tracking = true;
            lockedHorizontal = false;
            startX = e.clientX;
            startY = e.clientY;
            lastX = e.clientX;
            lastTime = e.timeStamp;
            velocityX = 0;
        };
        card.onpointermove = (e) => {
            if (!tracking || e.pointerId !== pointerId)
                return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            if (!lockedHorizontal) {
                if (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)) {
                    tracking = false;
                    return;
                }
                if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.25) {
                    lockedHorizontal = true;
                    card.style.transition = 'none';
                }
                else {
                    return;
                }
            }
            const dt = Math.max(1, e.timeStamp - lastTime);
            velocityX = (e.clientX - lastX) / dt;
            lastX = e.clientX;
            lastTime = e.timeStamp;
            const clamped = Math.max(-78, Math.min(78, dx * 0.36));
            card.style.transform = `translate3d(${clamped}px, 0, 0)`;
        };
        card.onpointerup = (e) => {
            if (!tracking || e.pointerId !== pointerId)
                return;
            const dx = e.clientX - startX;
            const wasHoriz = lockedHorizontal;
            reset();
            if (!wasHoriz || !state)
                return;
            const plan = (0, focusDeck_1.buildFocusDeckPlan)(state, { selectedChapterId, recentTouchedKeys, lastUtterance });
            const idx = Number(card.dataset.chapIndex ?? -1);
            if (idx < 0)
                return;
            if ((dx < -56 || velocityX < -0.42) && idx < plan.chapters.length - 1) {
                selectedChapterId = plan.chapters[idx + 1].id;
                triggerHaptic(8);
                render();
            }
            else if ((dx > 56 || velocityX > 0.42) && idx > 0) {
                selectedChapterId = plan.chapters[idx - 1].id;
                triggerHaptic(8);
                render();
            }
        };
        card.onpointercancel = () => {
            if (tracking)
                reset();
        };
    }
    function render() {
        const app = $el('app');
        if (activeHandoffId) {
            host.classList.remove('native-mobile', 'mobile-preview');
            renderTopBar();
            app.innerHTML = renderColleagueHandoffPage();
            $el('ambientHost').innerHTML = '';
            $el('modalHost').innerHTML = '';
            return;
        }
        if (!state)
            return;
        const nativeMob = !isEmbedded && isNativeMobile();
        const mob = !isEmbedded && isMobileUi();
        const proseOn = isProseActive();
        const flowOn = isFlowActive();
        const prevMobileScrollEl = mob ? host.querySelector('[data-el="mobileScroll"]') : null;
        const prevMobileScrollTop = prevMobileScrollEl ? prevMobileScrollEl.scrollTop : 0;
        // 计算本帧真实状态差值：严格只对“刚发生变化”的局部触发动效，彻底消灭重绘闪烁
        const plan = (0, focusDeck_1.buildFocusDeckPlan)(state, { selectedChapterId, recentTouchedKeys, lastUtterance });
        const proseDoc = proseOn ? buildProseDoc(state) : null;
        const curMode = state.finalized ? 'finalized' : state.directive.mode;
        const curActiveChapId = plan.activeChapter?.id || '';
        const curCompletedChapIds = new Set(plan.chapters.filter((c) => c.isComplete).map((c) => c.id));
        const curHypKeys = new Set((state.directive.pendingHypotheses || []).map((h) => h.key));
        const curSheetType = activeSheet?.type || '';
        const curTrayKey = activeTrayKey || '';
        const curWhisperSig = proseDoc ? `${proseDoc.whisper.kind}|${proseDoc.whisper.field?.key || ''}|${proseDoc.whisper.hypValue || ''}` : '';
        const curSettledCount = proseDoc ? proseDoc.settledCount : plan.settledCount;
        const sameScene = prevRenderMeta.sceneId === state.scene.id;
        frameMotion = {
            welcomeJustEntered: curMode === 'evidence_canvas' && !selectedChapterId && (!sameScene || prevRenderMeta.mode !== 'evidence_canvas'),
            chapterJustChanged: Boolean(curActiveChapId) && (!sameScene || prevRenderMeta.activeChapId !== curActiveChapId),
            ratioJustIncreased: sameScene && curSettledCount > prevRenderMeta.settledCount,
            newlyCompletedChapIds: new Set(sameScene ? [...curCompletedChapIds].filter((id) => !prevRenderMeta.completedChapIds.has(id)) : []),
            newlyArrivedHypKeys: new Set(sameScene ? [...curHypKeys].filter((k) => !prevRenderMeta.hypKeys.has(k)) : [...curHypKeys]),
            newestTurnJustAdded: sameScene && mobileTurns.length > prevRenderMeta.turnCount,
            sheetJustOpened: Boolean(curSheetType) && prevRenderMeta.sheetType !== curSheetType,
            trayJustOpened: Boolean(curTrayKey) && !prevRenderMeta.trayKey,
            whisperJustChanged: Boolean(curWhisperSig) && prevRenderMeta.whisperSig !== curWhisperSig,
            dockJustMorphed: sameScene && prevRenderMeta.composerMode !== mobileComposerMode,
            hudJustOpened: recording && !prevRenderMeta.recording,
        };
        host.classList.toggle('embedded-mode', isEmbedded);
        host.classList.toggle('native-mobile', nativeMob);
        host.classList.toggle('mobile-preview', mob && !nativeMob);
        host.classList.toggle('vnext-mode', !isEmbedded && flowOn);
        host.classList.toggle('prose-mode', !isEmbedded && proseOn);
        if (isEmbedded) {
            app.innerHTML = renderEmbeddedShell();
            $el('ambientHost').innerHTML = '';
            renderDesktopModal();
        }
        else {
            renderTopBar();
            if (mob) {
                if (proseOn)
                    app.innerHTML = renderProseMobileShell();
                else
                    app.innerHTML = renderMobileShell();
                $el('ambientHost').innerHTML = '';
                $el('modalHost').innerHTML = '';
            }
            else {
                if (proseOn)
                    app.innerHTML = renderProseDesktop();
                else if (state.finalized)
                    app.innerHTML = renderDesktopFinalized();
                else if (flowOn)
                    app.innerHTML = renderVNextDesktop();
                else if (state.directive.mode === 'evidence_canvas')
                    app.innerHTML = renderDesktopEvidenceCanvas();
                else if (state.directive.mode === 'review_and_exceptions')
                    app.innerHTML = renderDesktopReviewAndExceptions();
                else if (state.directive.mode === 'sovereign_signoff')
                    app.innerHTML = renderDesktopSovereignSignoff();
                else
                    app.innerHTML = renderDesktopMicroDirect();
                renderAmbientBar();
                renderDesktopModal();
            }
        }
        bindSignatureCanvases();
        bindHoldToTalkGesture();
        bindSheetDragGesture();
        bindFocusCardSwipeGesture();
        if (mob) {
            const sc = host.querySelector('[data-el="mobileScroll"]');
            if (sc) {
                if (proseOn && activeTrayKey && prevRenderMeta.trayKey !== activeTrayKey) {
                    sc.scrollTop = prevMobileScrollTop;
                    const slotEl = host.querySelector(`[data-slot-key="${activeTrayKey}"]`);
                    if (slotEl) {
                        requestAnimationFrame(() => {
                            const scRect = sc.getBoundingClientRect();
                            const slRect = slotEl.getBoundingClientRect();
                            const targetTop = sc.scrollTop + (slRect.top - scRect.top) - Math.max(64, scRect.height * 0.22);
                            try {
                                sc.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
                            }
                            catch {
                                sc.scrollTop = Math.max(0, targetTop);
                            }
                        });
                    }
                }
                else if (!proseOn && (shouldScrollMobileStream || frameMotion.chapterJustChanged || frameMotion.newestTurnJustAdded)) {
                    shouldScrollMobileStream = false;
                    sc.scrollTop = prevMobileScrollTop;
                    requestAnimationFrame(() => {
                        try {
                            sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' });
                        }
                        catch {
                            sc.scrollTop = sc.scrollHeight;
                        }
                    });
                }
                else {
                    shouldScrollMobileStream = false;
                    sc.scrollTop = prevMobileScrollTop;
                }
            }
        }
        prevRenderMeta = {
            sceneId: state.scene.id,
            mode: curMode,
            activeChapId: curActiveChapId,
            settledCount: curSettledCount,
            completedChapIds: curCompletedChapIds,
            hypKeys: curHypKeys,
            turnCount: mobileTurns.length,
            sheetType: curSheetType,
            trayKey: curTrayKey,
            whisperSig: curWhisperSig,
            composerMode: mobileComposerMode,
            recording,
        };
    }
    /* ==================== Event Listeners (Scoped + Cleanly Destroyable) ==================== */
    const onSceneChange = (e) => startScene(e.target.value);
    const onFileChange = (e) => {
        const files = e.target.files;
        if (files?.length)
            ingestFiles(files);
    };
    const onClick = (e) => {
        const btn = e.target?.closest('[data-action]');
        if (!btn)
            return;
        const act = btn.dataset.action || '';
        // Colleague Handoff Actions (works both on standalone ?handoff= page AND in-frame relay_sim sheet!)
        const targetHandoffMap = activeSheet?.type === 'relay_sim' ? relaySimValues : handoffValues;
        if (act === 'handoff-set-opt') {
            targetHandoffMap[btn.dataset.key] = btn.dataset.val;
            return render();
        }
        if (act === 'handoff-set-bool') {
            targetHandoffMap[btn.dataset.key] = btn.dataset.val === 'true';
            return render();
        }
        if (act === 'handoff-set-num' || act === 'handoff-step') {
            targetHandoffMap[btn.dataset.key] = Number(btn.dataset.val);
            return render();
        }
        if (act === 'handoff-set-dr-long') {
            const k = btn.dataset.key;
            const s = host.querySelector(`[data-role="handoff-dr-start"][data-key="${k}"]`)?.value || '2020-05-01';
            targetHandoffMap[k] = [s, '长期'];
            return render();
        }
        if (act === 'submit-handoff')
            return submitColleagueHandoff();
        if (!state)
            return;
        if (act === 'set-view')
            return setViewportMode(btn.dataset.view);
        if (act === 'open-scan-sheet') {
            activeTrayKey = null;
            activeSheet = { type: 'scan' };
            return render();
        }
        if (act === 'submit-embedded-inline') {
            const inp = host.querySelector('[data-el="embeddedInlineInput"]');
            const txt = inp?.value || '';
            if (inp)
                inp.value = '';
            return ingestText(txt, '口述/文本');
        }
        if (act === 'open-vault-sheet')
            return openVaultConsentSheet();
        if (act === 'apply-vault-consent')
            return applyVaultConsent();
        if (act === 'save-to-vault')
            return saveCurrentToLocalVault();
        if (act === 'clear-local-vault') {
            (0, localVault_1.clearBrowserVault)(effectiveVaultProvider);
            activeSheet = null;
            showToast('已清空本机资料袋');
            return render();
        }
        if (act === 'open-para-relay') {
            const keys = String(btn.dataset.keys || '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
            return openParagraphRelay(keys, btn.dataset.role || '协作同事');
        }
        if (act === 'open-relay-sim') {
            const gid = btn.dataset.grant || '';
            if (gid)
                return openRelaySimulator(gid);
            return;
        }
        if (act === 'fill-relay-sample')
            return fillRelaySampleValues();
        if (act === 'submit-relay-sim')
            return submitRelaySimulator();
        if (act === 'set-ui-mode') {
            uiExperience = (0, surfaceCatalog_1.normalizeIntakeView)(btn.dataset.ui);
            editingKey = null;
            activeSheet = null;
            activeTrayKey = null;
            options.onViewChange?.(uiExperience);
            return render();
        }
        if (act === 'trigger-demo-snap') {
            return triggerDemoSnapCard();
        }
        if (act === 'open-tray') {
            activeTrayKey = btn.dataset.key || null;
            activeSheet = null;
            render();
            if (activeTrayKey) {
                const inp = host.querySelector('[data-el="proseTray"] [data-role="text-field"]');
                if (inp) {
                    inp.focus();
                    if (typeof inp.setSelectionRange === 'function') {
                        const len = inp.value.length;
                        inp.setSelectionRange(len, len);
                    }
                }
            }
            return;
        }
        if (act === 'close-tray') {
            activeTrayKey = null;
            return render();
        }
        if (act === 'close-tray-backdrop') {
            if (e.target.closest('[data-stop="true"]'))
                return;
            activeTrayKey = null;
            return render();
        }
        if (act === 'submit-prose-desktop') {
            const inp = host.querySelector('[data-el="proseDesktopInput"]');
            const txt = inp?.value || '';
            if (inp)
                inp.value = '';
            return ingestText(txt, '口述/文本');
        }
        if (act === 'pick-chapter') {
            selectedChapterId = btn.dataset.chapter || null;
            editingKey = null;
            if (activeSheet?.type === 'dossier')
                activeSheet = null;
            return render();
        }
        if (act === 'focus-dossier-field') {
            selectedChapterId = btn.dataset.chapter || null;
            editingKey = null;
            if (activeSheet?.type === 'dossier')
                activeSheet = null;
            render();
            const targetKey = btn.dataset.key || '';
            if (targetKey) {
                const inp = host.querySelector(`[data-el="focusCard"] [data-key="${targetKey}"]`);
                inp?.focus?.();
            }
            return;
        }
        if (act === 'confirm-one-hyp') {
            const k = btn.dataset.key;
            if (k)
                return confirmHypotheses([k]);
            return;
        }
        if (act === 'submit-vn-composer') {
            const inp = host.querySelector('[data-el="vnComposerInput"]');
            const txt = inp?.value || '';
            if (inp)
                inp.value = '';
            return ingestText(txt, '口述/文本');
        }
        if (act === 'use-half-sample') {
            return ingestText('我叫林小禾，我住在珠海', '口述示例');
        }
        if (act === 'toggle-mobile-composer') {
            mobileComposerMode = mobileComposerMode === 'voice' ? 'text' : 'voice';
            render();
            if (mobileComposerMode === 'text') {
                host.querySelector('[data-el="mobileInlineInput"]')?.focus();
            }
            return;
        }
        if (act === 'submit-mobile-inline') {
            const inp = host.querySelector('[data-el="mobileInlineInput"]');
            const txt = inp?.value || '';
            if (inp)
                inp.value = '';
            return ingestText(txt, '口述/文本');
        }
        if (act === 'open-delegate')
            return openDelegateModal();
        if (act === 'set-delegate-role') {
            delegateRole = btn.dataset.val || '协作同事';
            return render();
        }
        if (act === 'create-handoff')
            return createHandoffGrant();
        if (act === 'refresh-session')
            return refreshState();
        if (act === 'copy-handoff') {
            const url = btn.dataset.url || '';
            if (navigator.clipboard?.writeText)
                navigator.clipboard.writeText(url).catch(() => { });
            showToast('已复制受限协作链接');
            return;
        }
        if (act === 'open-sheet') {
            activeSheet = { type: btn.dataset.sheet, key: btn.dataset.key || undefined };
            return render();
        }
        if (act === 'close-sheet') {
            activeSheet = null;
            return render();
        }
        if (act === 'sheet-backdrop') {
            if (e.target.closest('[data-stop="true"]'))
                return;
            activeSheet = null;
            return render();
        }
        if (act === 'pick-scene') {
            activeSheet = null;
            return startScene(btn.dataset.scene);
        }
        if (act === 'submit-mobile-paste') {
            const txt = host.querySelector('[data-el="mobilePasteText"]')?.value || '';
            activeSheet = null;
            return ingestText(txt, '口述/文本');
        }
        if (act === 'use-sample-mobile') {
            activeSheet = null;
            return ingestText(state.scene.samplePasteText || '', '口述示例');
        }
        if (act === 'use-live-entity-sample') {
            activeSheet = null;
            return ingestText('我叫林小禾，大学毕业，在国家电网做电力工程师，2020年入职，已婚，手机13800138000，紧急联系人填我妈林芳，电话13700137000', '口述示例');
        }
        if (act === 'pick-file')
            return openFilePicker();
        if (act === 'toggle-voice')
            return toggleVoiceRecord();
        if (act === 'cancel-voice')
            return stopVoiceRecord(true);
        if (act === 'finish-voice')
            return stopVoiceRecord(false);
        if (act === 'apply-recall')
            return applyProfileRecall();
        if (act === 'clear-profile')
            return clearSavedProfile();
        if (act === 'toggle-all')
            return toggleAllFieldsView(btn.dataset.force === 'true');
        if (act === 'toggle-facts') {
            factsExpanded = !factsExpanded;
            return render();
        }
        if (act === 'toggle-pii') {
            showFullPii = !showFullPii;
            return render();
        }
        if (act === 'toggle-ledger') {
            ledgerExpanded = !ledgerExpanded;
            return render();
        }
        if (act === 'toggle-micro-drawer') {
            microDrawerOpen = !microDrawerOpen;
            return render();
        }
        if (act === 'restart-scene')
            return startScene(state.scene.id);
        if (act === 'cancel-edit') {
            e.stopPropagation();
            editingKey = null;
            return render();
        }
        if (act === 'edit-inline') {
            if (e.target.closest('.inline-edit-box'))
                return;
            const nextZone = btn.dataset.zone === 'focus' ? 'focus' : 'dossier';
            if (editingKey === btn.dataset.key && editingZone === nextZone) {
                editingKey = null;
            }
            else {
                editingKey = btn.dataset.key || null;
                editingZone = nextZone;
            }
            return render();
        }
        if (act === 'submit-canvas') {
            const txt = host.querySelector('[data-el="canvasText"]')?.value || '';
            return ingestText(txt, '口述/文本');
        }
        if (act === 'use-sample') {
            const ta = host.querySelector('[data-el="canvasText"]');
            if (ta)
                ta.value = state.scene.samplePasteText || '';
            return ingestText(state.scene.samplePasteText || '', '口述示例');
        }
        if (act === 'submit-micro-paste') {
            const txt = host.querySelector('[data-el="microPasteInput"]')?.value || '';
            return ingestText(txt, '口述/文本');
        }
        if (act === 'use-sample-micro')
            return ingestText(state.scene.samplePasteText || '', '口述示例');
        if (act === 'submit-ambient') {
            const inp = host.querySelector('[data-el="ambientInput"]');
            const txt = inp?.value || '';
            if (inp)
                inp.value = '';
            return ingestText(txt, '补充说明');
        }
        if (act === 'confirm-all-hyps')
            return confirmHypotheses();
        if (act === 'adopt-weak') {
            if (navigator.vibrate)
                navigator.vibrate(10);
            return confirmHypotheses([btn.dataset.key]);
        }
        if (act === 'reject-hyp') {
            if (activeSheet?.type === 'edit' && activeSheet.key === btn.dataset.key)
                activeSheet = null;
            return rejectHypotheses([btn.dataset.key]);
        }
        if (act === 'resolve-conflict') {
            if (navigator.vibrate)
                navigator.vibrate(10);
            let val = btn.dataset.val;
            try {
                val = JSON.parse(String(val));
            }
            catch { }
            return resolveConflict(btn.dataset.key, val);
        }
        const inTray = Boolean(btn.closest('[data-el="proseTray"]'));
        if (act === 'open-signoff-sheet') {
            triggerHaptic(8);
            activeTrayKey = null;
            activeSheet = { type: 'signoff' };
            return render();
        }
        if (act === 'clear-field') {
            triggerHaptic(6);
            const k = btn.dataset.key;
            dirtyInputs.delete(k);
            if (smartPasteSuggestion?.fieldKey === k)
                smartPasteSuggestion = null;
            return editField(k, '', { keepSheet: true });
        }
        if (act === 'append-email-domain') {
            triggerHaptic(8);
            const k = btn.dataset.key;
            const dom = btn.dataset.domain || '@qq.com';
            const inp = host.querySelector(`[data-role="text-field"][data-key="${k}"]`);
            const rawPrefix = String(dirtyInputs.get(k) ?? inp?.value ?? '').trim();
            const cleanLocal = rawPrefix.replace(/@.*$/, '') || 'name';
            const fullEmail = `${cleanLocal}${dom}`;
            if (inp)
                inp.value = fullEmail;
            return editField(k, fullEmail, { autoAdvanceTray: inTray });
        }
        if (act === 'save-focus-card') {
            triggerHaptic(10);
            const card = host.querySelector('[data-el="focusCard"]');
            if (card) {
                const inputs = Array.from(card.querySelectorAll('[data-role="text-field"]'));
                void (async () => {
                    for (const inp of inputs) {
                        const k = inp.dataset.key;
                        if (k && inp.value.trim()) {
                            await editField(k, inp.value.trim());
                        }
                    }
                })();
            }
            return;
        }
        if (act === 'step-chapter') {
            triggerHaptic(6);
            selectedChapterId = btn.dataset.chapter || null;
            return render();
        }
        if (act === 'apply-smart-paste') {
            if (!smartPasteSuggestion)
                return;
            triggerHaptic(10);
            const txt = smartPasteSuggestion.text;
            smartPasteSuggestion = null;
            return ingestText(txt, '智能剪贴板拆填');
        }
        if (act === 'dismiss-smart-paste') {
            smartPasteSuggestion = null;
            return render();
        }
        if (act === 'set-opt') {
            triggerHaptic(8);
            return editField(btn.dataset.key, btn.dataset.val, { autoAdvanceTray: inTray });
        }
        if (act === 'set-bool') {
            triggerHaptic(8);
            return editField(btn.dataset.key, btn.dataset.val === 'true', { autoAdvanceTray: inTray });
        }
        if (act === 'set-num' || act === 'step') {
            triggerHaptic(8);
            return editField(btn.dataset.key, Number(btn.dataset.val), { autoAdvanceTray: inTray });
        }
        if (act === 'toggle-multi') {
            const f = state.allGroups.flatMap((g) => g.fields).find((x) => x.key === btn.dataset.key);
            const cur = Array.isArray(f?.value) ? f.value.map(String) : [];
            const v = btn.dataset.val;
            const next = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
            return editField(btn.dataset.key, next, { keepSheet: true });
        }
        if (act === 'set-dr-long') {
            const k = btn.dataset.key;
            const s = host.querySelector(`[data-role="dr-start"][data-key="${k}"]`)?.value || '2020-05-01';
            return editField(k, [s, '长期'], { autoAdvanceTray: inTray });
        }
        if (act === 'send-sms') {
            smsHintCode = '884210';
            showToast('本地演示验证码：884210（已显示在按钮上）');
            return render();
        }
        if (act === 'commit-field') {
            const k = btn.dataset.key;
            const inp = host.querySelector(`[data-role="text-field"][data-key="${k}"]`);
            if (inp)
                return editField(k, inp.value, { autoAdvanceTray: inTray });
        }
        if (act === 'clear-sig')
            return editField(btn.dataset.key, '');
        if (act === 'finalize')
            return finalizeForm(false);
        if (act === 'finalize-micro')
            return finalizeForm(true);
    };
    const onChange = (e) => {
        const el = e.target;
        if (el.dataset.action === 'toggle-vault-key') {
            const k = el.dataset.key;
            vaultSelection.set(k, Boolean(el.checked));
            return render();
        }
        if (el.dataset.action === 'toggle-delegate-key') {
            const k = el.dataset.key;
            if (el.checked)
                delegateSelectedKeys.add(k);
            else
                delegateSelectedKeys.delete(k);
            return;
        }
        const targetHandoffMap = activeSheet?.type === 'relay_sim' ? relaySimValues : handoffValues;
        if (el.dataset.role === 'handoff-text-field') {
            targetHandoffMap[el.dataset.key] = el.value;
            return;
        }
        if (el.dataset.role === 'handoff-dr-start' || el.dataset.role === 'handoff-dr-end') {
            const k = el.dataset.key;
            const s = host.querySelector(`[data-role="handoff-dr-start"][data-key="${k}"]`)?.value || '';
            const en = host.querySelector(`[data-role="handoff-dr-end"][data-key="${k}"]`)?.value || '';
            if (s && en)
                targetHandoffMap[k] = [s, en];
            return;
        }
        if (!state)
            return;
        const inTray = Boolean(el.closest('[data-el="proseTray"]'));
        if (el.dataset.action === 'toggle-agree')
            return editField(el.dataset.key, el.checked);
        if (el.dataset.action === 'change-field')
            return editField(el.dataset.key, el.value, { autoAdvanceTray: inTray });
        if (el.dataset.role === 'text-field')
            return editField(el.dataset.key, el.value, { autoAdvanceTray: inTray });
        if (el.dataset.role === 'dr-start' || el.dataset.role === 'dr-end') {
            const k = el.dataset.key;
            const s = host.querySelector(`[data-role="dr-start"][data-key="${k}"]`)?.value || '';
            const en = host.querySelector(`[data-role="dr-end"][data-key="${k}"]`)?.value || '';
            if (s && en)
                return editField(k, [s, en], { autoAdvanceTray: inTray });
        }
    };
    const onInput = (e) => {
        const el = e.target;
        const targetHandoffMap = activeSheet?.type === 'relay_sim' ? relaySimValues : handoffValues;
        if (el?.dataset?.role === 'text-field')
            dirtyInputs.set(el.dataset.key, el.value);
        else if (el?.dataset?.role === 'handoff-text-field')
            targetHandoffMap[el.dataset.key] = el.value;
        else if (el?.dataset?.role === 'delegate-note')
            delegateNote = el.value;
        else if (el?.dataset?.el === 'mobileInlineInput') {
            el.closest('.m-omni-pill')?.classList.toggle('has-text', el.value.trim().length > 0);
        }
    };
    const onKeydown = (e) => {
        if (recording && e.key === 'Escape') {
            e.preventDefault();
            stopVoiceRecord(true);
            return;
        }
        const el = e.target;
        if (el?.dataset?.el === 'vnComposerInput' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
            e.preventDefault();
            const txt = el.value;
            el.value = '';
            ingestText(txt, '口述/文本');
        }
        else if (el?.dataset?.el === 'mobileInlineInput' && e.key === 'Enter' && !e.isComposing) {
            e.preventDefault();
            const txt = el.value;
            el.value = '';
            ingestText(txt, '口述/文本');
        }
        else if (el?.dataset?.el === 'proseDesktopInput' && e.key === 'Enter' && !e.isComposing) {
            e.preventDefault();
            const txt = el.value;
            el.value = '';
            ingestText(txt, '口述/文本');
        }
        else if (el?.dataset?.el === 'embeddedInlineInput' && e.key === 'Enter' && !e.isComposing) {
            e.preventDefault();
            const txt = el.value;
            el.value = '';
            ingestText(txt, '口述/文本');
        }
        else if (el?.dataset?.el === 'canvasText' && (e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            e.preventDefault();
            ingestText(el.value, '口述/文本');
        }
        else if (el?.dataset?.el === 'ambientInput' && e.key === 'Enter') {
            e.preventDefault();
            const txt = el.value;
            el.value = '';
            ingestText(txt, '补充说明');
        }
        else if (el?.dataset?.el === 'microPasteInput' && e.key === 'Enter') {
            e.preventDefault();
            ingestText(el.value, '口述/文本');
        }
        else if (el?.dataset?.role === 'text-field' && e.key === 'Enter' && el.tagName === 'INPUT') {
            e.preventDefault();
            const inTray = Boolean(el.closest('[data-el="proseTray"]'));
            editField(el.dataset.key, el.value, { autoAdvanceTray: inTray });
        }
    };
    const onDragOver = (e) => {
        e.preventDefault();
        host.querySelector('[data-el="dropZone"]')?.classList.add('dragover');
    };
    const onDragLeave = () => host.querySelector('[data-el="dropZone"]')?.classList.remove('dragover');
    const onDrop = (e) => {
        e.preventDefault();
        host.querySelector('[data-el="dropZone"]')?.classList.remove('dragover');
        if (e.dataTransfer?.files?.length)
            ingestFiles(e.dataTransfer.files);
    };
    const onPaste = (e) => {
        if (activeHandoffId)
            return;
        const items = e.clipboardData?.items || [];
        for (const it of Array.from(items)) {
            if (it.type && it.type.startsWith('image/')) {
                const f = it.getAsFile();
                if (f) {
                    e.preventDefault();
                    ingestFiles([f]);
                    return;
                }
            }
        }
        const targetEl = e.target;
        if (targetEl?.dataset?.role === 'text-field' && targetEl.tagName === 'INPUT') {
            const text = e.clipboardData?.getData('text/plain') || '';
            const fieldKey = targetEl.dataset.key || '';
            if (fieldKey && !/(address|addr|地址|desc|remark|reason|事由)/i.test(fieldKey) && looksLikeMultiFieldPaste(text)) {
                smartPasteSuggestion = { fieldKey, text: text.trim() };
                setTimeout(() => render(), 20);
            }
        }
    };
    const onFocusIn = (e) => {
        const el = e.target;
        if (!el || !isMobileUi())
            return;
        if (el.matches('input, textarea, select') && !el.closest('.m-dock') && !el.closest('.apf-emb-action-bar')) {
            setTimeout(() => {
                try {
                    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
                }
                catch { }
            }, 260);
        }
    };
    const onVisualViewportResize = () => {
        if (typeof window === 'undefined' || !window.visualViewport)
            return;
        const kb = Math.max(0, Math.round(window.innerHeight - window.visualViewport.height - window.visualViewport.offsetTop));
        host.style.setProperty('--vv-kb', kb > 60 ? `${kb}px` : '0px');
    };
    const onResize = () => { if (state || activeHandoffId)
        render(); };
    const onWindowFocus = () => {
        if (!activeHandoffId && state?.directive?.activeHandoffs?.some((h) => h.status === 'open')) {
            refreshState();
        }
    };
    const onVisibilityChange = () => {
        if (document.visibilityState === 'visible' &&
            !activeHandoffId &&
            state?.directive?.activeHandoffs?.some((h) => h.status === 'open')) {
            refreshState();
        }
    };
    const onStorageSync = (e) => {
        if (e.key === 'apf_cip_handoff_sync' &&
            !activeHandoffId &&
            state?.directive?.activeHandoffs?.some((h) => h.status === 'open')) {
            refreshState();
        }
    };
    $el('sceneSelect').addEventListener('change', onSceneChange);
    $el('fileInput').addEventListener('change', onFileChange);
    host.addEventListener('click', onClick);
    host.addEventListener('change', onChange);
    host.addEventListener('input', onInput);
    host.addEventListener('keydown', onKeydown);
    host.addEventListener('dragover', onDragOver);
    host.addEventListener('dragleave', onDragLeave);
    host.addEventListener('drop', onDrop);
    host.addEventListener('focusin', onFocusIn);
    document.addEventListener('paste', onPaste);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onVisualViewportResize);
    window.visualViewport?.addEventListener('scroll', onVisualViewportResize);
    window.addEventListener('focus', onWindowFocus);
    window.addEventListener('storage', onStorageSync);
    window.addEventListener('pointermove', onWindowVoicePointerMove);
    window.addEventListener('pointerup', onWindowVoicePointerUp);
    window.addEventListener('pointercancel', onWindowVoicePointerCancel);
    // Boot!
    if (activeHandoffId) {
        loadHandoff(activeHandoffId);
    }
    else {
        startScene(options.initialSceneId || params.get('scene') || 'credit_intake');
    }
    return {
        switchScene: async (sceneId) => {
            dynamicSchema = null;
            await startScene(sceneId);
        },
        loadSchema: loadDynamicSchema,
        ingestText: async (text, summary) => {
            await ingestText(text, summary);
        },
        editField: async (key, value) => {
            await editField(key, value);
        },
        setView(nextView) {
            uiExperience = (0, surfaceCatalog_1.normalizeIntakeView)(nextView);
            editingKey = null;
            activeSheet = null;
            activeTrayKey = null;
            render();
        },
        getView() {
            return uiExperience;
        },
        refresh: refreshState,
        setTheme(nextTheme) {
            applyThemeToHost((0, theme_1.resolveIntakeTheme)(nextTheme));
            if (resolvedTheme.submitTextOverride && !options.interaction?.copy?.submitCta) {
                policy = (0, interaction_1.resolveInteractionConfig)({ ...policy, copy: { ...policy.copy, submitCta: resolvedTheme.submitTextOverride } });
            }
            render();
        },
        setInteraction(nextInteraction) {
            policy = (0, interaction_1.resolveInteractionConfig)(nextInteraction, resolvedTheme.submitTextOverride);
            if (!policy.allowedViews.includes(uiExperience)) {
                uiExperience = policy.defaultView;
            }
            render();
        },
        getState() {
            return state;
        },
        destroy() {
            clearTimeout(toastTimer);
            clearTimeout(settleTimer);
            if (recording)
                stopVoiceRecord(true);
            cleanupVoiceMonitors();
            stopPipelineTicker();
            host.removeEventListener('click', onClick);
            host.removeEventListener('change', onChange);
            host.removeEventListener('input', onInput);
            host.removeEventListener('keydown', onKeydown);
            host.removeEventListener('dragover', onDragOver);
            host.removeEventListener('dragleave', onDragLeave);
            host.removeEventListener('drop', onDrop);
            host.removeEventListener('focusin', onFocusIn);
            document.removeEventListener('paste', onPaste);
            document.removeEventListener('visibilitychange', onVisibilityChange);
            window.removeEventListener('resize', onResize);
            window.visualViewport?.removeEventListener('resize', onVisualViewportResize);
            window.visualViewport?.removeEventListener('scroll', onVisualViewportResize);
            window.removeEventListener('focus', onWindowFocus);
            window.removeEventListener('storage', onStorageSync);
            window.removeEventListener('pointermove', onWindowVoicePointerMove);
            window.removeEventListener('pointerup', onWindowVoicePointerUp);
            window.removeEventListener('pointercancel', onWindowVoicePointerCancel);
            container.innerHTML = '';
        },
    };
}
