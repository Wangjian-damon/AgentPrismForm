import type { DerivationContext, DerivationProposal, DerivationProvider, EnrichmentRequest } from './types';
export interface NormalizedChinaAddress {
    raw: string;
    normalized: string;
    province: string | null;
    city: string | null;
    district: string | null;
    detail: string;
    granularity: 'city_only' | 'district_only' | 'landmark' | 'street_detail' | 'unknown';
    needsStreetDetail: boolean;
    changed: boolean;
}
/**
 * 0ms 离线中国地址省市区标准反解析与粒度判定：
 * - "珠海" -> { normalized: "广东省珠海市", granularity: "city_only", needsStreetDetail: true }
 * - "珠海香洲区" -> { normalized: "广东省珠海市香洲区", granularity: "district_only", needsStreetDetail: true }
 * - "珠海华发新城" -> { normalized: "广东省珠海市华发新城", granularity: "landmark", needsStreetDetail: false }
 * - "南山区高新南一道88号" -> { normalized: "广东省深圳市南山区高新南一道88号", granularity: "street_detail", needsStreetDetail: false }
 */
export declare function normalizeChinaAddress(rawInput: string): NormalizedChinaAddress;
export declare function isDormitoryOrTenureOnlyAddress(raw: string): boolean;
export declare function isGenericOrDescriptiveOrgName(raw: string): boolean;
/**
 * 从自然口语中提取明确陈述的居住位置（例如“我住在珠海”“住在珠海华发新城”“目前在深圳市南山区高新南一道租房住”）。
 */
export declare function extractSpokenAddressMention(rawText: string): string | null;
/**
 * 按 GB/T 2260 标准解析 6 位行政区划码为省/直辖市或省市名称（0ms 离线）。
 */
export declare function lookupChinaAdminDivision(code6: string): string | null;
/**
 * 按公开银联 6 位 BIN 前缀离线识别银行卡发卡行（不向外部发送卡号，零隐私外泄）。
 */
export declare function lookupChinaBankByBin(cardNumber: string): string | null;
export interface ParsedUnifiedSocialCreditCode {
    code: string;
    regionCode: string;
    region: string | null;
    entityCategory: string;
    deterministicOrgType: boolean;
    orgTypeKeywords: string[];
}
/**
 * 按 GB 32100-2015 标准解析 18 位统一社会信用代码：
 * - 第 1-2 位：登记管理部门与机构类别（11 机关 / 12 事业单位 / 91 企业 / 92 个体工商户 / 51-53 社会组织）
 * - 第 3-8 位：登记管理机关行政区划码（GB/T 2260）
 */
export declare function parseUnifiedSocialCreditCode(raw: string): ParsedUnifiedSocialCreditCode | null;
/**
 * PII Stripper（个人敏感信息脱敏闸门）：
 * 物理阻止手机号、身份证号、银行卡号或邮箱混入对外实体查询请求。
 */
export declare function sanitizeEntityForEnrichment(raw: string): string | null;
/**
 * Layer 1 · 确定性规则与“材料即数据”提供者（0ms、0 密钥、纯离线）：
 * 1) 上传图片/文件证据 -> 自动绑定至匹配的 imageUpload / fileUpload 槽位（零重复上传）；
 * 2) 合法 18 位中国身份证号 -> 确定性推导出生日期（YYYY-MM-DD / YYYY-MM）、性别与 GB/T 2260 籍贯/户籍地；
 * 3) 合法银联银行卡号 -> 离线 BIN 前缀确定性推导发卡银行（不外传卡号）；
 * 4) 合法 18 位统一社会信用代码（GB 32100）-> 离线推导登记行政区划与机构性质；
 * 5) 原文逐字明确的婚姻状态兜底。
 */
export declare function createDeterministicDerivationProvider(): DerivationProvider;
/**
 * Layer 2 · 跨行业通用常识与语义强关联推演（产出 DERIVED_HYPOTHESIS）：
 * 全部按语义槽与动态枚举选项对齐，严禁写死任何垂类字段名。
 */
export declare function createSemanticCorrelationProvider(): DerivationProvider;
export interface LocalEntityKnowledgeEntry {
    aliases: string[];
    canonicalName: string;
    address: string;
    orgTypeKeywords: string[];
    sourceTag: string;
}
/**
 * Layer 3 · 可插拔离线实体知识发散提供者（示例内置 + 可注入企业私域或高德/百度/企查查 MCP 适配器）：
 * 严格经过 PII Stripper 脱敏闸门，仅用非敏感企业名发散推导单位地址与单位性质。
 */
export declare function createLocalEntityEnrichmentProvider(entries?: LocalEntityKnowledgeEntry[]): DerivationProvider;
/**
 * Wave 0 极速原话提取器（0–5ms，纯确定性、零模型等待）：
 * 专用于流式交互首帧瞬时渲染——仅抽取原文中高度明确、逐字存在的显式字段
 * （姓名、本人/紧急联系人手机、紧急联系人姓名、邮箱、身份证、银行卡、明确居住选项、明确票种/人数/评分），
 * 剩余复杂自然语言交由 Wave 1 窄切片本地小模型继续流式补全。
 */
export declare function extractVerbatimWave0Facts(ctx: DerivationContext): DerivationProposal[];
/**
 * 为宿主 AI Agent 生成经 PII 脱敏闸门审查的外部 MCP 发散查询建议（EnrichmentRequest），
 * 宿主可直接调已装的高德地图 / 百度地图 / 企查查 / 天眼查 / Tavily+Fetch MCP，再将结果回传。
 */
export declare function buildEnrichmentRequests(ctx: DerivationContext): EnrichmentRequest[];
/**
 * 检测个人居住地标（如“珠海华发新城”）是否需要 Wave 2 POI 反解析补齐所属区县与标准省市区地址。
 */
export declare function buildLandmarkAddressEnrichmentRequests(ctx: DerivationContext): EnrichmentRequest[];
