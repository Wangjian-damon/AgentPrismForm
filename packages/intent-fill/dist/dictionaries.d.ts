import type { DictionaryBundle, DictionaryFieldState } from './types';
/**
 * 确定性字典原话匹配器（移植并类型化自 SLM DictionaryState）：
 * - 选项代码只来自显式加载的版本化字典，绝不由模型编造；
 * - 支持别名归一化匹配、多候选歧义确认与过期令牌防误选。
 */
export declare class DictionaryMatcher {
    readonly fields: string[];
    private definitions;
    private records;
    private sequence;
    private readonly epoch;
    constructor(fields?: string[]);
    ensureField(key: string): void;
    load(bundle: DictionaryBundle): void;
    capture(key: string, raw: string): DictionaryFieldState;
    clear(key: string): void;
    clearAll(): void;
    state(key: string): DictionaryFieldState | null;
    choose(key: string, candidateId: string, token: string): DictionaryFieldState;
    allStates(): DictionaryFieldState[];
}
