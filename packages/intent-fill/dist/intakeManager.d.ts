import type { FormSchema } from '@agentprismform/core';
import { type EnrichmentRequest, type ScopedHandoffGrant, type ScopedHandoffView } from './cognitive';
import type { AppliedFieldItem, DictionaryBundle, DictionaryFieldState, FieldProposalItem, FillLocale, FillMode, FillPlan, IntentModelAdapter, ReadinessReport, RejectedFieldItem } from './types';
export interface IntakeEnrichmentLogEntry {
    key: string;
    value: unknown;
    sourceSummary: string;
    reason: string;
    confirmed: boolean;
    appliedAt: string;
}
export interface PersistedIntakeSession {
    version: 1;
    sessionId: string;
    status: 'collecting' | 'ready_for_signoff' | 'finalized';
    createdAt: string;
    updatedAt: string;
    locale: FillLocale;
    mode: FillMode;
    reviewCritical: boolean;
    protectOverwrite: boolean;
    schema: FormSchema;
    values: Record<string, unknown>;
    touchedKeys: string[];
    pendingProposals: FieldProposalItem[];
    dictionaryBundle?: DictionaryBundle | null;
    dictionaryRawMentions: Record<string, string>;
    dictionaryChoices: Record<string, string>;
    revision: number;
    enrichmentLog?: IntakeEnrichmentLogEntry[];
    handoffs?: ScopedHandoffGrant[];
    rawUtterances?: string[];
    finalSubmission?: {
        submissionId: string;
        submittedAt: string;
        storageKey: string;
        schemaVersion: string;
        data: Record<string, unknown>;
    } | null;
}
export interface IntakeEnrichInput {
    sessionId: string;
    /** 模式 A：宿主 Agent 回填从外部检索 MCP（高德/百度地图、企查查、Tavily 等）查得的结构化字段 */
    patch?: Record<string, unknown>;
    /** 来源标识（例如 "高德地图 MCP" / "企查查 MCP" / "本地确定性推导"） */
    sourceSummary?: string;
    /** 补全/推演理由说明 */
    reason?: string;
    /** 默认 false（作为待确认建议等待用户/Agent 确认）；设为 true 时仅对非主权、非高危 PII 字段直接写入 */
    confirmImmediately?: boolean;
    /** 模式 B：自动执行 0 密钥离线推导（身份证/银行卡 BIN/USCC）+ 本地实体库 + 可选外部检索 */
    autoLookup?: boolean;
    /** 仅当 autoLookup=true 且显式为 true 时才允许调用外部配置的 MCP / 高德 / 公开检索（默认 false，零静默外网请求） */
    allowExternalLookup?: boolean;
    dataDir?: string;
}
export interface IntakeHandoffInput {
    sessionId: string;
    action: 'create' | 'get' | 'submit' | 'revoke';
    /** create：允许协作者补填的字段 key 白名单（自动剥离协议/签名等主权红线字段） */
    allowedKeys?: string[];
    /** create：协作者称呼（如 "财务同事" / "HR"） */
    assigneeHint?: string;
    /** create：附言备注 */
    note?: string;
    /** create：链接有效期（分钟，默认 1440） */
    ttlMinutes?: number;
    /** get / submit / revoke：目标授权码 grantId */
    grantId?: string;
    /** submit：协作者提交的字段值（越权字段将被拒绝并列入 rejectedKeys） */
    values?: Record<string, unknown>;
    /** submit：提交人称呼 */
    actorLabel?: string;
    dataDir?: string;
}
export interface CognitiveBridgeMeta {
    enrichmentRequests: EnrichmentRequest[];
    activeHandoffs: ScopedHandoffGrant[];
    enrichmentLogCount: number;
    nextEnrichmentHint: string | null;
}
export interface IntakeStartInput {
    schema?: FormSchema;
    schemaPath?: string;
    locale?: FillLocale;
    mode?: FillMode;
    reviewCritical?: boolean;
    protectOverwrite?: boolean;
    dictionaryBundle?: DictionaryBundle;
    dataDir?: string;
    sessionId?: string;
}
export interface IntakeTurnInput {
    sessionId: string;
    /** 方式 A：宿主 Agent 已理解用户对话，直接提交结构化稀疏补丁（0ms，零额外模型调用） */
    patch?: Record<string, unknown>;
    /** 方式 A 附带的大词表原话暂存 */
    mentions?: Record<string, string>;
    /** 方式 B：直接传入用户原话，经 1ms 快通道或本地 Ollama SLM 隐私抽槽 */
    text?: string;
    /** 方式 C：直接传入图片（Base64 或 data:image/... URL）或本地图片路径，走本地多模态视觉模型直出填槽 */
    imageBase64?: string;
    imagePath?: string;
    imageMimeType?: string;
    useLocalSlm?: boolean;
    ollamaUrl?: string;
    model?: string;
    visionModel?: string;
    adapter?: IntentModelAdapter;
    dataDir?: string;
}
export interface IntakeConfirmInput {
    sessionId: string;
    confirmKeys?: string[];
    rejectKeys?: string[];
    dictionaryBundle?: DictionaryBundle;
    chooseCandidate?: {
        key: string;
        candidateId: string;
        token: string;
    };
    dataDir?: string;
}
export interface IntakeFinalizeInput {
    sessionId: string;
    /** 仅用于接收明确由人类本人完成的协议勾选/签名等主权字段值 */
    manualValues?: Record<string, unknown>;
    /** 默认 false：终局后落盘文件自动脱敏 PII 字段并清除原话历史（返回值仍含完整 submission） */
    persistRawSubmission?: boolean;
    dataDir?: string;
}
/**
 * 1) form_intake_start — 初始化一个面向 Agent 的确定性实时信息收集会话。
 */
export declare function intakeStart(input: IntakeStartInput): Promise<{
    status: string;
    sessionId: string;
    sessionStatus: "finalized" | "collecting" | "ready_for_signoff";
    schemaTitle: string;
    locale: FillLocale;
    archetype: import("./types").FormArchetype;
    revision: number;
    activeContextSlice: import("./types").ActiveContextSlice;
    plan: FillPlan;
    readiness: ReadinessReport;
    cognitive: CognitiveBridgeMeta;
    nextQuestionForUser: string;
    handoffRecommended: boolean;
}>;
/**
 * 2) form_intake_turn — 提交一轮采集内容（支持 Agent 直接给 patch/mentions，也支持传原话 text 走 1ms 快通道或本地 SLM）。
 */
export declare function intakeSubmitTurn(input: IntakeTurnInput): Promise<{
    status: "preview" | "applied" | "empty" | "stale";
    sessionId: string;
    sessionStatus: "finalized" | "collecting" | "ready_for_signoff";
    revision: number;
    route: string;
    applied: AppliedFieldItem[];
    pendingConfirm: FieldProposalItem[];
    mentions: DictionaryFieldState[];
    rejected: RejectedFieldItem[];
    deterministicDerived: AppliedFieldItem[];
    readiness: ReadinessReport;
    plan: FillPlan;
    cognitive: CognitiveBridgeMeta;
    activeContextSlice: import("./types").ActiveContextSlice;
    nextQuestionForUser: string;
    handoffRecommended: boolean;
    metadata: {
        model?: string;
        elapsedMs: number;
        omittedEmptyFields: string[];
        matchedRule?: string;
    };
}>;
/**
 * 3) form_intake_confirm — 确认/丢弃高危或覆写待确认项，或加载版本化字典并选定多候选条目。
 */
export declare function intakeConfirm(input: IntakeConfirmInput): Promise<{
    status: string;
    sessionId: string;
    sessionStatus: "finalized" | "collecting" | "ready_for_signoff";
    revision: number;
    confirmed: AppliedFieldItem[];
    resolvedDictionaries: DictionaryFieldState[];
    pendingConfirm: FieldProposalItem[];
    readiness: ReadinessReport;
    plan: FillPlan;
    cognitive: CognitiveBridgeMeta;
    nextQuestionForUser: string;
    handoffRecommended: boolean;
}>;
/**
 * 4) form_intake_status — 只读查看当前采集进度、已收集脱敏摘要、待确认项与下一步缺口。
 */
export declare function intakeStatus(input: {
    sessionId: string;
    maskPii?: boolean;
    dataDir?: string;
}): Promise<{
    status: "finalized" | "collecting" | "ready_for_signoff";
    sessionId: string;
    schemaTitle: string;
    revision: number;
    collectedSummary: {
        key: string;
        label: string;
        value: string;
        isPii: boolean;
    }[];
    pendingConfirm: FieldProposalItem[];
    dictionaries: DictionaryFieldState[];
    enrichmentLog: IntakeEnrichmentLogEntry[];
    readiness: ReadinessReport;
    plan: FillPlan;
    cognitive: CognitiveBridgeMeta;
    activeContextSlice: import("./types").ActiveContextSlice;
    nextQuestionForUser: string;
    finalSubmission: {
        submissionId: string;
        submittedAt: string;
        storageKey: string;
        schemaVersion: string;
        data: Record<string, unknown>;
    } | null;
}>;
/**
 * 5) form_intake_enrich — CIP 2.0 双向外部检索与知识补全通道：
 * - 模式 A（宿主回填）：宿主 Agent 调用已装的高德/百度地图、企查查、天眼查或 Tavily MCP 后，将结果作为 patch 回填入会话；
 * - 模式 B（autoLookup）：触发内置 0 密钥离线推导（身份证/银行卡 BIN/USCC）+ 本地实体库 +（可选）配置好的外部检索器；
 * 严格遵守主权红线（agreement/signature 等禁止自动写入）与默认待确认防幻觉护栏。
 */
export declare function intakeEnrich(input: IntakeEnrichInput): Promise<{
    status: string;
    sessionId: string;
    sessionStatus: "finalized" | "collecting" | "ready_for_signoff";
    revision: number;
    applied: AppliedFieldItem[];
    proposed: FieldProposalItem[];
    pendingConfirm: FieldProposalItem[];
    rejected: RejectedFieldItem[];
    enrichmentLog: IntakeEnrichmentLogEntry[];
    readiness: ReadinessReport;
    plan: FillPlan;
    cognitive: CognitiveBridgeMeta;
    nextQuestionForUser: string;
    handoffRecommended: boolean;
}>;
/**
 * 6) form_intake_handoff — CIP 2.0 最小权限多人协作移交（ScopedHandoffGrant）：
 * - create：签发仅暴露指定非主权字段的协作授权码（自动剥离协议/签名）；
 * - get：返回物理隐私隔离的协作者视图（绝不泄露主会话其他字段或 PII）；
 * - submit：仅写入白名单内字段，越权篡改字段记入 rejectedKeys 并回流主会话；
 * - revoke：撤销未完成的协作授权码。
 */
export declare function intakeHandoff(input: IntakeHandoffInput): Promise<{
    status: string;
    sessionId: string;
    grant: ScopedHandoffGrant;
    strippedForbiddenKeys: string[];
    view: ScopedHandoffView;
    cognitive: CognitiveBridgeMeta;
    ok?: undefined;
    reason?: undefined;
    appliedKeys?: undefined;
    rejectedKeys?: undefined;
    sessionStatus?: undefined;
    revision?: undefined;
    readiness?: undefined;
    plan?: undefined;
    nextQuestionForUser?: undefined;
    handoffRecommended?: undefined;
} | {
    status: string;
    sessionId: string;
    view: ScopedHandoffView;
    grant?: undefined;
    strippedForbiddenKeys?: undefined;
    cognitive?: undefined;
    ok?: undefined;
    reason?: undefined;
    appliedKeys?: undefined;
    rejectedKeys?: undefined;
    sessionStatus?: undefined;
    revision?: undefined;
    readiness?: undefined;
    plan?: undefined;
    nextQuestionForUser?: undefined;
    handoffRecommended?: undefined;
} | {
    status: string;
    sessionId: string;
    grant: ScopedHandoffGrant;
    cognitive: CognitiveBridgeMeta;
    strippedForbiddenKeys?: undefined;
    view?: undefined;
    ok?: undefined;
    reason?: undefined;
    appliedKeys?: undefined;
    rejectedKeys?: undefined;
    sessionStatus?: undefined;
    revision?: undefined;
    readiness?: undefined;
    plan?: undefined;
    nextQuestionForUser?: undefined;
    handoffRecommended?: undefined;
} | {
    status: string;
    ok: boolean;
    sessionId: string;
    reason: string;
    grant: ScopedHandoffGrant;
    appliedKeys: never[];
    rejectedKeys: string[];
    strippedForbiddenKeys?: undefined;
    view?: undefined;
    cognitive?: undefined;
    sessionStatus?: undefined;
    revision?: undefined;
    readiness?: undefined;
    plan?: undefined;
    nextQuestionForUser?: undefined;
    handoffRecommended?: undefined;
} | {
    status: string;
    ok: boolean;
    sessionId: string;
    sessionStatus: "finalized" | "collecting" | "ready_for_signoff";
    revision: number;
    grant: ScopedHandoffGrant;
    appliedKeys: string[];
    rejectedKeys: string[];
    readiness: ReadinessReport;
    plan: FillPlan;
    cognitive: CognitiveBridgeMeta;
    nextQuestionForUser: string;
    handoffRecommended: boolean;
    strippedForbiddenKeys?: undefined;
    view?: undefined;
    reason?: undefined;
}>;
/**
 * 5) form_intake_finalize — 终局确定性门禁校验，全部通过后封箱产出标准 SubmissionEnvelope。
 */
export declare function intakeFinalize(input: IntakeFinalizeInput): Promise<{
    status: string;
    sessionId: string;
    sessionStatus: "finalized" | "collecting" | "ready_for_signoff";
    reason: string;
    readiness: ReadinessReport;
    nextQuestionForUser: string;
    submission?: undefined;
    readableSummary?: undefined;
} | {
    status: string;
    sessionId: string;
    sessionStatus: string;
    submission: {
        submissionId: string;
        submittedAt: string;
        storageKey: any;
        schemaVersion: string;
        data: Record<string, any>;
    };
    readableSummary: {
        key: string;
        label: string;
        displayValue: string;
    }[];
    reason?: undefined;
    readiness?: undefined;
    nextQuestionForUser?: undefined;
}>;
export declare function loadIntakeRecordRaw(sessionId: string, dataDir?: string): PersistedIntakeSession;
export declare function saveIntakeRecordRaw(record: PersistedIntakeSession, dataDir?: string): void;
