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
    /** 可选：动态写入字段选项（与 FormCore.setControlOptions 对齐） */
    setControlOptions?: (key: string, options: any[]) => void;
    /** 可选：调用 FormCore 注册的远程 API（与 FormCore.fetchApi 对齐） */
    fetchApi?: (apiIdOrApi: string | any, injects?: Record<string, any>) => Promise<any>;
    /** 可选：执行异步收集与 serverValidate 远程校验（与 FormCore.collectFormDataAsync 对齐） */
    collectFormDataAsync?: (opts?: any) => Promise<Record<string, any>>;
    on?: (event: any, fn: (...args: any[]) => void) => void;
    off?: (event: any, fn: (...args: any[]) => void) => void;
}
/** 可插拔字段策略/风险判定的上下文 */
export interface FieldPolicyContext {
    readonly schema?: FormSchema;
    readonly runtimeField?: any;
    readonly dictionaryBundle?: DictionaryBundle | null;
    readonly resolvedOptions?: ActiveOptionItem[];
}
/** 领域适配包自定义字段抽取策略钩子：返回 undefined/null 时回退到内核默认策略 */
export type FieldPolicyResolver = (item: FormItem, ctx: FieldPolicyContext) => ExtractionPolicy | null | undefined;
/** 领域适配包自定义字段风险分级钩子：返回 undefined/null 时回退到内核默认分级 */
export type FieldRiskResolver = (item: FormItem, ctx: FieldPolicyContext) => FieldRiskLevel | null | undefined;
/** 远程/级联选项拉取请求 */
export interface RemoteOptionsRequest {
    readonly item: FormItem;
    readonly key: string;
    readonly schema: FormSchema;
    readonly runtimeValues: Record<string, unknown>;
    readonly core?: FormCoreLike;
    readonly signal?: AbortSignal;
}
/** 通用远程/级联字典拉取 SPI（零业务绑定，由领域适配包或宿主注入） */
export interface RemoteOptionsProvider {
    readonly id: string;
    readonly timeoutMs?: number;
    readonly cacheTtlMs?: number;
    /** 判断是否接管该字段的远程选项拉取（省略时默认接管所有空选项 select/radioGroup/checkboxGroup/cascader） */
    supports?(item: FormItem): boolean;
    /** 声明该字段选项依赖的上游字段键列表（上游变化时自动触发刷新） */
    dependsOn?(item: FormItem): string[];
    resolveOptions(req: RemoteOptionsRequest): Promise<ActiveOptionItem[] | null | undefined>;
}
/** 远程实体/搜索/地址解析请求（经过 PII Stripper 脱敏护栏） */
export interface EntityResolveRequest {
    readonly item: FormItem;
    readonly key: string;
    readonly rawMention: string;
    /** 经 PII Stripper 净化的安全查询词，建议优先使用 */
    readonly sanitizedQuery: string;
    readonly schema: FormSchema;
    readonly runtimeValues: Record<string, unknown>;
    readonly core?: FormCoreLike;
    readonly locale: FillLocale;
    readonly signal?: AbortSignal;
}
/** 远程实体解析返回的结构化候选项（支持主值 + 多字段原子回写 sideEffects） */
export interface EntityCandidate {
    value: unknown;
    displayValue: string;
    sourceHint?: string;
    confidenceBand?: 'high' | 'medium' | 'low';
    reason?: string;
    /** 选定该候选时同步原子回写的关联字段键值（如工商/POI 接口返回的附加字段） */
    sideEffects?: Record<string, unknown>;
}
/** 通用实体/地址/企业搜索解析 SPI（将 mention_only 升级为“检索候选 → 确认 → 多字段原子回写”） */
export interface EntityResolver {
    readonly id: string;
    readonly timeoutMs?: number;
    readonly cacheTtlMs?: number;
    supports(item: FormItem): boolean;
    resolve(req: EntityResolveRequest): Promise<EntityCandidate[]>;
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
    policyResolver?: FieldPolicyResolver;
    riskResolver?: FieldRiskResolver;
}
