import type { FieldClaim, ProvenanceLedgerEntry, ScopedHandoffGrant, ScopedHandoffView, SurfaceDirective } from '../cognitive/types';
export interface UiFieldOption {
    code: string;
    name: string;
}
export interface UiFieldView {
    key: string;
    label: string;
    type: string;
    required: boolean;
    visible: boolean;
    isSovereign: boolean;
    policy: string;
    placeholder: string;
    props: Record<string, any>;
    options: UiFieldOption[] | null;
    value: unknown;
    displayValue: string;
    maskedValue: string;
    isPii: boolean;
    errMsg: string;
    tier: 'verified' | 'hypothesis' | 'weak' | 'conflict' | 'empty';
    sourceTag: string;
    claimReason: string;
    evidenceQuote?: string;
}
export interface UiGroupView {
    key: string;
    title: string;
    fields: UiFieldView[];
}
export interface UiSceneSummary {
    id: string;
    category: 'evidence' | 'direct';
    menuLabel: string;
    badge: string;
}
export interface UiSceneMeta {
    id: string;
    category: 'evidence' | 'direct';
    title: string;
    description?: string;
    badge: string;
    submitCta: string;
    issuedTitle: string;
    samplePasteLabel?: string;
    samplePasteText?: string;
    totalFields: number;
}
export interface UiClaimView extends FieldClaim {
    sourceTag?: string;
}
export interface UiDirectiveView extends Omit<SurfaceDirective, 'verifiedClaims' | 'pendingHypotheses' | 'weakSuggestions'> {
    verifiedClaims: UiClaimView[];
    pendingHypotheses: UiClaimView[];
    weakSuggestions: UiClaimView[];
}
export interface CognitiveWorkbenchState {
    ok?: boolean;
    sessionId: string;
    scene: UiSceneMeta;
    directive: UiDirectiveView;
    forceAllFieldsView: boolean;
    allGroups: UiGroupView[];
    sovereignFields: UiFieldView[];
    dossierFields: UiFieldView[];
    hasSavedProfile: boolean;
    finalized: {
        submittedAt: string;
        data: Record<string, unknown>;
        provenanceLedger: ProvenanceLedgerEntry[];
    } | null;
    scenes: UiSceneSummary[];
    appliedCount?: number;
    finalizeBlockedReason?: string;
    timings?: {
        ingestMs?: number;
        enrichMs?: number;
    };
}
export interface IngestStreamFrame {
    stage: 'wave0' | 'llm_field' | 'wave1' | 'wave2' | 'error';
    fieldKey?: string;
    elapsedMs?: number;
    state?: CognitiveWorkbenchState;
    error?: string;
}
export interface CognitiveIntakeTransport {
    start(sceneId?: string): Promise<CognitiveWorkbenchState>;
    /** 动态注入任意 FormSchema 启动会话（Agent 造表直通认知填表） */
    startSchema?(args: {
        schema: Record<string, any>;
        meta?: Record<string, any>;
        dataHubFormKey?: string;
    }): Promise<CognitiveWorkbenchState>;
    refresh?(sessionId: string): Promise<CognitiveWorkbenchState>;
    ingest(args: {
        sessionId: string;
        kind: 'utterance' | 'image' | 'document_text';
        text?: string;
        imageBase64?: string;
        fileName?: string;
        mimeType?: string;
        summary?: string;
    }): Promise<CognitiveWorkbenchState>;
    ingestStream?(args: {
        sessionId: string;
        kind: 'utterance' | 'image' | 'document_text';
        text?: string;
        imageBase64?: string;
        fileName?: string;
        mimeType?: string;
        summary?: string;
    }, onFrame: (frame: IngestStreamFrame) => void): Promise<CognitiveWorkbenchState | null>;
    enrich(sessionId: string): Promise<CognitiveWorkbenchState>;
    recall(sessionId: string): Promise<CognitiveWorkbenchState>;
    confirmHypotheses(sessionId: string, keys?: string[]): Promise<CognitiveWorkbenchState>;
    rejectHypotheses(sessionId: string, keys: string[]): Promise<CognitiveWorkbenchState>;
    resolveConflict(sessionId: string, key: string, value: unknown): Promise<CognitiveWorkbenchState>;
    edit(sessionId: string, key: string, value: unknown): Promise<CognitiveWorkbenchState>;
    toggleMode(sessionId: string, forceAllFieldsView: boolean): Promise<CognitiveWorkbenchState>;
    finalize(sessionId: string, confirmPendingHypotheses?: boolean): Promise<CognitiveWorkbenchState>;
    clearProfile(sessionId: string): Promise<CognitiveWorkbenchState>;
    transcribe?(audioBase64: string, options?: {
        partial?: boolean;
        sessionId?: string;
        mimeType?: string;
        language?: string;
    }): Promise<{
        text: string;
        elapsedMs?: number;
        busy?: boolean;
        partial?: boolean;
        duration?: number;
    }>;
    createHandoff?(args: {
        sessionId: string;
        allowedKeys: string[];
        assigneeHint?: string;
        note?: string;
    }): Promise<{
        ok: boolean;
        grant: ScopedHandoffGrant;
        handoffPath: string;
        state: CognitiveWorkbenchState;
    }>;
    getHandoff?(grantId: string): Promise<{
        ok: boolean;
        view: ScopedHandoffView;
    }>;
    submitHandoff?(args: {
        grantId: string;
        values: Record<string, unknown>;
        actorLabel?: string;
    }): Promise<{
        ok: boolean;
        reason?: string;
        appliedKeys?: string[];
        rejectedKeys?: string[];
        view?: ScopedHandoffView;
    }>;
}
export interface HttpTransportOptions {
    baseUrl?: string;
    fetchImpl?: typeof fetch;
}
/**
 * 标准 HTTP 传输适配器：直连 CIP 2.0 后端 API（支持浏览器、WebView 与同源/跨域部署）。
 */
export declare function createHttpCognitiveTransport(options?: HttpTransportOptions): CognitiveIntakeTransport;
