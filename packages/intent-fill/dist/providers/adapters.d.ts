import type { DerivationProvider } from '../cognitive/types';
import type { AddressResolver, CompanyLookupProvider, ProfileVaultProvider } from './types';
export declare const BROWSER_VAULT_STORAGE_KEY = "apf_cip_local_vault_v1";
/**
 * 生产安全浏览器本机资料袋提供者（零预设假人数据）：
 * 仅在用户主动提交并选择回存后才返回真实资料，绝不伪造默认身份。
 */
export declare function createBrowserLocalVaultProvider(storageKey?: string): ProfileVaultProvider;
export interface HostProfileInput {
    ownerLabel: string;
    entries: Record<string, {
        label?: string;
        value: string;
        displayValue?: string;
        isPii?: boolean;
    }>;
}
/**
 * 宿主实名资料源提供者（供 chrome: 'embedded' 场景下，银行 App / 微信小程序 / 企微注入登录用户资料）。
 */
export declare function createHostProfileVaultProvider(hostProfile: HostProfileInput): ProfileVaultProvider;
/**
 * 桥接器：将标准外部 AddressResolver + CompanyLookupProvider 适配为 CognitiveIntakeSession 所需的 DerivationProvider。
 * 保持 100% 向下兼容，并继续享受 PII Stripper 脱敏闸门、TTL 缓存与 2800ms fail-open 超时护栏。
 */
export declare function createEnrichmentProviderFromSpis(options: {
    address?: AddressResolver;
    company?: CompanyLookupProvider;
    timeoutMs?: number;
    cacheTtlMs?: number;
}): DerivationProvider;
