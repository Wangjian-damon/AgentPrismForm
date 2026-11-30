import type { FormItem, FormSchema } from '@agentprismform/core';
import type { ActiveContextSlice, ActiveOptionItem, ExtractionPolicy, FieldRiskLevel, FillLocale } from './types';
export declare function isEmptyFieldValue(value: unknown): boolean;
export declare function extractStaticOptions(item: FormItem): ActiveOptionItem[] | undefined;
export declare function classifyFieldPolicy(item: FormItem, dictionaryFields?: ReadonlySet<string>): ExtractionPolicy;
export declare function classifyFieldRisk(item: FormItem, criticalFields?: ReadonlySet<string>): FieldRiskLevel;
export declare function collectSchemaItems(schema: FormSchema): FormItem[];
/**
 * 构建当前 FormCore 实时状态对应的窄上下文切片（ActiveContextSlice）：
 * - 只包含当前 visible && !disabled && !readonly 的字段；
 * - 额外识别“可被当前可见字段的 visible 联动直接点亮”的条件字段（conditionalFields），
 *   使得“我们 3 个人组队”这类单句多字段表达可在一轮内精准抽取并经 FormCore 联动校验。
 */
export declare function buildActiveContextSlice(schema: FormSchema, runtimeFields: Record<string, any>, options?: {
    locale?: FillLocale;
    dictionaryFields?: string[];
    criticalFields?: string[];
}): ActiveContextSlice;
/**
 * 为任意 FormSchema 动态编译适合 1.5B–7B 本地小模型的稀疏 JSON 补丁提示词。
 */
export declare function compileIntentPrompt(slice: ActiveContextSlice): string;
export interface SliceJsonSchema {
    type: 'object';
    additionalProperties: false;
    properties: Record<string, Record<string, unknown>>;
}
/**
 * 为端侧受约束解码（Constrained Decoding：llama.cpp GBNF / MLX / CoreML / WebLLM / Ollama format）
 * 从 ActiveContextSlice 确定性派生严格 JSON Schema：
 * - additionalProperties: false 从数学上禁止小模型编造未知字段或输出 forbidden（signature/agreement）；
 * - 静态选项字段锁定 enum 精确 code 列表，彻底消除 0.6B–2B 小模型的枚举幻觉；
 * - 字典/远程字段仅暴露 <key>_raw 字符串属性，防止模型瞎猜业务代码。
 */
export declare function buildSliceJsonSchema(slice: ActiveContextSlice): SliceJsonSchema;
