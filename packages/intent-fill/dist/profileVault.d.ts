import type { FormItem, FormSchema } from '@agentprismform/core';
import type { DictionaryBundle, FieldPolicyResolver, FormCoreLike } from './types';
export type SemanticSlotId = 'person.name' | 'contact.phone' | 'contact.email' | 'contact.wechat' | 'person.address' | 'person.city' | 'person.education' | 'person.degree' | 'person.marriage' | 'person.housing' | 'person.workStatus' | 'person.jobTitle' | 'person.workStartYear' | 'org.name' | 'org.address' | 'org.phone' | 'org.type' | 'emergency.name' | 'emergency.phone' | 'emergency.relation';
/** 领域适配包可扩展的命名空间语义槽标识（如 `fintech.credit_code`、`healthcare.allergy`） */
export type CustomSemanticSlotId = `${string}.${string}`;
export type AnySemanticSlotId = SemanticSlotId | CustomSemanticSlotId;
export type SemanticSlotResolver = (item: FormItem) => AnySemanticSlotId | string | null | undefined;
export interface StoredProfileEntry {
    value: unknown;
    displayLabel?: string;
    updatedAt: string;
}
export interface SemanticProfileSnapshot {
    version: 1;
    slots: Partial<Record<AnySemanticSlotId, StoredProfileEntry>>;
    exactKeys: Record<string, StoredProfileEntry>;
}
export interface ProfileStorageAdapter {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}
export interface RecallPreviewItem {
    key: string;
    label: string;
    value: unknown;
    displayValue: string;
    slot: AnySemanticSlotId | null;
    matchedBy: 'semantic' | 'exact_key';
    currentlyVisible: boolean;
}
export interface SemanticProfileVaultOptions {
    storage?: ProfileStorageAdapter;
    storageKey?: string;
    /** 默认 false：严禁把身份证号/银行卡号/密码等高敏感凭证存入通用跨表记忆 */
    allowHighSensitivity?: boolean;
    /** 领域包扩展语义槽推断器（仍受高敏红线与 forbidden 拦截保护） */
    slotResolvers?: SemanticSlotResolver[];
    /** 可选自定义字段策略分类器（用于过滤领域自定义主权红线项） */
    policyResolver?: FieldPolicyResolver;
}
/**
 * 行业无关的通用语义槽推断：
 * 根据任意 FormItem 的 type / key / label 自动归类至标准语义槽，
 * 严禁包含主权红线项（协议/签名/上传/验证码）与单次交易项（评分/日期/人数等）。
 */
export declare function inferSemanticSlot(item: FormItem, options?: {
    allowHighSensitivity?: boolean;
    slotResolvers?: SemanticSlotResolver[];
    policyResolver?: FieldPolicyResolver;
}): AnySemanticSlotId | null;
/**
 * 跨表值对齐：即使表 A 用码值 "20"（大学本科）、表 B 用码值 "bachelor"（本科）或纯文本框，
 * 也能在 0ms 内零大模型准确映射为目标表单合法值。
 */
export declare function resolveProfileValueForItem(item: FormItem, entry: StoredProfileEntry, dictionaryBundle?: DictionaryBundle | null, runtimeField?: any): {
    value: unknown;
    displayValue: string;
} | null;
export declare function createMemoryProfileStorage(): ProfileStorageAdapter;
/**
 * SemanticProfileVault（100% 零 Node 依赖，行业无关）：
 * 跨任意 FormSchema、跨不同字段命名与选项码表的 1ms 本机语义档案预填引擎。
 */
export declare class SemanticProfileVault {
    private readonly storage;
    private readonly storageKey;
    private readonly allowHighSensitivity;
    private readonly slotResolvers;
    private readonly policyResolver?;
    constructor(options?: SemanticProfileVaultOptions);
    snapshot(): SemanticProfileSnapshot;
    private save;
    clear(): void;
    /**
     * 从任意已填 FormSchema 捕获可复用的非主权字段值，写入语义槽与精确键。
     */
    captureFromSchema(schema: FormSchema, values: Record<string, unknown>, options?: {
        dictionaryLabelMap?: ReadonlyMap<string, string>;
        dictionaryBundle?: DictionaryBundle | null;
        runtimeFields?: Record<string, any>;
        slotResolvers?: SemanticSlotResolver[];
        policyResolver?: FieldPolicyResolver;
    }): number;
    /**
     * 预览当前任意 FormSchema 可一键沿用的全部字段（含两趟联动可能解锁的条件子项）。
     */
    previewRecall(schema: FormSchema, runtimeFields: Record<string, any>, options?: {
        dictionaryBundle?: DictionaryBundle | null;
        slotResolvers?: SemanticSlotResolver[];
        policyResolver?: FieldPolicyResolver;
    }): RecallPreviewItem[];
    /**
     * 直接对真实 FormCore 执行两趟安全沿用（1ms）：
     * 第一趟写当前可见字段（触发 BFS 联动）；第二趟仅写被第一趟点亮的联动子项，严禁误写不满足条件的隐藏项。
     */
    applyRecallToCore(schema: FormSchema, core: FormCoreLike, options?: {
        dictionaryBundle?: DictionaryBundle | null;
        slotResolvers?: SemanticSlotResolver[];
        policyResolver?: FieldPolicyResolver;
        onAppliedKey?: (key: string, value: unknown) => void;
    }): {
        applied: RecallPreviewItem[];
        skippedHiddenCount: number;
    };
}
