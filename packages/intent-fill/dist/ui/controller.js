"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createIntakeController = createIntakeController;
const providers_1 = require("../providers");
const focusDeck_1 = require("./focusDeck");
const interaction_1 = require("./interaction");
const localTransport_1 = require("./localTransport");
const localVault_1 = require("./localVault");
const proseComposer_1 = require("./proseComposer");
function createIntakeController(options) {
    const effectiveTransport = options.transport ||
        (options.schema
            ? (0, localTransport_1.createLocalCognitiveTransport)({
                schema: options.schema,
                meta: options.sceneMeta,
                providers: options.providers,
                extractionAdapter: options.extractionAdapter,
            })
            : null);
    if (!effectiveTransport) {
        throw new Error('createIntakeController requires either `transport` or `schema`.');
    }
    const effectiveVaultProvider = options.vaultProvider ||
        options.providers?.vault ||
        (options.hostProfile ? (0, providers_1.createHostProfileVaultProvider)(options.hostProfile) : null);
    let policy = (0, interaction_1.resolveInteractionConfig)(options.interaction);
    let state = null;
    let busyLabel = '';
    let error = null;
    let activeView = policy.defaultView;
    let selectedChapterId = null;
    let activeTrayKey = null;
    let lastUtterance = '';
    let recentTouchedKeys = new Set();
    let vaultSelection = new Map();
    let lastNotifiedSubmittedAt = null;
    let destroyed = false;
    let progressStage = 'idle';
    let lastStreamFieldKey = null;
    let waveTimings = {
        wave0Ms: null,
        wave1Ms: null,
        wave2Ms: null,
        streamedFields: 0,
    };
    const listeners = new Set();
    function computeSnapshot() {
        const focusPlan = state
            ? (0, focusDeck_1.buildFocusDeckPlan)(state, { selectedChapterId, recentTouchedKeys, lastUtterance })
            : null;
        const proseDoc = state
            ? (0, proseComposer_1.buildLivingProseDocument)(state, {
                selectedKey: activeTrayKey,
                recentTouchedKeys,
                customTemplates: policy.proseTemplates,
            })
            : null;
        const vaultSnap = policy.capabilities.vault ? (0, localVault_1.resolveVaultSnapshot)(effectiveVaultProvider, { allowDemoSeed: false }) : null;
        const vaultPlan = state && vaultSnap ? (0, localVault_1.matchVaultToState)(state, vaultSnap, vaultSelection.size > 0 ? vaultSelection : undefined) : null;
        const selObj = {};
        if (vaultPlan) {
            for (const m of vaultPlan.matched)
                selObj[m.fieldKey] = m.selected;
        }
        return {
            ready: Boolean(state),
            busyLabel,
            error,
            state,
            focusPlan,
            proseDoc,
            vaultPlan,
            activeView,
            selectedChapterId,
            activeTrayKey,
            interaction: policy,
            vaultSelection: selObj,
            progressStage,
            lastStreamFieldKey,
            waveTimings: { ...waveTimings },
        };
    }
    function emit() {
        if (destroyed)
            return;
        const snap = computeSnapshot();
        for (const fn of [...listeners]) {
            try {
                fn(snap);
            }
            catch {
                // 隔离单个订阅者错误，避免中断其他视图
            }
        }
    }
    function isStateReadyForSignoff(st) {
        if (!st)
            return false;
        const d = st.directive;
        if (d.mode === 'sovereign_signoff')
            return true;
        return (d.missingExceptions.length === 0 &&
            d.pendingHypotheses.length === 0 &&
            d.conflicts.length === 0 &&
            d.validationErrors.length === 0 &&
            (d.verifiedClaims.length > 0 || st.dossierFields.length > 0));
    }
    async function syncAutoTransition(wasReady = false) {
        if (!state)
            return;
        const nowReady = isStateReadyForSignoff(state);
        if (policy.autoProseOnReady && activeView === 'flow' && !wasReady && nowReady) {
            activeView = 'prose';
        }
        if (state.finalized && state.finalized.submittedAt !== lastNotifiedSubmittedAt) {
            lastNotifiedSubmittedAt = state.finalized.submittedAt;
            if (options.onComplete) {
                await options.onComplete(state.finalized, state);
            }
        }
    }
    async function runBusy(label, fn) {
        busyLabel = label;
        error = null;
        emit();
        try {
            return await fn();
        }
        catch (e) {
            error = e?.message || '操作失败，请重试';
            throw e;
        }
        finally {
            busyLabel = '';
            emit();
        }
    }
    const actions = {
        async start(sceneId) {
            return runBusy('正在载入表单…', async () => {
                selectedChapterId = null;
                activeTrayKey = null;
                recentTouchedKeys = new Set();
                lastUtterance = '';
                vaultSelection = new Map();
                lastNotifiedSubmittedAt = null;
                activeView = policy.defaultView;
                state = await effectiveTransport.start(sceneId || options.initialSceneId);
                return state;
            });
        },
        async editField(key, value, opts = {}) {
            if (!state)
                return null;
            const wasReady = isStateReadyForSignoff(state);
            return runBusy('正在更新…', async () => {
                state = await effectiveTransport.edit(state.sessionId, key, value);
                recentTouchedKeys = new Set([key]);
                if (opts.autoAdvanceTray && policy.continuousTrayAdvance && activeTrayKey === key) {
                    const doc = (0, proseComposer_1.buildLivingProseDocument)(state, { customTemplates: policy.proseTemplates });
                    const next = (0, proseComposer_1.findNextUnfilledSlot)(doc, state, key);
                    activeTrayKey = next ? next.key : null;
                }
                await syncAutoTransition(wasReady);
                return state;
            });
        },
        async ingestText(text, summary = '口述/文本') {
            if (!state || !text.trim())
                return state;
            const wasReady = isStateReadyForSignoff(state);
            lastUtterance = text.trim();
            progressStage = 'wave0';
            lastStreamFieldKey = null;
            waveTimings = { wave0Ms: null, wave1Ms: null, wave2Ms: null, streamedFields: 0 };
            return runBusy('正在整理信息…', async () => {
                if (effectiveTransport.ingestStream) {
                    const finalState = await effectiveTransport.ingestStream({
                        sessionId: state.sessionId,
                        kind: 'utterance',
                        text: text.trim(),
                        summary,
                    }, (frame) => {
                        if (frame.state)
                            state = frame.state;
                        if (frame.stage === 'wave0') {
                            progressStage = 'wave0';
                            waveTimings.wave0Ms = frame.elapsedMs ?? 0;
                        }
                        else if (frame.stage === 'llm_field') {
                            progressStage = 'llm_field';
                            lastStreamFieldKey = frame.fieldKey || null;
                            waveTimings.streamedFields++;
                        }
                        else if (frame.stage === 'wave1') {
                            progressStage = 'wave1';
                            waveTimings.wave1Ms = frame.elapsedMs ?? null;
                        }
                        else if (frame.stage === 'wave2') {
                            progressStage = 'wave2';
                            waveTimings.wave2Ms = frame.elapsedMs ?? null;
                        }
                        emit();
                    });
                    if (finalState)
                        state = finalState;
                }
                else {
                    state = await effectiveTransport.ingest({
                        sessionId: state.sessionId,
                        kind: 'utterance',
                        text: text.trim(),
                        summary,
                    });
                }
                progressStage = 'idle';
                await syncAutoTransition(wasReady);
                return state;
            });
        },
        async ingestImage(args) {
            if (!state)
                return null;
            const wasReady = isStateReadyForSignoff(state);
            return runBusy('正在识别图片材料…', async () => {
                state = await effectiveTransport.ingest({
                    sessionId: state.sessionId,
                    kind: 'image',
                    imageBase64: args.imageBase64,
                    fileName: args.fileName,
                    mimeType: args.mimeType,
                    summary: args.summary || args.fileName || '图片识别',
                });
                await syncAutoTransition(wasReady);
                return state;
            });
        },
        async confirmHypotheses(keys) {
            if (!state)
                return null;
            const wasReady = isStateReadyForSignoff(state);
            return runBusy('正在确认推演…', async () => {
                state = await effectiveTransport.confirmHypotheses(state.sessionId, keys);
                await syncAutoTransition(wasReady);
                return state;
            });
        },
        async rejectHypotheses(keys) {
            if (!state)
                return null;
            return runBusy('正在撤销推演…', async () => {
                state = await effectiveTransport.rejectHypotheses(state.sessionId, keys);
                return state;
            });
        },
        async resolveConflict(key, value) {
            if (!state)
                return null;
            const wasReady = isStateReadyForSignoff(state);
            return runBusy('正在裁决冲突…', async () => {
                state = await effectiveTransport.resolveConflict(state.sessionId, key, value);
                await syncAutoTransition(wasReady);
                return state;
            });
        },
        toggleVaultKey(fieldKey, selected) {
            const snap = computeSnapshot();
            if (!snap.vaultPlan)
                return;
            if (vaultSelection.size === 0) {
                for (const m of snap.vaultPlan.matched)
                    vaultSelection.set(m.fieldKey, m.selected);
            }
            const cur = vaultSelection.get(fieldKey) ?? true;
            vaultSelection.set(fieldKey, selected !== undefined ? selected : !cur);
            emit();
        },
        async applyVaultConsent() {
            const snap = computeSnapshot();
            if (!state || !snap.vaultPlan)
                return 0;
            const chosen = snap.vaultPlan.matched.filter((m) => m.selected);
            if (chosen.length === 0)
                return 0;
            const wasReady = isStateReadyForSignoff(state);
            return runBusy('正在授权预填…', async () => {
                const ordered = [...chosen].sort((a, b) => (a.fieldKey === 'work_status' ? -1 : b.fieldKey === 'work_status' ? 1 : 0));
                for (const item of ordered) {
                    if (!state)
                        break;
                    state = await effectiveTransport.edit(state.sessionId, item.fieldKey, item.resolvedValue);
                }
                await syncAutoTransition(wasReady);
                return ordered.length;
            });
        },
        saveToVault() {
            if (!state)
                return 0;
            const count = (0, localVault_1.saveStateToVaultProvider)(state, effectiveVaultProvider);
            emit();
            return count;
        },
        async createHandoff(args) {
            if (!state || !effectiveTransport.createHandoff)
                return null;
            return runBusy('正在生成协作链接…', async () => {
                const res = await effectiveTransport.createHandoff({
                    sessionId: state.sessionId,
                    allowedKeys: args.allowedKeys,
                    assigneeHint: args.assigneeHint,
                    note: args.note,
                });
                state = res.state;
                return { grantId: res.grant.grantId, handoffPath: res.handoffPath };
            });
        },
        async finalize(confirmPendingHypotheses = false) {
            if (!state)
                return null;
            return runBusy('正在核验并提交…', async () => {
                state = await effectiveTransport.finalize(state.sessionId, confirmPendingHypotheses);
                await syncAutoTransition();
                return state;
            });
        },
        setView(view) {
            if (!policy.allowedViews.includes(view))
                return;
            activeView = view;
            emit();
        },
        selectChapter(chapterId) {
            selectedChapterId = chapterId;
            emit();
        },
        openTray(fieldKey) {
            activeTrayKey = fieldKey;
            emit();
        },
        closeTray() {
            activeTrayKey = null;
            emit();
        },
        setInteraction(next) {
            policy = (0, interaction_1.resolveInteractionConfig)(next);
            if (!policy.allowedViews.includes(activeView)) {
                activeView = policy.defaultView;
            }
            emit();
        },
        async restart() {
            return actions.start(state?.scene.id || options.initialSceneId);
        },
    };
    return {
        getSnapshot: computeSnapshot,
        subscribe(listener) {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        actions,
        destroy() {
            destroyed = true;
            listeners.clear();
        },
    };
}
