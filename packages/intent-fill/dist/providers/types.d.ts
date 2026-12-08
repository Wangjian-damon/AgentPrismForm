/**
 * 外部能力标准插件契约（External Provider SPI，服务提供者接口）：
 * 核心引擎严禁与某一个本地 4B 模型、固定地图服务或私有账号体系硬耦合。
 * 所有高精 OCR、通用语义抽取、地图地址反查、工商检索、流式语音与用户资料源
 * 均通过本契约标准接入，输出统一进入 CognitiveIntakeSession 的三层置信与防臆测护栏。
 */
/** 归一化图片坐标 [x, y, width, height]，取值区间 [0, 1]，用于原图对照时高亮精准裁片 */
export type NormalizedBBox = [number, number, number, number];
export type OcrDocumentType = 'auto' | 'id_card' | 'business_license' | 'invoice' | 'business_card' | 'bank_card' | 'general_screenshot';
export interface OcrExtractedField {
    /** 可选的目标字段键提示（未命中时交由认知引擎按 label/语义对齐） */
    keyHint?: string;
    label: string;
    value: string;
    /** 0~1 置信度；低于阈值时 UI 可提示用户对照原图微调 */
    confidence: number;
    /** 证件/名片原图上的归一化区域框，供单空托盘直接高亮对应行 */
    bbox?: NormalizedBBox;
}
export interface DocumentOcrInput {
    imageBase64: string;
    mimeType?: string;
    fileName?: string;
    docTypeHint?: OcrDocumentType;
}
export interface DocumentOcrResult {
    docType: OcrDocumentType;
    providerName: string;
    fields: OcrExtractedField[];
    rawText?: string;
    elapsedMs?: number;
}
/** SPI 1：专业证件/票据 OCR 提供者（推荐接入腾讯/阿里/百度专精 OCR API，通用 VLM 仅兜底） */
export interface DocumentOcrProvider {
    readonly id: string;
    readonly displayName: string;
    recognize(input: DocumentOcrInput, signal?: AbortSignal): Promise<DocumentOcrResult>;
}
export type AddressResolutionLevel = 'province' | 'city' | 'district' | 'poi' | 'street';
export interface AddressResolveResult {
    fullAddress: string;
    province?: string;
    city?: string;
    district?: string;
    detail?: string;
    /** 精度层级：city/district 时防臆测护栏将明确要求用户补门牌，绝不编造 */
    level: AddressResolutionLevel;
    confidence: number;
    providerName: string;
}
/** SPI 2：地址标准化与 POI 反查提供者（推荐接入高德/腾讯/百度地图 API 或微信选点） */
export interface AddressResolver {
    readonly id: string;
    readonly displayName: string;
    resolve(rawAddress: string, opts?: {
        cityHint?: string;
        signal?: AbortSignal;
    }): Promise<AddressResolveResult | null>;
}
export interface CompanyLookupResult {
    officialName: string;
    creditCode?: string;
    registeredAddress?: string;
    companyTypeKeywords?: string[];
    rawTypeText?: string;
    industry?: string;
    providerName: string;
}
/** SPI 3：企业工商信息反查提供者（推荐接入企查查/天眼查/企业主数据 API） */
export interface CompanyLookupProvider {
    readonly id: string;
    readonly displayName: string;
    lookup(companyQuery: string, signal?: AbortSignal): Promise<CompanyLookupResult | null>;
}
export interface SpeechTranscribeInput {
    audioBase64: string;
    mimeType?: string;
    partial?: boolean;
    language?: string;
    hotwords?: string[];
    schema?: Record<string, any> | null;
}
export interface SpeechCorrectionItem {
    from: string;
    to: string;
    reason?: string;
}
export interface SpeechTranscribeResult {
    text: string;
    isFinal?: boolean;
    elapsedMs?: number;
    busy?: boolean;
    durationSec?: number;
    reqId?: string;
    rawText?: string;
    corrections?: SpeechCorrectionItem[];
    backend?: string;
    hotwordsApplied?: number;
}
/** SPI 4：语音识别提供者（推荐接入云端流式 ASR 或微信原生语音，不自研前端 VAD 通话栈） */
export interface SpeechProvider {
    readonly id: string;
    readonly displayName: string;
    transcribe(input: SpeechTranscribeInput, signal?: AbortSignal): Promise<SpeechTranscribeResult>;
}
export interface ProfileVaultRecord {
    canonicalKey: string;
    label: string;
    value: string;
    displayValue: string;
    isPii?: boolean;
    updatedAt: string;
}
export interface ProfileVaultSnapshot {
    ownerLabel: string;
    /** 明确区分「宿主/真实已存资料」与「演示种子」，生产态严禁伪造预填人 */
    sourceKind: 'host_account' | 'local_storage' | 'demo_seed';
    entries: Record<string, ProfileVaultRecord>;
    updatedAt: string;
}
/** SPI 5：用户资料源提供者（宿主 App/小程序/企微实名中心优先，浏览器端侧存储仅作独立链接降级） */
export interface ProfileVaultProvider {
    readonly id: string;
    getSnapshot(): ProfileVaultSnapshot | null;
    saveRecords?(entries: Record<string, ProfileVaultRecord>, ownerLabel?: string): number;
    clear?(): void;
}
/** 外部能力注册表（全量可选，缺省时引擎优雅 fail-open） */
export interface IntakeProviderRegistry {
    ocr?: DocumentOcrProvider;
    address?: AddressResolver;
    company?: CompanyLookupProvider;
    speech?: SpeechProvider;
    vault?: ProfileVaultProvider;
}
