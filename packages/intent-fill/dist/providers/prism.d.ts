/**
 * Prism Inference 私有推理网关标准 SPI 适配器（零第三方依赖 · 兼容浏览器 / Node / 微信小程序）：
 * - `createPrismSpeechProvider`：实现 `SpeechProvider`，自动从 FormSchema 提炼动态热词并透传至 `POST /v1/asr/transcribe`；
 * - `createPrismOcrProvider`：实现 `DocumentOcrProvider`，对接 `POST /v1/ocr/recognize`。
 */
import type { DocumentOcrProvider, SpeechProvider } from './types';
export interface PrismFetchResponseLike {
    ok: boolean;
    status: number;
    json(): Promise<any>;
}
export type PrismFetchImpl = (url: string, init?: Record<string, any>) => Promise<PrismFetchResponseLike>;
export interface PrismSpeechProviderOptions {
    /** Prism Inference 网关基地址（如 https://inference.example.com 或 http://127.0.0.1:8080） */
    baseUrl: string;
    /** Bearer 鉴权密钥（生产建议由 BFF 代理转发，避免把长效静态密钥直接暴露到前端） */
    apiKey?: string;
    /** 当前表单 FormSchema，用于自动提炼枚举项与字段专词作为 SeACo 动态热词 */
    schema?: Record<string, any> | null;
    /** 额外追加的业务专词（如地名、楼盘名、产品名） */
    hotwords?: string[];
    /** 可选自定义 fetch（缺省自动兼容 globalThis.fetch 与微信小程序 wx.request） */
    fetchImpl?: PrismFetchImpl;
}
export interface PrismSpeechProvider extends SpeechProvider {
    /** 切换表单时同步刷新动态声学热词表 */
    setFormSchema(nextSchema: Record<string, any> | null, extraHotwords?: string[]): string[];
    /** 读取当前激活的热词表快照 */
    getHotwords(): string[];
}
export interface PrismOcrProviderOptions {
    baseUrl: string;
    apiKey?: string;
    fetchImpl?: PrismFetchImpl;
}
/** 零依赖从任意 FormSchema 自动提炼高信噪比动态热词（上限 64 条） */
export declare function extractPrismHotwordsFromSchema(schema: Record<string, any> | null | undefined, extraHotwords?: string[], maxWords?: number): string[];
export declare function createPrismSpeechProvider(options: PrismSpeechProviderOptions): PrismSpeechProvider;
export declare function createPrismOcrProvider(options: PrismOcrProviderOptions): DocumentOcrProvider;
