import type { FormSchema } from '@agentprismform/core';
import type { AppliedFieldItem, DictionaryBundle, DictionaryFieldState, FieldProposalItem, FillLocale, FillMode, FillPlan, IntentModelAdapter, ReadinessReport, RejectedFieldItem } from './types';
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
    finalSubmission?: {
        submissionId: string;
        submittedAt: string;
        storageKey: string;
        schemaVersion: string;
        data: Record<string, unknown>;
    } | null;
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
    dataDir?: string;
}
/**
 * 1) form_intake_start — 初始化一个面向 Agent 的确定性实时信息收集会话。
 */
export declare function intakeStart(input: IntakeStartInput): Promise<{
    status: string;
    sessionId: string;
    sessionStatus: "collecting" | "ready_for_signoff" | "finalized";
    schemaTitle: string;
    locale: FillLocale;
    archetype: import("./types").FormArchetype;
    revision: number;
    activeContextSlice: import("./types").ActiveContextSlice;
    plan: FillPlan;
    readiness: ReadinessReport;
    nextQuestionForUser: string;
    handoffRecommended: boolean;
}>;
/**
 * 2) form_intake_turn — 提交一轮采集内容（支持 Agent 直接给 patch/mentions，也支持传原话 text 走 1ms 快通道或本地 SLM）。
 */
export declare function intakeSubmitTurn(input: IntakeTurnInput): Promise<{
    status: "preview" | "applied" | "empty" | "stale";
    sessionId: string;
    sessionStatus: "collecting" | "ready_for_signoff" | "finalized";
    revision: number;
    route: string;
    applied: AppliedFieldItem[];
    pendingConfirm: FieldProposalItem[];
    mentions: DictionaryFieldState[];
    rejected: RejectedFieldItem[];
    readiness: ReadinessReport;
    plan: FillPlan;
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
    sessionStatus: "collecting" | "ready_for_signoff" | "finalized";
    revision: number;
    confirmed: AppliedFieldItem[];
    resolvedDictionaries: DictionaryFieldState[];
    pendingConfirm: FieldProposalItem[];
    readiness: ReadinessReport;
    plan: FillPlan;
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
    status: "collecting" | "ready_for_signoff" | "finalized";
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
    readiness: ReadinessReport;
    plan: FillPlan;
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
 * 5) form_intake_finalize — 终局确定性门禁校验，全部通过后封箱产出标准 SubmissionEnvelope。
 */
export declare function intakeFinalize(input: IntakeFinalizeInput): Promise<{
    status: string;
    sessionId: string;
    sessionStatus: "collecting" | "ready_for_signoff" | "finalized";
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
