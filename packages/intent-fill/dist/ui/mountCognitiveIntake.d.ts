import type { FormSchema } from '@agentprismform/core';
import { type StandardJsonSchema } from '../jsonSchemaAdapter';
import { type HostProfileInput, type IntakeProviderRegistry, type ProfileVaultProvider } from '../providers';
import type { IntentModelAdapter } from '../types';
import { type IntakeInteractionConfig, type IntakeSlotRenderers } from './interaction';
import type { SceneProjectionMeta } from './stateProjection';
import { type IntakeSurfaceId, type IntakeViewId } from './surfaceCatalog';
import { type IntakeThemeConfig, type ThemeConfigJsonLike } from './theme';
import type { CognitiveIntakeTransport, CognitiveWorkbenchState, IngestStreamFrame } from './transport';
export interface CognitiveDemoExtras {
    /** 允许在无真实资料时提供清晰标注的演示资料袋 */
    enableDemoVault?: boolean;
    /** 允许在拍图扫描抽屉里显示“体验示例名片” */
    enableDemoSnapCard?: boolean;
    /** 允许显示快捷口述示例胶囊 */
    enableSampleUtterances?: boolean;
    /** 允许同屏模拟对方视角填写接力微卡 */
    enableInFrameRelaySim?: boolean;
}
export interface MountCognitiveIntakeOptions {
    /** 标准传输层（HTTP 或 Local）；若未传且提供了 schema，则自动创建零后端本地传输层 */
    transport?: CognitiveIntakeTransport;
    /** 快捷直挂任意动态 FormSchema 或标准 JSON Schema（无需后端也可直接运行完整认知引擎） */
    schema?: FormSchema | StandardJsonSchema;
    /** 搭配 schema 使用的场景元信息（可选） */
    sceneMeta?: Partial<SceneProjectionMeta>;
    /** 可选：将提交结果自动汇流至指定 DataHub formKey */
    dataHubFormKey?: string;
    /** 搭配 schema 使用的外部能力 SPI 注册表（可选） */
    providers?: IntakeProviderRegistry;
    /** 搭配 schema 使用的提取模型适配器（可选） */
    extractionAdapter?: IntentModelAdapter;
    initialSceneId?: string;
    /** 外壳形态：'standalone'（独立轻应用，默认）| 'embedded'（无壳嵌入宿主 App / 对话流） */
    chrome?: 'standalone' | 'embedded';
    /** 作用域化皮肤与品牌令牌配置（同时兼容 form-agent 的 ThemeConfigJson） */
    theme?: IntakeThemeConfig | ThemeConfigJsonLike;
    /** 声明式交互策略（默认视图、允许视图、自动切言笺、连填与多模态能力开关、文案覆写、自定义言笺模板） */
    interaction?: IntakeInteractionConfig;
    /** 可选局部插槽覆写钩子（自定义字段控件、自定义资料授权卡、自定义提交回执） */
    renderers?: IntakeSlotRenderers;
    /** 强制初始视图（仅 standalone 生效）：'auto' | 'desktop' | 'mobile' */
    viewport?: 'auto' | 'desktop' | 'mobile';
    /** 视图：'flow'（默认零断点聚焦填表）| 'prose'（言笺人话核对与连跳）| 'classic'（极简清单） */
    uiMode?: IntakeSurfaceId;
    /** 宿主实名资料注入（embedded 模式直连宿主账号态，零本机假人） */
    hostProfile?: HostProfileInput;
    /** 标准资料袋 SPI 注入 */
    vaultProvider?: ProfileVaultProvider;
    /** 演示辅助开关（生产核心默认全关，零 Demo 杂质） */
    demoExtras?: CognitiveDemoExtras;
    /** 最终提交成功回调（供宿主页面/对话流/DataHub 承接结果） */
    onComplete?: (result: NonNullable<CognitiveWorkbenchState['finalized']>) => void | Promise<void>;
    /** 视图切换回调（供宿主导航栏同步当前体验模式：flow | prose | classic） */
    onViewChange?: (view: IntakeViewId) => void;
    /** 流式渐进帧回调（Wave 0 规则首帧 -> LLM 逐字段 -> Wave 1 推演 -> Wave 2 外部补全） */
    onProgressFrame?: (frame: IngestStreamFrame) => void;
    /** 若传入 handoffId（或 URL 含 ?handoff=xxx），自动进入受限协作人补填视图 */
    handoffId?: string;
    /** 可选：协作链接基址（默认取当前 location.origin + location.pathname） */
    handoffBaseUrl?: string;
}
export interface MountedCognitiveIntake {
    switchScene(sceneId: string): Promise<void>;
    loadSchema(schema: FormSchema | StandardJsonSchema, meta?: Partial<SceneProjectionMeta>, dataHubFormKey?: string): Promise<void>;
    ingestText(text: string, summary?: string): Promise<void>;
    editField(key: string, value: unknown): Promise<void>;
    setView(view: IntakeViewId): void;
    getView(): IntakeViewId;
    refresh(): Promise<void>;
    setTheme(theme: IntakeThemeConfig | ThemeConfigJsonLike): void;
    setInteraction(interaction: IntakeInteractionConfig): void;
    getState(): CognitiveWorkbenchState | null;
    destroy(): void;
}
/**
 * 零框架依赖可嵌入 CIP 2.0 认知信息搜集工作台（桌面 + 移动 H5 双态 + 受限协作接棒视图）。
 * 可直接挂载至任意 React / Vue / 原生 HTML / 手机 WebView DOM 容器。
 */
export declare function mountCognitiveIntake(container: HTMLElement, options: MountCognitiveIntakeOptions): MountedCognitiveIntake;
