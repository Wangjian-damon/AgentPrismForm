"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BROWSER_VAULT_STORAGE_KEY = void 0;
exports.createBrowserLocalVaultProvider = createBrowserLocalVaultProvider;
exports.createHostProfileVaultProvider = createHostProfileVaultProvider;
exports.createEnrichmentProviderFromSpis = createEnrichmentProviderFromSpis;
const enrichment_1 = require("../cognitive/enrichment");
exports.BROWSER_VAULT_STORAGE_KEY = 'apf_cip_local_vault_v1';
function getSafeStorage() {
    try {
        const g = typeof globalThis !== 'undefined' ? globalThis : null;
        if (g && g.localStorage && typeof g.localStorage.getItem === 'function')
            return g.localStorage;
    }
    catch {
        // SSR or private browsing
    }
    return null;
}
/**
 * 生产安全浏览器本机资料袋提供者（零预设假人数据）：
 * 仅在用户主动提交并选择回存后才返回真实资料，绝不伪造默认身份。
 */
function createBrowserLocalVaultProvider(storageKey = exports.BROWSER_VAULT_STORAGE_KEY) {
    return {
        id: 'vault:browser-local',
        getSnapshot() {
            const ls = getSafeStorage();
            if (!ls)
                return null;
            try {
                const raw = ls.getItem(storageKey);
                if (!raw)
                    return null;
                const parsed = JSON.parse(raw);
                if (!parsed || !parsed.entries || Object.keys(parsed.entries).length === 0)
                    return null;
                if (parsed.isDemoSeed === true || parsed.sourceKind === 'demo_seed')
                    return null;
                return {
                    ownerLabel: String(parsed.ownerLabel || '我的本机资料袋'),
                    sourceKind: 'local_storage',
                    entries: parsed.entries,
                    updatedAt: String(parsed.updatedAt || new Date().toISOString()),
                };
            }
            catch {
                return null;
            }
        },
        saveRecords(entries, ownerLabel) {
            const ls = getSafeStorage();
            if (!ls)
                return 0;
            const existing = this.getSnapshot();
            const merged = { ...(existing?.entries || {}), ...entries };
            const keys = Object.keys(entries);
            if (keys.length === 0)
                return 0;
            const resolvedOwner = ownerLabel || merged.full_name?.displayValue
                ? `${ownerLabel || merged.full_name?.displayValue}的资料袋`
                : existing?.ownerLabel || '我的本机资料袋';
            const payload = {
                version: 1,
                ownerLabel: resolvedOwner,
                sourceKind: 'local_storage',
                isDemoSeed: false,
                entries: merged,
                updatedAt: new Date().toISOString(),
            };
            try {
                ls.setItem(storageKey, JSON.stringify(payload));
                return keys.length;
            }
            catch {
                return 0;
            }
        },
        clear() {
            const ls = getSafeStorage();
            if (!ls)
                return;
            try {
                ls.removeItem(storageKey);
            }
            catch { }
        },
    };
}
/**
 * 宿主实名资料源提供者（供 chrome: 'embedded' 场景下，银行 App / 微信小程序 / 企微注入登录用户资料）。
 */
function createHostProfileVaultProvider(hostProfile) {
    const now = new Date().toISOString();
    const entries = {};
    for (const [k, v] of Object.entries(hostProfile.entries || {})) {
        if (!v || !String(v.value ?? '').trim())
            continue;
        const val = String(v.value).trim();
        entries[k] = {
            canonicalKey: k,
            label: v.label || k,
            value: val,
            displayValue: v.displayValue || val,
            isPii: v.isPii,
            updatedAt: now,
        };
    }
    return {
        id: 'vault:host-account',
        getSnapshot() {
            if (Object.keys(entries).length === 0)
                return null;
            return {
                ownerLabel: hostProfile.ownerLabel || '当前登录账号资料',
                sourceKind: 'host_account',
                entries,
                updatedAt: now,
            };
        },
    };
}
/**
 * 桥接器：将标准外部 AddressResolver + CompanyLookupProvider 适配为 CognitiveIntakeSession 所需的 DerivationProvider。
 * 保持 100% 向下兼容，并继续享受 PII Stripper 脱敏闸门、TTL 缓存与 2800ms fail-open 超时护栏。
 */
function createEnrichmentProviderFromSpis(options) {
    return (0, enrichment_1.createExternalEnrichmentProvider)({
        id: 'external:spi-enrichment',
        timeoutMs: options.timeoutMs,
        cacheTtlMs: options.cacheTtlMs,
        async lookup(query, signal) {
            const looksLikeAddress = /(市|区|县|省|路|街|道|号|新城|小区|大厦|园区|广场)/.test(query);
            if (looksLikeAddress && options.address) {
                const addr = await options.address.resolve(query, { signal });
                if (addr && addr.fullAddress) {
                    return {
                        canonicalName: addr.fullAddress,
                        address: addr.fullAddress,
                        sourceLabel: addr.providerName || options.address.displayName,
                    };
                }
            }
            if (options.company) {
                const comp = await options.company.lookup(query, signal);
                if (comp) {
                    return {
                        canonicalName: comp.officialName,
                        address: comp.registeredAddress,
                        orgTypeKeywords: comp.companyTypeKeywords,
                        rawTypeText: comp.rawTypeText,
                        sourceLabel: comp.providerName || options.company.displayName,
                    };
                }
            }
            if (!looksLikeAddress && options.address) {
                const addr = await options.address.resolve(query, { signal });
                if (addr && addr.fullAddress) {
                    return {
                        canonicalName: addr.fullAddress,
                        address: addr.fullAddress,
                        sourceLabel: addr.providerName || options.address.displayName,
                    };
                }
            }
            return null;
        },
    });
}
