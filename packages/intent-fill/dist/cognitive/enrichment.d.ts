import type { DerivationProvider } from './types';
export interface ExternalEntityLookupResult {
    canonicalName?: string;
    address?: string;
    orgTypeKeywords?: string[];
    rawTypeText?: string;
    sourceLabel: string;
}
export type ExternalEntityLookupFn = (sanitizedEntityName: string, signal?: AbortSignal) => Promise<ExternalEntityLookupResult | null>;
export interface ExternalEnrichmentProviderOptions {
    id?: string;
    lookup: ExternalEntityLookupFn;
    timeoutMs?: number;
    cacheTtlMs?: number;
}
/**
 * 清理百科/网页文本中的角标（如 `<sup...>[12]</sup>`、`[12]` 及 HTML 标签）。
 */
export declare function stripHtmlFootnotes(raw: string): string;
/**
 * 将企业性质/类型描述归一化为跨行业通用的选项关键词列表。
 */
export declare function classifyOrgTypeKeywords(rawTypeText: string): string[];
/**
 * 可插拔外部实体知识发散提供者（100% 零 Node 依赖，适配浏览器 / 小程序 / Node MCP 桥接）：
 * - 强制经过 sanitizeEntityForEnrichment（PII Stripper 脱敏闸门），手机号/身份证/邮箱永不外发；
 * - 内置内存 TTL 缓存，避免重复外部检索；
 * - 严格超时 fail-open（默认 2800ms），绝不阻塞用户交互。
 */
export declare function createExternalEnrichmentProvider(options: ExternalEnrichmentProviderOptions): DerivationProvider;
