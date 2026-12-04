import { type ExternalEntityLookupFn } from './cognitive/enrichment';
export interface StdioMcpServerConfig {
    command: string;
    args?: string[];
    env?: Record<string, string>;
    /** 指定要调用的 MCP 工具名；省略时自动从 tools/list 挑选匹配地理/企业查询的工具 */
    toolName?: string;
    /** 传递给工具的实体参数名，默认自动探测 query / keywords / keyword / name / company */
    argName?: string;
    sourceLabel?: string;
    timeoutMs?: number;
}
/**
 * 零依赖标准 JSON-RPC 2.0 stdio MCP 客户端（单次受控请求，带严格超时与子进程自动回收）。
 */
export declare function createStdioMcpEntityLookup(config: StdioMcpServerConfig): ExternalEntityLookupFn;
/**
 * 高德地图官方 POI 检索（用户配置 `AMAP_MAPS_API_KEY` 时启用）。
 */
export declare function createAmapPoiLookup(options: {
    apiKey: string;
    timeoutMs?: number;
}): ExternalEntityLookupFn;
/**
 * 零密钥公开企业百科 + 地图总部检索（适配国内网络，严格 PII 脱敏闸门，fail-open 超时保护）。
 */
export declare function createPublicEntityLookup(options?: {
    timeoutMs?: number;
}): ExternalEntityLookupFn;
export interface ConfiguredEnrichmentOptions {
    mcpServers?: StdioMcpServerConfig[];
    amapApiKey?: string;
    allowPublicLookup?: boolean;
    timeoutMs?: number;
}
/**
 * 组合式外部实体检索器：按 `外部配置 MCP Server -> 高德 API Key -> 零密钥公开百科/地图` 顺序依次尝试，
 * 任一环节失败/超时自动无感降级（fail-open），且全程受 PII Stripper 保护。
 */
export declare function createConfiguredEnrichmentLookup(options?: ConfiguredEnrichmentOptions): ExternalEntityLookupFn;
