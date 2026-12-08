/**
 * 零第三方依赖、零 `node:*` 硬导入的 Prism Inference BFF 代理 Helper：
 * - 在服务端集中注入 `Authorization: Bearer <PRISM_API_KEY>`，避免长效密钥泄露至前端/小程序；
 * - 路由白名单限制（默认仅允许 `/v1/asr/transcribe`、`/v1/asr/hotwords/from-schema`、`/v1/ocr/recognize`、`/v1/ready`）；
 * - 默认 `16MB` 请求体上限、`50s` 超时、`Retry-After` 响应头透传，兼容 Node `http` / Express / Koa / Connect。
 */
import type { PrismFetchImpl } from '../providers/prism';
export declare const DEFAULT_PRISM_BFF_ALLOWED_PATHS: readonly ["/v1/asr/transcribe", "/v1/asr/hotwords/from-schema", "/v1/ocr/recognize", "/v1/ready"];
export declare const DEFAULT_PRISM_BFF_MAX_BODY_BYTES: number;
export declare const DEFAULT_PRISM_BFF_TIMEOUT_MS = 50000;
export interface PrismBffProxyOptions {
    /** Prism Inference 网关基地址（如 https://prism-inference.internal） */
    baseUrl: string;
    /** 服务端持有的 Prism API Key（绝不透传或回显给前端） */
    apiKey?: string;
    /** 单次请求体大小上限（默认 16MB，与 Prism 网关一致） */
    maxBodyBytes?: number;
    /** 允许转发的网关路由白名单 */
    allowedPaths?: string[];
    /** 可选自定义 fetch（缺省自动使用 globalThis.fetch） */
    fetchImpl?: PrismFetchImpl;
    /** 上游请求超时毫秒数（默认 50000ms，略高于网关 45s 推理超时） */
    timeoutMs?: number;
}
export interface PrismBffForwardInput {
    method: string;
    path: string;
    body?: unknown;
    signal?: AbortSignal;
}
export interface PrismBffForwardOutput {
    status: number;
    headers: Record<string, string>;
    body: Record<string, any>;
}
export interface PrismBffNodeHandleOptions {
    /** 挂载前缀（例如 `/api/prism-proxy`），会自动剥离后再匹配上游白名单路由 */
    stripPrefix?: string;
}
export interface PrismBffProxy {
    forward(input: PrismBffForwardInput): Promise<PrismBffForwardOutput>;
    handleNodeRequest(req: any, res: any, opts?: PrismBffNodeHandleOptions): Promise<void>;
}
export declare function createPrismBffProxy(options: PrismBffProxyOptions): PrismBffProxy;
