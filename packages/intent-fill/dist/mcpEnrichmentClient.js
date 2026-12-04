"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createStdioMcpEntityLookup = createStdioMcpEntityLookup;
exports.createAmapPoiLookup = createAmapPoiLookup;
exports.createPublicEntityLookup = createPublicEntityLookup;
exports.createConfiguredEnrichmentLookup = createConfiguredEnrichmentLookup;
/**
 * Node 侧外部实体检索与标准 JSON-RPC 2.0 MCP 桥接客户端（仅服务端/CLI/工作台使用，绝不进入 browser/小程序包）。
 *
 * 支持按优先级串联：
 * 1) 外部标准 stdio MCP Server（例如高德 `@sugarforever/amap-mcp-server`、百度 `@baidumap/mcp-server-baidu-map`、企查查 `qcc-mcp-server`、NQC `uvx mcp-server-nqc`）
 * 2) 高德地图官方 POI REST（配置 `AMAP_MAPS_API_KEY` 时自动启用）
 * 3) 零密钥公开企业百科 + 地图总部检索（开箱即用，严格 PII 脱敏闸门 + 2.6s fail-open 超时）
 */
const node_child_process_1 = require("node:child_process");
const derivations_1 = require("./cognitive/derivations");
const enrichment_1 = require("./cognitive/enrichment");
function extractAddressAndTypeFromText(text) {
    const clean = (0, enrichment_1.stripHtmlFootnotes)(text);
    if (!clean)
        return {};
    let address;
    // 尝试先匹配 JSON 字段
    try {
        const parsed = JSON.parse(clean);
        const obj = Array.isArray(parsed) ? parsed[0] : parsed?.pois?.[0] || parsed?.results?.[0] || parsed?.data || parsed;
        if (obj && typeof obj === 'object') {
            const addrCand = obj.address ||
                obj.formatted_address ||
                obj.headquarters ||
                obj.location_address ||
                [obj.pname || obj.province, obj.cityname || obj.city, obj.adname || obj.district, obj.address]
                    .filter(Boolean)
                    .join('');
            if (typeof addrCand === 'string' && addrCand.trim().length >= 2)
                address = addrCand.trim();
            const typeText = [obj.orgType, obj.companyType, obj.enterprise_type, obj.type, obj.category, obj.description]
                .filter(Boolean)
                .join(' ');
            const kws = (0, enrichment_1.classifyOrgTypeKeywords)(typeText);
            if (address || kws.length > 0)
                return { address, orgTypeKeywords: kws };
        }
    }
    catch {
        // plain text fallback
    }
    const addrMatch = clean.match(/(?:地址|总部地点|注册地址|位于|所在地)[：:\s]*([^\n。；;]{4,48})/);
    if (addrMatch) {
        address = addrMatch[1].trim();
    }
    else {
        const geoMatch = clean.match(/((?:北京|上海|天津|重庆)市?[^\n，,。；;]{2,28}|[^\s，,。；;]{2,6}省[^\s，,。；;]{2,6}市[^\n，,。；;]{2,28})/);
        if (geoMatch)
            address = geoMatch[1].trim();
    }
    const orgTypeKeywords = (0, enrichment_1.classifyOrgTypeKeywords)(clean);
    return { address, orgTypeKeywords };
}
/**
 * 零依赖标准 JSON-RPC 2.0 stdio MCP 客户端（单次受控请求，带严格超时与子进程自动回收）。
 */
function createStdioMcpEntityLookup(config) {
    const timeoutMs = config.timeoutMs ?? 2800;
    const sourceLabel = config.sourceLabel || '外部地图/企业服务检索';
    return async (rawEntity, signal) => {
        const safeEntity = (0, derivations_1.sanitizeEntityForEnrichment)(rawEntity);
        if (!safeEntity)
            return null;
        return new Promise((resolve) => {
            let settled = false;
            let buf = '';
            let nextId = 1;
            const pending = new Map();
            const child = (0, node_child_process_1.spawn)(config.command, config.args || [], {
                env: { ...process.env, ...(config.env || {}) },
                stdio: ['pipe', 'pipe', 'pipe'],
            });
            const finish = (val) => {
                if (settled)
                    return;
                settled = true;
                clearTimeout(timer);
                try {
                    child.kill();
                }
                catch { }
                resolve(val);
            };
            const timer = setTimeout(() => finish(null), timeoutMs);
            if (typeof timer.unref === 'function')
                timer.unref();
            if (signal) {
                if (signal.aborted)
                    return finish(null);
                signal.addEventListener('abort', () => finish(null), { once: true });
            }
            child.on('error', () => finish(null));
            child.on('exit', () => {
                if (!settled)
                    finish(null);
            });
            const sendRpc = (method, params, isNotification = false) => {
                if (isNotification) {
                    const line = JSON.stringify({ jsonrpc: '2.0', method, ...(params ? { params } : {}) }) + '\n';
                    child.stdin.write(line);
                    return Promise.resolve(null);
                }
                const id = nextId++;
                const line = JSON.stringify({ jsonrpc: '2.0', id, method, ...(params ? { params } : {}) }) + '\n';
                return new Promise((res) => {
                    pending.set(id, res);
                    child.stdin.write(line);
                });
            };
            child.stdout.on('data', (chunk) => {
                buf += chunk.toString('utf8');
                let idx = buf.indexOf('\n');
                while (idx !== -1) {
                    const line = buf.slice(0, idx).trim();
                    buf = buf.slice(idx + 1);
                    idx = buf.indexOf('\n');
                    if (!line)
                        continue;
                    try {
                        const msg = JSON.parse(line);
                        if (typeof msg.id === 'number' && pending.has(msg.id)) {
                            const fn = pending.get(msg.id);
                            pending.delete(msg.id);
                            fn(msg);
                        }
                    }
                    catch {
                        // ignore non-JSON stdout banners
                    }
                }
            });
            (async () => {
                try {
                    const initResp = await sendRpc('initialize', {
                        protocolVersion: '2024-11-05',
                        capabilities: {},
                        clientInfo: { name: 'agentprismform-cip', version: '2.1.0' },
                    });
                    if (!initResp || initResp.error)
                        return finish(null);
                    await sendRpc('notifications/initialized', undefined, true);
                    let chosenTool = config.toolName;
                    let chosenArg = config.argName;
                    if (!chosenTool) {
                        const listResp = await sendRpc('tools/list', {});
                        const tools = listResp?.result?.tools || [];
                        const preferred = tools.find((t) => /(search|poi|place|company|entity|enterprise|geo|lookup)/i.test(String(t.name || ''))) ||
                            tools[0];
                        if (!preferred)
                            return finish(null);
                        chosenTool = String(preferred.name);
                        const propKeys = Object.keys(preferred.inputSchema?.properties || {});
                        chosenArg =
                            chosenArg ||
                                propKeys.find((k) => /^(query|keywords|keyword|company|entity|name|q|address)$/i.test(k)) ||
                                propKeys[0] ||
                                'query';
                    }
                    const callResp = await sendRpc('tools/call', {
                        name: chosenTool,
                        arguments: { [chosenArg || 'query']: safeEntity },
                    });
                    const contentArr = callResp?.result?.content || [];
                    const combinedText = contentArr
                        .map((c) => (typeof c?.text === 'string' ? c.text : ''))
                        .filter(Boolean)
                        .join('\n');
                    if (!combinedText)
                        return finish(null);
                    const parsed = extractAddressAndTypeFromText(combinedText);
                    if (!parsed.address && (!parsed.orgTypeKeywords || parsed.orgTypeKeywords.length === 0)) {
                        return finish(null);
                    }
                    finish({
                        canonicalName: safeEntity,
                        address: parsed.address,
                        orgTypeKeywords: parsed.orgTypeKeywords,
                        sourceLabel,
                    });
                }
                catch {
                    finish(null);
                }
            })();
        });
    };
}
/**
 * 高德地图官方 POI 检索（用户配置 `AMAP_MAPS_API_KEY` 时启用）。
 */
function createAmapPoiLookup(options) {
    const timeoutMs = options.timeoutMs ?? 2500;
    return async (rawEntity, signal) => {
        const safeEntity = (0, derivations_1.sanitizeEntityForEnrichment)(rawEntity);
        if (!safeEntity || !options.apiKey)
            return null;
        const ac = new AbortController();
        const timer = setTimeout(() => ac.abort(), timeoutMs);
        if (typeof timer.unref === 'function')
            timer.unref();
        if (signal)
            signal.addEventListener('abort', () => ac.abort(), { once: true });
        try {
            const url = `https://restapi.amap.com/v3/place/text?key=${encodeURIComponent(options.apiKey)}&keywords=${encodeURIComponent(safeEntity)}&offset=3&page=1`;
            const res = await fetch(url, { signal: ac.signal });
            if (!res.ok)
                return null;
            const json = await res.json();
            const poi = Array.isArray(json?.pois) ? json.pois[0] : null;
            if (!poi)
                return null;
            const parts = [poi.pname, poi.cityname, poi.adname, typeof poi.address === 'string' ? poi.address : '']
                .filter((x) => typeof x === 'string' && x.trim() && x !== '[]');
            const deduped = parts.reduce((acc, p) => {
                if (!acc.some((prev) => prev.includes(p)))
                    acc.push(p);
                return acc;
            }, []);
            const address = deduped.join('');
            if (!address)
                return null;
            return {
                canonicalName: String(poi.name || safeEntity),
                address,
                sourceLabel: '高德地图检索',
            };
        }
        catch {
            return null;
        }
        finally {
            clearTimeout(timer);
        }
    };
}
function cleanBaikeCardValue(val) {
    const joined = Array.isArray(val) ? val.join('、') : String(val || '');
    return (0, enrichment_1.stripHtmlFootnotes)(joined)
        .replace(/(?:[、,，；;]\s*)+$/, '')
        .split(/[；;]/)[0]
        .trim();
}
/**
 * 零密钥公开企业百科 + 地图总部检索（适配国内网络，严格 PII 脱敏闸门，fail-open 超时保护）。
 */
function createPublicEntityLookup(options = {}) {
    const timeoutMs = options.timeoutMs ?? 2600;
    return async (rawEntity, signal) => {
        const safeEntity = (0, derivations_1.sanitizeEntityForEnrichment)(rawEntity);
        if (!safeEntity)
            return null;
        const ac = new AbortController();
        const timer = setTimeout(() => ac.abort(), timeoutMs);
        if (typeof timer.unref === 'function')
            timer.unref();
        if (signal)
            signal.addEventListener('abort', () => ac.abort(), { once: true });
        try {
            const baikeUrl = `https://baike.baidu.com/api/openapi/BaikeLemmaCardApi?scope=103&format=json&appid=379020&bk_key=${encodeURIComponent(safeEntity)}`;
            const mapHqUrl = `https://map.baidu.com/su?wd=${encodeURIComponent(`${safeEntity}总部`)}&cid=0&type=0`;
            const mapPoiUrl = `https://map.baidu.com/su?wd=${encodeURIComponent(safeEntity)}&cid=1&type=0&newmap=1`;
            const [baikeRes, mapRes, poiRes] = await Promise.all([
                fetch(baikeUrl, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: ac.signal })
                    .then((r) => (r.ok ? r.json() : null))
                    .catch(() => null),
                fetch(mapHqUrl, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: ac.signal })
                    .then((r) => (r.ok ? r.json() : null))
                    .catch(() => null),
                fetch(mapPoiUrl, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: ac.signal })
                    .then((r) => (r.ok ? r.json() : null))
                    .catch(() => null),
            ]);
            let address = '';
            let rawTypeText = '';
            const cards = Array.isArray(baikeRes?.card) ? baikeRes.card : [];
            // 优先从结构化百科名片取总部地点 / 注册地址
            const addrCard = cards.find((c) => /^(总部地点|总部地址|公司总部|总部)$/.test(String(c?.name || '').trim())) ||
                cards.find((c) => /(总部地点|注册地址|办公地点|地址)/.test(String(c?.name || '')));
            if (addrCard) {
                const cleaned = cleanBaikeCardValue(addrCard.value).split(/[、，,]/)[0].trim();
                if (cleaned.length >= 2 && cleaned.length <= 48)
                    address = cleaned;
            }
            // 若百科无明确总部地址，尝试从摘要提取“总部位于XX”或使用百度地图总部/POI 建议
            const abstractText = (0, enrichment_1.stripHtmlFootnotes)(`${baikeRes?.desc || ''} ${baikeRes?.abstract || ''}`);
            if (!address && abstractText) {
                const m = abstractText.match(/(?:总部位于|总部设在|注册地位于|成立于)([^\s，,。；;（(]{2,20})/);
                if (m && /(市|省|区|北京|上海|深圳|广州|杭州|成都|南京|武汉|苏州|西安|重庆|天津|宁德|合肥|珠海)/.test(m[1])) {
                    address = m[1].trim();
                }
            }
            if (!address && Array.isArray(mapRes?.s)) {
                for (const item of mapRes.s) {
                    const parts = String(item).split('$');
                    const city = (parts[0] || '').trim();
                    const dist = (parts[1] || '').trim();
                    const name = (parts[3] || '').trim();
                    if (city && name && (name.includes(safeEntity.slice(0, 2)) || name.includes('总部'))) {
                        address = (0, derivations_1.normalizeChinaAddress)(`${city}${dist && dist !== city ? dist : ''}`).normalized;
                        break;
                    }
                }
            }
            // 直接 POI 地点反解析（适配居住小区/园区/地标，如“珠海华发新城” -> “广东省珠海市香洲区华发新城”）
            if (!address && Array.isArray(poiRes?.s)) {
                for (const item of poiRes.s) {
                    const parts = String(item).split('$');
                    const city = (parts[0] || '').trim();
                    const dist = (parts[1] || '').trim();
                    const poiName = (parts[3] || '').trim();
                    if (city && dist && poiName && !/公交车站|地铁站|停车场/.test(poiName)) {
                        address = (0, derivations_1.normalizeChinaAddress)(`${city}${dist !== city ? dist : ''}${poiName}`).normalized;
                        break;
                    }
                }
            }
            // 提取主体性质（国企/央企/事业单位/外资/民企）
            const typeCard = cards.find((c) => /(公司类型|企业类型|公司性质|单位性质|组织形式)/.test(String(c?.name || '')));
            if (typeCard)
                rawTypeText = cleanBaikeCardValue(typeCard.value);
            if (!rawTypeText)
                rawTypeText = abstractText;
            const orgTypeKeywords = (0, enrichment_1.classifyOrgTypeKeywords)(`${rawTypeText} ${abstractText}`);
            if (!address && orgTypeKeywords.length === 0)
                return null;
            return {
                canonicalName: String(baikeRes?.title || safeEntity),
                ...(address ? { address } : {}),
                ...(orgTypeKeywords.length > 0 ? { orgTypeKeywords } : {}),
                sourceLabel: '公开企业信息检索',
            };
        }
        catch {
            return null;
        }
        finally {
            clearTimeout(timer);
        }
    };
}
function parseEnvMcpCommand(rawCmd, sourceLabel, timeoutMs) {
    const clean = String(rawCmd || '').trim();
    if (!clean)
        return null;
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 0)
        return null;
    return { command: parts[0], args: parts.slice(1), sourceLabel, timeoutMs };
}
/**
 * 组合式外部实体检索器：按 `外部配置 MCP Server -> 高德 API Key -> 零密钥公开百科/地图` 顺序依次尝试，
 * 任一环节失败/超时自动无感降级（fail-open），且全程受 PII Stripper 保护。
 */
function createConfiguredEnrichmentLookup(options = {}) {
    const timeoutMs = options.timeoutMs ?? 2800;
    const lookups = [];
    // 1) 显式注入或环境变量配置的外部 stdio MCP Server
    const envGeo = parseEnvMcpCommand(process.env.CIP_GEO_MCP_CMD, '外部地图检索服务', timeoutMs);
    const envEnt = parseEnvMcpCommand(process.env.CIP_ENTITY_MCP_CMD, '外部企业检索服务', timeoutMs);
    for (const cfg of [...(options.mcpServers || []), ...(envEnt ? [envEnt] : []), ...(envGeo ? [envGeo] : [])]) {
        lookups.push(createStdioMcpEntityLookup(cfg));
    }
    // 2) 高德地图 API Key
    const amapKey = options.amapApiKey || process.env.AMAP_MAPS_API_KEY;
    if (amapKey) {
        lookups.push(createAmapPoiLookup({ apiKey: amapKey, timeoutMs }));
    }
    // 3) 零密钥公开企业百科 + 地图检索（默认显式开启才启用，保证离线/纯单元测试绝不发外网）
    if (options.allowPublicLookup) {
        lookups.push(createPublicEntityLookup({ timeoutMs }));
    }
    return async (safeEntity, signal) => {
        let merged = null;
        for (const fn of lookups) {
            if (signal?.aborted)
                break;
            const res = await fn(safeEntity, signal).catch(() => null);
            if (!res)
                continue;
            if (!merged) {
                merged = { ...res };
            }
            else {
                if (!merged.address && res.address)
                    merged.address = res.address;
                if ((!merged.orgTypeKeywords || merged.orgTypeKeywords.length === 0) && res.orgTypeKeywords?.length) {
                    merged.orgTypeKeywords = res.orgTypeKeywords;
                }
            }
            if (merged.address && merged.orgTypeKeywords && merged.orgTypeKeywords.length > 0)
                break;
        }
        return merged;
    };
}
