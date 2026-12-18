"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stripHtmlFootnotes = stripHtmlFootnotes;
exports.classifyOrgTypeKeywords = classifyOrgTypeKeywords;
exports.createExternalEnrichmentProvider = createExternalEnrichmentProvider;
const profileVault_1 = require("../profileVault");
const slicer_1 = require("../slicer");
const derivations_1 = require("./derivations");
function normalizeMatch(s) {
    return String(s || '')
        .trim()
        .toLowerCase()
        .replace(/[\s（）()·/_\-—，,。]/g, '');
}
function matchOptionCode(item, keywords, ctx) {
    const opts = (0, slicer_1.resolveSliceFieldOptions)(item, ctx?.dictionaryBundle, ctx?.runtimeFields?.[item.key]);
    if (!opts || opts.length === 0)
        return null;
    for (const kw of keywords) {
        const nkw = normalizeMatch(kw);
        if (!nkw)
            continue;
        const exact = opts.find((o) => normalizeMatch(o.name) === nkw || o.code === kw);
        if (exact)
            return exact;
    }
    for (const kw of keywords) {
        const nkw = normalizeMatch(kw);
        if (nkw.length < 2)
            continue;
        const partial = opts.find((o) => {
            const no = normalizeMatch(o.name);
            return no.includes(nkw) || nkw.includes(no);
        });
        if (partial)
            return partial;
    }
    return null;
}
/**
 * 清理百科/网页文本中的角标（如 `<sup...>[12]</sup>`、`[12]` 及 HTML 标签）。
 */
function stripHtmlFootnotes(raw) {
    return String(raw || '')
        .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, '')
        .replace(/<a\b[^>]*class=["'][^"']*sup[^"']*["'][^>]*>[\s\S]*?<\/a>/gi, '')
        .replace(/<[^>]+>/g, '')
        .replace(/\[\d+(?:[-–]\d+)?\]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}
/**
 * 将企业性质/类型描述归一化为跨行业通用的选项关键词列表。
 */
function classifyOrgTypeKeywords(rawTypeText) {
    const txt = stripHtmlFootnotes(rawTypeText);
    if (!txt)
        return [];
    if (/(机关|政府|委员会|管理局|公安局|法院|检察院|事业单位|公立医院|大学|学院|研究院所|科研院所)/.test(txt)) {
        return ['机关/事业单位', '事业单位', '国家机关'];
    }
    if (/(中央企业|央企|国有独资|国有控股|国有企业|国企|全民所有制|中国银行|国家电网|中国石油|中国石化|中国移动)/.test(txt)) {
        return ['国有企业', '国企'];
    }
    if (/(外商独资|外资企业|外国法人独资|中外合资|外商投资|台港澳)/.test(txt)) {
        return ['外资企业', '外资'];
    }
    if (/(民营|私营|自然人投资|自然人控股|股份有限公司|有限责任公司|互联网|科技公司|电子商务|新能源|上市企业|个体工商户)/.test(txt)) {
        return ['民营/私营企业', '私营企业', '民营'];
    }
    return [];
}
function findItemsBySlot(ctx, slot) {
    return (0, slicer_1.collectSchemaItems)(ctx.schema).filter((item) => {
        const policy = (0, slicer_1.classifyFieldPolicy)(item, new Set(), ctx.dictionaryBundle, {
            runtimeField: ctx.runtimeFields?.[item.key],
            policyResolver: ctx.policyResolver,
            schema: ctx.schema,
        });
        if (policy === 'forbidden')
            return false;
        return (0, profileVault_1.inferSemanticSlot)(item, { policyResolver: ctx.policyResolver }) === slot;
    });
}
function hasFactOrHypothesis(ctx, key) {
    return ctx.facts.has(key) || ctx.activeHypotheses.has(key);
}
function getOrgEntityClaim(ctx) {
    for (const item of findItemsBySlot(ctx, 'org.name')) {
        const claim = ctx.facts.get(item.key) || ctx.activeHypotheses.get(item.key);
        if (claim && !(0, slicer_1.isEmptyFieldValue)(claim.value)) {
            return { key: item.key, display: claim.displayValue || String(claim.value) };
        }
    }
    return null;
}
/**
 * 可插拔外部实体知识发散提供者（100% 零 Node 依赖，适配浏览器 / 小程序 / Node MCP 桥接）：
 * - 强制经过 sanitizeEntityForEnrichment（PII Stripper 脱敏闸门），手机号/身份证/邮箱永不外发；
 * - 内置内存 TTL 缓存，避免重复外部检索；
 * - 严格超时 fail-open（默认 2800ms），绝不阻塞用户交互。
 */
function createExternalEnrichmentProvider(options) {
    const timeoutMs = options.timeoutMs ?? 2800;
    const cacheTtlMs = options.cacheTtlMs ?? 10 * 60 * 1000;
    const cache = new Map();
    return {
        id: options.id || 'external:enrichment',
        layer: 'entity_enrichment',
        timeoutMs,
        async derive(ctx) {
            const proposals = [];
            const lookupCached = async (safeEntity) => {
                const cacheKey = normalizeMatch(safeEntity);
                const now = Date.now();
                const cached = cache.get(cacheKey);
                if (cached && cached.expiresAt > now)
                    return cached.result;
                const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
                let timerId;
                let result = null;
                try {
                    const timeoutPromise = new Promise((resolve) => {
                        timerId = setTimeout(() => {
                            try {
                                ac?.abort();
                            }
                            catch { }
                            resolve(null);
                        }, timeoutMs);
                        if (timerId && typeof timerId.unref === 'function')
                            timerId.unref();
                    });
                    result = await Promise.race([
                        Promise.resolve(options.lookup(safeEntity, ac?.signal)).catch(() => null),
                        timeoutPromise,
                    ]);
                }
                finally {
                    if (timerId !== undefined)
                        clearTimeout(timerId);
                }
                if (result && (result.address || (result.orgTypeKeywords && result.orgTypeKeywords.length > 0) || result.rawTypeText)) {
                    cache.set(cacheKey, { expiresAt: now + cacheTtlMs, result });
                }
                return result;
            };
            // A) 企业/单位实体检索（单位所在地 + 单位性质）
            const org = getOrgEntityClaim(ctx);
            if (org) {
                const needAddr = findItemsBySlot(ctx, 'org.address').filter((i) => !hasFactOrHypothesis(ctx, i.key));
                const needType = findItemsBySlot(ctx, 'org.type').filter((i) => !hasFactOrHypothesis(ctx, i.key));
                const safeEntity = (0, derivations_1.sanitizeEntityForEnrichment)(org.display);
                if (safeEntity && (needAddr.length > 0 || needType.length > 0)) {
                    const result = await lookupCached(safeEntity);
                    if (result) {
                        const sourceLabel = result.sourceLabel || '企业信息检索';
                        const cleanAddress = result.address ? stripHtmlFootnotes(result.address) : '';
                        const typeKeywords = result.orgTypeKeywords && result.orgTypeKeywords.length > 0
                            ? result.orgTypeKeywords
                            : result.rawTypeText
                                ? classifyOrgTypeKeywords(result.rawTypeText)
                                : [];
                        if (cleanAddress) {
                            for (const addrItem of needAddr) {
                                proposals.push({
                                    key: addrItem.key,
                                    value: cleanAddress,
                                    tier: 'DERIVED_HYPOTHESIS',
                                    derivationKind: 'entity_enrichment',
                                    derivedFromKeys: [org.key],
                                    sourceSummary: sourceLabel,
                                    reason: `根据单位「${org.display}」联网检索到办公/总部所在地`,
                                    confidenceBand: 'medium',
                                });
                            }
                        }
                        if (typeKeywords.length > 0) {
                            for (const typeItem of needType) {
                                const opt = matchOptionCode(typeItem, typeKeywords, ctx);
                                if (opt) {
                                    proposals.push({
                                        key: typeItem.key,
                                        value: opt.code,
                                        tier: 'DERIVED_HYPOTHESIS',
                                        derivationKind: 'entity_enrichment',
                                        derivedFromKeys: [org.key],
                                        sourceSummary: sourceLabel,
                                        reason: `根据单位「${org.display}」公开主体信息推测单位性质`,
                                        confidenceBand: 'medium',
                                    });
                                }
                            }
                        }
                    }
                }
            }
            // B) 居住地标/小区 POI 反解析（如“珠海华发新城” -> “广东省珠海市香洲区华发新城”，自动补齐所属区县并保留原始小区/地标名！）
            const landmarkReqs = (0, derivations_1.buildLandmarkAddressEnrichmentRequests)(ctx);
            for (const req of landmarkReqs) {
                const res = await lookupCached(req.queryEntity);
                const rawResolved = res?.address ? stripHtmlFootnotes(res.address) : '';
                if (!rawResolved)
                    continue;
                const origNorm = (0, derivations_1.normalizeChinaAddress)(req.queryEntity);
                const normResolved = (0, derivations_1.normalizeChinaAddress)(rawResolved);
                if (origNorm.city && normResolved.city && origNorm.city !== normResolved.city)
                    continue;
                if (!normResolved.district && normResolved.normalized === req.queryEntity)
                    continue;
                const finalAddr = origNorm.detail && !normResolved.normalized.includes(origNorm.detail)
                    ? `${normResolved.normalized}${origNorm.detail}`
                    : normResolved.normalized;
                for (const targetKey of req.targetKeys) {
                    proposals.push({
                        key: targetKey,
                        value: finalAddr,
                        tier: 'DERIVED_HYPOTHESIS',
                        derivationKind: 'entity_enrichment',
                        sourceSummary: res?.sourceLabel || '地点反解析',
                        reason: `已按「${origNorm.detail || req.queryEntity}」反解析标准省市区，请确认或补充楼栋门牌`,
                        confidenceBand: 'high',
                    });
                }
            }
            return proposals;
        },
    };
}
