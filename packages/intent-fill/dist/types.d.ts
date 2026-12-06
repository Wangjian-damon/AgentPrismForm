import type { FormItem, FormSchema } from '@agentprismform/core';
export type FillLocale = 'zh-CN' | 'en-US';
export type FillMode = 'smart' | 'preview' | 'manual';
export type ExtractionPolicy = 'extractable' | 'mention_only' | 'forbidden';
export type FieldRiskLevel = 'NORMAL' | 'CRITICAL';
export interface ActiveOptionItem {
    code: string;
    name: string;
}
export interface ActiveFieldSlice {
    key: string;
    label: string;
    type: string;
    required: boolean;
    visible: boolean;
    /** 若为 true，表示当前隐藏但可被本轮同句中可见触发字段的 BFS 联动点亮 */
    conditionallyReachable: boolean;
    policy: ExtractionPolicy;
    risk: FieldRiskLevel;
    currentValue: unknown;
    hasValue: boolean;
    placeholder?: string;
    help?: string;
    options?: ActiveOptionItem[];
    min?: number;
    max?: number;
    triggerHint?: string;
    groupTitle?: string;
    duplicateLabel?: boolean;
}
export interface ActiveContextSlice {
    schemaTitle: string;
    storageKey: string;
    locale: FillLocale;
    extractableFields: ActiveFieldSlice[];
    conditionalFields: ActiveFieldSlice[];
    mentionFields: ActiveFieldSlice[];
    forbiddenFields: Array<{
        key: string;
        label: string;
        type: string;
        required: boolean;
        visible: boolean;
    }>;
}
export interface RawInferredEntry {
    value: unknown;
    reason?: string;
    confidence?: 'high' | 'medium' | 'low';
}
export interface RawExtractionResponse {
    patch: Record<string, unknown>;
    mentions: Record<string, string>;
    /** 可选：模型明确区分出的间接推测项（自动进入 DERIVED_HYPOTHESIS，绝不混入 VERIFIED_FACT） */
    inferred?: Record<string, RawInferredEntry>;
    /** 可选：对应栏位在用户原文中的原话引用（用于证据溯源展示） */
    quotes?: Record<string, string>;
    rawText?: string;
    model?: string;
    elapsedMs: number;
    omittedEmptyFields?: string[];
}
export interface ImageExtractionOptions {
    mimeType?: string;
    hintText?: string;
    signal?: {
        aborted: boolean;
        addEventListener?: (...args: any[]) => void;
    };
    locale?: FillLocale;
}
export interface IntentModelAdapter {
    readonly name: string;
    extract(text: string, slice: ActiveContextSlice, options?: {
        signal?: {
            aborted: boolean;
            addEventListener?: (...args: any[]) => void;
        };
        locale?: FillLocale;
        onPartialField?: (key: string, value: unknown) => void;
    }): Promise<RawExtractionResponse>;
    extractFromImage?(imageBase64: string, slice: ActiveContextSlice, options?: ImageExtractionOptions): Promise<RawExtractionResponse>;
    health?(): Promise<{
        ready: boolean;
        model?: string;
        message?: string;
    }>;
}
export interface ExtractionTicket {
    readonly id: number;
    readonly revision: number;
    readonly text: string;
}
export type ProposalReason = 'PREVIEW_MODE' | 'CRITICAL_FIELD' | 'OVERWRITE_EXISTING' | 'EXTERNAL_ENRICHMENT';
export interface FieldProposalItem {
    key: string;
    label: string;
    value: unknown;
    displayValue: string;
    previousValue: unknown;
    risk: FieldRiskLevel;
    reason: ProposalReason;
    sourceSummary?: string;
    explanation?: string;
}
export interface AppliedFieldItem {
    key: string;
    label: string;
    value: unknown;
    displayValue: string;
    previousValue: unknown;
    triggeredReveal?: string[];
}
export interface RejectedFieldItem {
    key: string;
    value: unknown;
    code: 'UNKNOWN_FIELD' | 'FORBIDDEN_FIELD' | 'FIELD_NOT_WRITABLE' | 'INVALID_TYPE' | 'INVALID_OPTION' | 'VALIDATION_FAILED';
    message: string;
}
export interface DictionaryOptionNode {
    code: string;
    name: string;
    aliases?: string[];
    children?: DictionaryOptionNode[];
}
export interface DictionaryBundle {
    version: 1;
    source: string;
    dictionaries: Record<string, {
        version: string;
        options: DictionaryOptionNode[];
    }>;
}
export type DictionaryStatus = 'missing' | 'awaiting_dictionary' | 'awaiting_confirmation' | 'resolved' | 'unmatched';
export interface DictionaryFieldState {
    key: string;
    raw: string;
    status: DictionaryStatus;
    token: string;
    code: string | null;
    label: string | null;
    value: unknown;
    source: string | null;
    version: string | null;
    candidates: Array<{
        id: string;
        code: string;
        label: string;
        path: Array<{
            code: string;
            name: string;
        }>;
    }>;
}
export interface ReadinessIssue {
    key: string;
    label: string;
    reason: string;
}
export interface ReadinessReport {
    complete: boolean;
    filledRequiredCount: number;
    totalRequiredCount: number;
    progressPercent: number;
    missingRequired: Array<{
        key: string;
        label: string;
        type: string;
    }>;
    invalidFields: ReadinessIssue[];
    pendingConfirmations: FieldProposalItem[];
    pendingMentions: DictionaryFieldState[];
    manualOnlyPending: Array<{
        key: string;
        label: string;
        type: string;
    }>;
    nextPrompt: string;
}
export type FormArchetype = 'micro' | 'branching' | 'multi-beat';
export type BeatKind = 'collect' | 'branch' | 'signoff';
export type BeatStatus = 'done' | 'active' | 'upcoming';
export interface QuickChipOption {
    value: unknown;
    label: string;
    selected: boolean;
}
export interface QuickChipGroup {
    key: string;
    label: string;
    type: string;
    required: boolean;
    options: QuickChipOption[];
}
export interface FillBeat {
    id: string;
    title: string;
    kind: BeatKind;
    status: BeatStatus;
    fieldKeys: string[];
    missingKeys: string[];
    guidance: string;
    spokenExample: string;
    quickChips: QuickChipGroup[];
    isBranchGate?: boolean;
}
export interface CrystallizedFieldItem {
    key: string;
    label: string;
    type: string;
    value: unknown;
    displayValue: string;
    maskedDisplayValue: string;
    isPii: boolean;
    risk: FieldRiskLevel;
    required: boolean;
    editable: boolean;
    justUpdated?: boolean;
}
export interface FillPlan {
    archetype: FormArchetype;
    beats: FillBeat[];
    activeBeatId: string;
    activeBeat: FillBeat;
    activeBeatIndex: number;
    prunedFieldKeys: string[];
    prunedFieldCount: number;
    estimatedSecondsLeft: number;
    crystallizedFields: CrystallizedFieldItem[];
}
export interface IntentTurnResult {
    status: 'applied' | 'preview' | 'empty' | 'stale';
    route: 'fast-path' | 'slm' | 'vision' | 'quick-chip';
    ticket: ExtractionTicket;
    mode: FillMode;
    applied: AppliedFieldItem[];
    pendingConfirm: FieldProposalItem[];
    mentions: DictionaryFieldState[];
    rejected: RejectedFieldItem[];
    readiness: ReadinessReport;
    plan: FillPlan;
    metadata: {
        model?: string;
        elapsedMs: number;
        omittedEmptyFields: string[];
        matchedRule?: string;
    };
}
export interface FormCoreLike {
    fields: Record<string, any>;
    setControlData: (key: string, value: any, opts?: any) => any;
    validateAll: () => boolean;
    collectFormData: (opts?: any) => Record<string, any>;
    on?: (event: any, fn: (...args: any[]) => void) => void;
    off?: (event: any, fn: (...args: any[]) => void) => void;
}
export interface IntentFillSessionOptions {
    schema: FormSchema;
    core: FormCoreLike;
    adapter: IntentModelAdapter;
    mode?: FillMode;
    locale?: FillLocale;
    dictionaryFields?: string[];
    criticalFields?: string[];
    reviewCritical?: boolean;
    protectOverwrite?: boolean;
    enableFastPath?: boolean;
    itemFilter?: (item: FormItem) => boolean;
}
