import { type SliceJsonSchema } from './slicer';
import type { ActiveContextSlice, IntentModelAdapter } from './types';
export declare function normalizeBase64Image(input: string, fallbackMime?: string): {
    base64: string;
    mimeType: string;
};
type FetchLike = (url: string, init?: Record<string, any>) => Promise<{
    ok: boolean;
    status: number;
    json: () => Promise<any>;
    text?: () => Promise<string>;
}>;
export declare function parseJsonFromModelText(raw: string): Record<string, unknown>;
/**
 * 将模型返回的原始 JSON 对象拆分为稀疏字段 patch 与 <key>_raw 字典原话 mentions，
 * 并沿用 SLM 验证过的 emptyModelValues="omit" 策略剔除偶发空值。
 */
export declare function sanitizeRawExtraction(rawObj: Record<string, unknown>, slice: ActiveContextSlice): {
    patch: Record<string, unknown>;
    mentions: Record<string, string>;
    inferred?: Record<string, {
        value: unknown;
        reason?: string;
        confidence?: 'high' | 'medium' | 'low';
    }>;
    quotes?: Record<string, string>;
    omittedEmptyFields: string[];
};
export interface OllamaAdapterOptions {
    baseUrl?: string;
    model?: string;
    /** 可选：用于图片/名片/截图直出的本地视觉模型名（默认与 model 相同，如 qwen3.5:4b-q4_K_M） */
    visionModel?: string;
    think?: boolean;
    /** 开启后使用紧凑单行提示词（~55% 更少 prompt tokens，显著提升本地 2B–4B 小模型吞吐） */
    compactPrompt?: boolean;
    /** 开启后将 buildSliceJsonSchema(slice) 作为 Ollama format 传入，启用端侧受约束解码（强烈推荐用于 0.6B–2B 小模型） */
    structuredOutput?: boolean;
    temperature?: number;
    numCtx?: number;
    numPredict?: number;
    keepAlive?: string;
    timeoutMs?: number;
    fetchImpl?: FetchLike;
}
/**
 * 本地 Ollama 适配器（支持标准与紧凑单行提示词、受约束 JSON Schema、文本流式逐字段解析与多模态视觉抽槽）。
 */
export declare function createOllamaIntentAdapter(options?: OllamaAdapterOptions): IntentModelAdapter;
export interface OpenAICompatibleAdapterOptions {
    baseUrl: string;
    model: string;
    visionModel?: string;
    apiKey?: string;
    temperature?: number;
    maxTokens?: number;
    reasoningEffort?: 'low' | 'medium' | 'high';
    /** 开启后引导模型按置信度分级输出 { patch, inferred: { key: { value, reason, confidence } } } */
    confidenceTiering?: boolean;
    fetchImpl?: FetchLike;
}
/**
 * 标准 OpenAI-compatible 推理接口适配器（适配 OpenAI / DeepSeek / Qwen / Gemini OpenAI-compat / vLLM / llama.cpp / prism-inference；
 * 支持文本 SSE 逐字段流式抽槽、置信度分级 inferred 输出与图片多模态抽槽）。
 */
export declare function createOpenAICompatibleIntentAdapter(options: OpenAICompatibleAdapterOptions): IntentModelAdapter;
/**
 * 浏览器端同源 HTTP 代理适配器：将文本或图片与切片交给本地服务执行 SLM 推理，零 CORS 与零密钥暴露。
 */
export declare function createHttpIntentAdapter(options: {
    endpoint: string;
    imageEndpoint?: string;
    fetchImpl?: FetchLike;
}): IntentModelAdapter;
export interface OnDeviceSlmRequest {
    systemPrompt: string;
    userText: string;
    jsonSchema: SliceJsonSchema;
    maxTokens: number;
    temperature: number;
    signal?: {
        aborted: boolean;
        addEventListener?: (...args: any[]) => void;
    };
}
export interface OnDeviceVisionRequest extends OnDeviceSlmRequest {
    imageBase64: string;
    mimeType: string;
}
export interface OnDeviceBridgeOptions {
    /** 端侧引擎名称，如 "ios-mlx-swift"、"android-mnn"、"webllm-webgpu" */
    engineName?: string;
    /** 端侧模型标识，如 "qwen3-1.7b-q4" */
    modelName?: string;
    maxTokens?: number;
    temperature?: number;
    /**
     * 端侧原生推理桥接函数：
     * 手机原生（WKWebView / JSI / MNN / MLX Swift）或浏览器 WebGPU（WebLLM）只需实现这 1 个方法，
     * 返回符合 jsonSchema 的紧凑 JSON 字符串（或已解析对象）即可无缝驱动整套 IntentFillSession。
     */
    invoke: (req: OnDeviceSlmRequest) => Promise<string | Record<string, unknown>>;
    /** 可选：端侧多模态/OCR 推理桥接函数（拍照识名片/证件/聊天截图） */
    invokeVision?: (req: OnDeviceVisionRequest) => Promise<string | Record<string, unknown>>;
    isReady?: () => Promise<boolean> | boolean;
}
/**
 * 端侧原生推理桥接适配器（100% 零 Node 依赖）：
 * 直接将编译好的窄提示词与严格 jsonSchema 交给手机端/浏览器端侧小模型执行。
 */
export declare function createOnDeviceBridgeAdapter(options: OnDeviceBridgeOptions): IntentModelAdapter;
export {};
