import type { FormSchema } from '@agentprismform/core';
import { SemanticProfileVault } from '../profileVault';
import type { ActiveOptionItem, DictionaryBundle, FillLocale, FormCoreLike, ImageExtractionOptions, IntentModelAdapter } from '../types';
import type { CognitiveFinalizeResult, CognitiveIntakeSessionOptions, EvidenceAttachmentRef, EvidenceItem, EvidenceKind, IntakeDomainPlugin, ScopedHandoffGrant, ScopedHandoffView, SovereignActionCompletionOptions, SurfaceDirective } from './types';
/**
 * CognitiveIntakeSession（CIP v1.0 核心状态机，100% 零 Node 依赖）：
 * 实现全部 7 条协议不变量：
 * 1) Evidence Graph 证据留痕 + 材料即数据；
 * 2) 三层可信态（VERIFIED_FACT / DERIVED_HYPOTHESIS / CONFLICT）；
 * 3) 影子 BFS 联动预演（Speculative BFS Shadow Evaluation），杜绝确认推演后假进度回退；
 * 4) 有界多跳关联衍生（maxDepth = 2）+ 外部 MCP 发散建议（PII Stripper 护栏）+ 3s fail-open；
 * 5) Revision-Ticket 并发竞态保护（异步发散绝不覆写人类手改）；
 * 6) 主权红线与未确认推演/冲突 fail-closed 拦截；
 * 7) 动态 SurfaceDirective 显影决策（micro_direct / evidence_canvas / review_and_exceptions / sovereign_signoff）。
 */
export declare class CognitiveIntakeSession {
    readonly schema: FormSchema;
    readonly core: FormCoreLike;
    readonly adapter: IntentModelAdapter;
    readonly profileVault: SemanticProfileVault | null;
    readonly dictionaryBundle: DictionaryBundle | null;
    readonly locale: FillLocale;
    readonly plugins: readonly IntakeDomainPlugin[];
    private readonly itemsByKey;
    private readonly providers;
    private readonly policyResolver?;
    private readonly riskResolver?;
    private readonly optionsProviders;
    private readonly entityResolvers;
    private readonly slotResolvers;
    private readonly runServerValidate;
    private readonly createShadowCore?;
    private readonly dynamicOptionsCache;
    private readonly remoteOptionsTtlCache;
    private readonly entityTtlCache;
    revision: number;
    forceAllFieldsView: boolean;
    readonly evidenceList: EvidenceItem[];
    private readonly facts;
    private readonly hypotheses;
    private readonly conflicts;
    private readonly partialAddressHints;
    private readonly serverValidateFailedKeys;
    private readonly activeHandoffs;
    private shadowVisibleKeys;
    private lastRawText;
    constructor(options: CognitiveIntakeSessionOptions);
    private getEffectiveRuntimeField;
    private getEffectivePolicy;
    private getEffectiveOptions;
    private getRuntimeValuesSnapshot;
    /**
     * 通用远程/级联选项刷新（通过注册的 RemoteOptionsProvider SPI 按需拉取并同步到 FormCore）：
     * - 支持 TTL 缓存与超时 fail-open（绝不阻塞主流程）；
     * - 传 targetKeys 时仅刷新指定字段；省略时刷新所有当前可见且尚无选项（或存在依赖变更）的远程字典字段。
     */
    refreshRemoteOptions(targetKeys?: string[]): Promise<Record<string, ActiveOptionItem[]>>;
    private refreshDependentRemoteOptions;
    /**
     * 执行结构化实体解析 SPI（针对 mention_only 或 EntityResolver.supports 匹配的字段）：
     * - 强制经过 sanitizeEntityForEnrichment PII Stripper 脱敏护栏；
     * - 将返回的 EntityCandidate[] 升级为含 alternatives 与 sideEffects 的 DERIVED_HYPOTHESIS。
     */
    private resolveMentionEntities;
    private isArtifactUploadBindable;
    private buildFieldClaim;
    /**
     * 影子 BFS 联动预演（同步版）：
     * 结合 FormCore 当前值 + 强/中置信推演值预判哪些条件子字段会被点亮，确保同轮抽槽与诚实进度条。
     */
    private refreshShadowVisibilitySync;
    private refreshShadowVisibility;
    private buildSpeculativeRuntimeFields;
    /**
     * 统一处理从自然口述抽取的个人常住地址（person.address）：
     * - 仅陈述省市/区县（如“我住在珠海”）-> 不标记为完整事实、绝不编造门牌，写入 partialAddressHints 预填“广东省珠海市”并引导补充街道门牌；
     * - 包含小区/地标（如“珠海华发新城”）-> 补全省市前缀作为推演假设，并触发 Wave 2 POI 反解析补齐所属区县；
     * - 包含详细街道门牌（如“珠海香洲区情侣中路88号”）-> 0ms 自动补齐缺失省市前缀后直接记为 VERIFIED_FACT。
     */
    private handleExtractedPersonAddress;
    /**
     * 写入一条 VERIFIED_FACT（自动处理跨证据冲突检测与 FormCore 落位）。
     */
    private applyVerifiedFact;
    private applyDerivationProposal;
    /**
     * 执行有界多跳衍生（maxDepth = 2），支持分波运行（Wave 1 本地同步/极速 + Wave 2 外部异步）。
     */
    private runDerivationWave;
    private syncFactsToCoreTwoPass;
    private isShadowedByRequiredSameLabelSibling;
    private hasMatchedSiblingDutyField;
    private isDuplicateSubstringOfVerifiedFactMention;
    private captureProfileVault;
    /**
     * 投递证据（支持文本/口述、图片/营业执照、结构化 patch 或外部 MCP 工具回传）
     * - 可选开启 fastWave0 + onProgress：先在 ~10ms 内输出 Wave 0 原话确定性预填 + 本地衍生首帧，
     *   再对剩余未填窄切片执行本地小模型流式逐字段抽取（onPartialField），大幅压缩首屏与总耗时。
     */
    ingestEvidence(input: {
        kind: EvidenceKind;
        text?: string;
        imageBase64?: string;
        imageOptions?: ImageExtractionOptions;
        patch?: Record<string, unknown>;
        attachmentRef?: EvidenceAttachmentRef;
        summary?: string;
        actorId?: string;
        runEntityEnrichmentInline?: boolean;
        fastWave0?: boolean;
        onProgress?: (event: {
            stage: 'wave0' | 'llm_field' | 'wave1';
            directive: SurfaceDirective;
            elapsedMs: number;
            fieldKey?: string;
        }) => void;
    }): Promise<SurfaceDirective>;
    /**
     * Wave 2（非阻塞后台发散）：在 Wave 1 渲染完后异步执行外部实体/MCP 补全与 EntityResolver，受 Revision-Ticket 保护。
     */
    runAsyncEnrichment(): Promise<SurfaceDirective>;
    /**
     * 本机语义档案一键带入（1ms，自动记录为 profile_vault 证据并执行两趟安全沿用）。
     */
    applyProfileRecall(): Promise<{
        appliedCount: number;
        directive: SurfaceDirective;
    }>;
    /**
     * 人类本人直接手改任意栏位（最高优先级，递增版本号作废过期的异步发散结果）。
     */
    setManualField(key: string, value: unknown): Promise<SurfaceDirective>;
    /**
     * 批量或单项确认 DERIVED_HYPOTHESIS（默认仅批确认 high/medium 项；low 弱建议必须显式指定 key 才会采用！）。
     * 若被确认的推演或所选候选携带 sideEffects，则原子回写所有非红线附属字段并完整记入 ProvenanceLedger。
     */
    confirmHypotheses(keys?: string[], overrides?: Record<string, unknown>): Promise<SurfaceDirective>;
    /**
     * 选定某条推演的多候选之一（按索引或目标值匹配）并原子触发 sideEffects 关联回写。
     */
    confirmHypothesisAlternative(key: string, choiceIndexOrValue: number | unknown): Promise<SurfaceDirective>;
    /**
     * 外部宿主完成主权动作/外跳任务（如协议勾选、手写签名、活体核身、税务/第三方授权、地图选点）后的标准回执入口：
     * - 记录 sovereign_receipt 证据与可选 receiptId 流水号；
     * - 解除该字段在 sovereignActions 中的阻塞，支持附带 sideEffects 多字段回写，并完整进入 ProvenanceLedger。
     */
    completeSovereignAction(key: string, value: unknown, options?: SovereignActionCompletionOptions): Promise<SurfaceDirective>;
    /**
     * 拒绝一条或多条推演：若被拒绝字段是某条件分支上游，其派生的影子子推演也会级联撤销！
     */
    rejectHypotheses(keys: string[]): Promise<SurfaceDirective>;
    /**
     * 裁决跨证据冲突（Differential Choice 二选一）。
     */
    resolveConflict(key: string, chosenValue: unknown): Promise<SurfaceDirective>;
    /**
     * 为剩余未填项创建最小权限的多人定向协作接棒令牌（ScopedHandoffGrant）：
     * - 严禁委派协议/签名等主权红线字段；
     * - 同事打开协作链接时仅能看到 allowedKeys，对其余所有字段与个人隐私零可见！
     */
    createScopedHandoff(allowedKeys: string[], assigneeHint?: string, options?: {
        sessionId?: string;
        note?: string;
        createdBy?: string;
        ttlMinutes?: number;
    }): ScopedHandoffGrant;
    /**
     * 生成协作人专属受限视图（ScopedHandoffView）：物理隔离，仅暴露 allowedKeys 栏位元数据。
     */
    getScopedHandoffView(grantId: string): ScopedHandoffView | null;
    /**
     * 协作人提交定向补填结果：
     * - 越权栏位（不在 grant.allowedKeys 中或属于主权红线）一律物理拒绝并记录在 rejectedKeys；
     * - 合法栏位自动记为 handoff 证据（标注协作人角色）写入主会话，若有跨来源不一致照常触发 CONFLICT 裁决！
     */
    submitScopedHandoff(grantId: string, input: {
        values: Record<string, unknown>;
        actorLabel?: string;
        summary?: string;
    }): Promise<{
        ok: boolean;
        reason?: string;
        appliedKeys: string[];
        rejectedKeys: string[];
        directive: SurfaceDirective;
    }>;
    revokeScopedHandoff(grantId: string): boolean;
    private pruneHiddenHypotheses;
    /**
     * 终局确定性门禁（Fail-Closed）：
     * 只要存在任何未确认的 high/medium 推演、冲突、必填缺口或未完成主权项，严格拒绝封箱。
     */
    finalize(): CognitiveFinalizeResult;
    /**
     * 异步终局确定性门禁（支持 FormCore.collectFormDataAsync 执行 serverValidate 远程校验）：
     * 先通过全部同步门禁；若 FormCore 具备 collectFormDataAsync 且 Schema 含 serverValidate，则执行服务端异步校验（fail-closed）。
     */
    finalizeAsync(): Promise<CognitiveFinalizeResult>;
    /**
     * 确定性计算当前最优 SurfaceDirective（供 2.0 界面或 A2UI/MCP Elicitation 渲染消费）。
     */
    computeSurfaceDirective(): SurfaceDirective;
}
