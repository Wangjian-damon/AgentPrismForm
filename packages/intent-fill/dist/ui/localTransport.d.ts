import type { FormSchema } from '@agentprismform/core';
import { type StandardJsonSchema } from '../jsonSchemaAdapter';
import { type DerivationProvider } from '../cognitive';
import type { ProvenanceLedgerEntry } from '../cognitive/types';
import { type IntakeProviderRegistry } from '../providers';
import type { FormCoreLike, IntentModelAdapter } from '../types';
import { type SceneProjectionMeta } from './stateProjection';
import type { CognitiveIntakeTransport } from './transport';
export type FormCoreFactory = (schema: FormSchema) => FormCoreLike;
/** 允许浏览器打包入口、小程序或自定义宿主注册默认 FormCore 构造器，彻底避免硬编码模块路径 */
export declare function registerDefaultFormCoreFactory(factory: FormCoreFactory): void;
/**
 * 零后端通用端侧传输适配器（createLocalCognitiveTransport）：
 * 传入任意动态 FormSchema 即可直接在浏览器、WebView、小程序或单测中驱动完整的认知填表引擎，
 * 可选注入外部 SPI（OCR / 地址 / 企业反查 / 语音）与自定义提取器，并在提交时触发回调写入任意业务系统或 DataHub。
 */
export interface LocalCognitiveSceneSpec {
    schema: FormSchema | StandardJsonSchema;
    meta?: Partial<SceneProjectionMeta>;
}
export interface LocalCognitiveTransportOptions {
    /** 单表快捷传入：传入任意 FormSchema 或标准 JSON Schema 即可零后端运行 */
    schema?: FormSchema | StandardJsonSchema;
    meta?: Partial<SceneProjectionMeta>;
    /** 多场景注册表（可选，支持切换场景） */
    scenes?: Record<string, LocalCognitiveSceneSpec>;
    /** 可选自定义 FormCore 构造器（默认自动解析内置 FormCore） */
    createCore?: FormCoreFactory;
    /** 可选外部能力 SPI 注册表（OCR / 地址 / 企业 / 语音） */
    providers?: IntakeProviderRegistry;
    /** 可选外部提取模型适配器（缺省时自动运行零延迟规则快通道与语义推演） */
    extractionAdapter?: IntentModelAdapter;
    /** 附加推演提供方 */
    derivationProviders?: DerivationProvider[];
    /** 表单最终核验提交后的业务回调（如推送到 DataHub / Webhook / 宿主原生桥） */
    onFinalize?: (payload: {
        sessionId: string;
        sceneId: string;
        submittedAt: string;
        data: Record<string, unknown>;
        provenanceLedger: ProvenanceLedgerEntry[];
    }) => void | Promise<void>;
}
export declare function createLocalCognitiveTransport(options: LocalCognitiveTransportOptions): CognitiveIntakeTransport;
