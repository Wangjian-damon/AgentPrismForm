"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrismGatewayError = void 0;
exports.extractPrismHotwordsFromSchema = extractPrismHotwordsFromSchema;
exports.createPrismSpeechProvider = createPrismSpeechProvider;
exports.createPrismOcrProvider = createPrismOcrProvider;
class PrismGatewayError extends Error {
    constructor(message, opts) {
        super(message);
        this.name = 'PrismGatewayError';
        this.status = opts.status;
        this.code = opts.code;
        this.reqId = opts.reqId;
        this.retryAfterSec = opts.retryAfterSec;
        this.retryable = Boolean(opts.retryable);
    }
}
exports.PrismGatewayError = PrismGatewayError;
function inferAudioMimeType(audioBase64, explicitMimeType) {
    const direct = String(explicitMimeType || '').trim();
    if (direct)
        return direct;
    const match = String(audioBase64 || '')
        .trim()
        .match(/^data:([^;,]+)[;,]/i);
    return match ? match[1].trim().toLowerCase() : 'audio/webm';
}
function readHeader(headers, name) {
    if (!headers)
        return undefined;
    const target = name.toLowerCase();
    if (typeof headers.get === 'function') {
        const val = headers.get(name) ?? headers.get(target);
        return val === null || val === undefined ? undefined : String(val);
    }
    for (const [k, v] of Object.entries(headers)) {
        if (k.toLowerCase() === target && v !== undefined) {
            return Array.isArray(v) ? String(v[0] ?? '') : String(v);
        }
    }
    return undefined;
}
function parseRetryAfterSec(raw) {
    if (!raw)
        return undefined;
    const trimmed = String(raw).trim();
    if (!trimmed)
        return undefined;
    const num = Number(trimmed);
    if (Number.isFinite(num) && num >= 0) {
        return Math.min(10, Math.max(0, num));
    }
    const ts = Date.parse(trimmed);
    if (Number.isFinite(ts)) {
        return Math.min(10, Math.max(0, (ts - Date.now()) / 1000));
    }
    return undefined;
}
function sleepWithSignal(ms, signal) {
    if (ms <= 0)
        return Promise.resolve();
    if (signal?.aborted) {
        return Promise.reject(new Error('请求已取消'));
    }
    return new Promise((resolve, reject) => {
        const onAbort = () => {
            clearTimeout(timer);
            reject(new Error('请求已取消'));
        };
        const timer = setTimeout(() => {
            signal?.removeEventListener?.('abort', onAbort);
            resolve();
        }, ms);
        signal?.addEventListener?.('abort', onAbort, { once: true });
    });
}
function createWxHeaderWrapper(rawHeader) {
    const normalized = {};
    if (rawHeader && typeof rawHeader === 'object') {
        for (const [k, v] of Object.entries(rawHeader)) {
            if (v !== undefined && v !== null)
                normalized[k.toLowerCase()] = String(v);
        }
    }
    return {
        get(name) {
            return normalized[String(name || '').toLowerCase()] ?? null;
        },
    };
}
/** 零依赖从任意 FormSchema 自动提炼高信噪比动态热词（上限 64 条） */
function extractPrismHotwordsFromSchema(schema, extraHotwords = [], maxWords = 64) {
    const words = [];
    const seen = new Set();
    const addWord = (raw) => {
        const cleaned = String(raw || '')
            .replace(/[（(][^）)]*[）)]/g, '')
            .replace(/[：:？?！!。，,、*]/g, ' ')
            .trim();
        if (!cleaned)
            return;
        for (const part of cleaned.split(/[/|｜\s]+/)) {
            const w = part.trim();
            if (w.length < 2 || w.length > 16)
                continue;
            if (/^(其他|无|否|是|选填|必填|请输入|请选择)$/.test(w))
                continue;
            if (seen.has(w))
                continue;
            seen.add(w);
            words.push(w);
        }
    };
    for (const hw of Array.isArray(extraHotwords) ? extraHotwords : []) {
        addWord(hw);
    }
    const groups = Array.isArray(schema?.groups) ? schema.groups : [];
    for (const grp of groups) {
        const items = Array.isArray(grp?.items) ? grp.items : [];
        for (const item of items) {
            if (!item || item.type === 'agreement' || item.type === 'signature')
                continue;
            const opts = item.initOptions || item.options || item.props?.options || [];
            if (Array.isArray(opts)) {
                for (const o of opts) {
                    addWord(typeof o === 'string' ? o : o?.name || o?.label);
                }
            }
            if (typeof item.label === 'string' && item.label.length >= 2 && item.label.length <= 8) {
                addWord(item.label);
            }
        }
    }
    return words.slice(0, Math.max(1, maxWords));
}
function resolveDefaultFetch() {
    if (typeof globalThis !== 'undefined' && typeof globalThis.fetch === 'function') {
        return (url, init) => globalThis.fetch(url, init);
    }
    const wxObj = typeof globalThis !== 'undefined' ? globalThis.wx : null;
    if (wxObj && typeof wxObj.request === 'function') {
        return (url, init) => new Promise((resolve, reject) => {
            const task = wxObj.request({
                url,
                method: init?.method || 'POST',
                header: init?.headers || {},
                data: typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body,
                dataType: 'json',
                success(res) {
                    const status = Number(res?.statusCode) || 200;
                    resolve({
                        ok: status >= 200 && status < 300,
                        status,
                        headers: createWxHeaderWrapper(res?.header),
                        async json() {
                            return res?.data ?? {};
                        },
                    });
                },
                fail(err) {
                    reject(new Error(err?.errMsg || '微信小程序网络请求失败'));
                },
            });
            if (init?.signal && task && typeof task.abort === 'function') {
                init.signal.addEventListener?.('abort', () => task.abort(), { once: true });
            }
        });
    }
    throw new Error('当前运行环境缺少 fetch 或 wx.request，请通过 fetchImpl 传入 HTTP 客户端');
}
async function fetchPrismJsonWithRetry(opts) {
    const maxRetries = Math.max(0, Math.floor(opts.maxRetries));
    const baseDelayMs = Math.max(0, opts.retryDelayMs);
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        const res = await opts.doFetch(opts.url, { ...opts.init, signal: opts.signal });
        const data = await res.json().catch(() => ({}));
        const retryAfterSec = parseRetryAfterSec(readHeader(res.headers, 'retry-after'));
        const isBusyStatus = res.status === 429 || res.status === 503;
        if (opts.partialDegradeOnBusy && isBusyStatus) {
            return { ok: true, text: '', isFinal: false, busy: true };
        }
        if (res.ok && data?.ok !== false) {
            return data && typeof data === 'object' ? data : {};
        }
        const code = typeof data?.code === 'string' ? data.code : undefined;
        const reqId = typeof data?.reqId === 'string' ? data.reqId : undefined;
        const retryable = isBusyStatus;
        if (retryable && attempt < maxRetries) {
            const delayMs = retryAfterSec !== undefined
                ? Math.min(10000, Math.round(retryAfterSec * 1000))
                : Math.min(10000, baseDelayMs * Math.pow(2, attempt));
            await sleepWithSignal(delayMs, opts.signal);
            continue;
        }
        const baseMsg = data?.error || data?.message || `${opts.serviceLabel} (${res.status})`;
        const suffixParts = [code ? `code=${code}` : '', reqId ? `reqId=${reqId}` : ''].filter(Boolean);
        const fullMsg = suffixParts.length > 0 ? `${baseMsg} [${suffixParts.join(', ')}]` : String(baseMsg);
        throw new PrismGatewayError(fullMsg, {
            status: res.status,
            code,
            reqId,
            retryAfterSec,
            retryable,
        });
    }
    throw new PrismGatewayError(`${opts.serviceLabel} (503)`, { status: 503, retryable: true });
}
function createPrismSpeechProvider(options) {
    const endpoint = String(options?.baseUrl || '').replace(/\/+$/, '');
    if (!endpoint)
        throw new Error('createPrismSpeechProvider requires `baseUrl`.');
    const apiKey = String(options.apiKey || '').trim();
    const doFetch = options.fetchImpl || resolveDefaultFetch();
    const maxRetries = typeof options.maxRetries === 'number' ? options.maxRetries : 2;
    const retryDelayMs = typeof options.retryDelayMs === 'number' ? options.retryDelayMs : 500;
    let activeHotwords = extractPrismHotwordsFromSchema(options.schema, options.hotwords || []);
    const buildHeaders = () => {
        const headers = { 'Content-Type': 'application/json' };
        if (apiKey)
            headers.Authorization = `Bearer ${apiKey}`;
        return headers;
    };
    return {
        id: 'prism-inference:speech',
        displayName: 'Prism 私有高精度语音（表单热词增强）',
        setFormSchema(nextSchema, extraHotwords = []) {
            activeHotwords = extractPrismHotwordsFromSchema(nextSchema, extraHotwords);
            return activeHotwords.slice();
        },
        getHotwords() {
            return activeHotwords.slice();
        },
        async checkReady(signal) {
            const headers = {};
            if (apiKey)
                headers.Authorization = `Bearer ${apiKey}`;
            const res = await doFetch(`${endpoint}/v1/ready`, {
                method: 'GET',
                headers,
                signal,
            });
            const detail = await res.json().catch(() => undefined);
            return {
                ready: res.ok && detail?.ok !== false,
                status: res.status,
                ...(detail && typeof detail === 'object' ? { detail } : {}),
            };
        },
        async fetchHotwordsFromSchema(schema, extraHotwords = [], signal) {
            const data = await fetchPrismJsonWithRetry({
                doFetch,
                url: `${endpoint}/v1/asr/hotwords/from-schema`,
                init: {
                    method: 'POST',
                    headers: buildHeaders(),
                    body: JSON.stringify({
                        schema: schema || { groups: [] },
                        extraHotwords: Array.isArray(extraHotwords) ? extraHotwords : [],
                    }),
                },
                maxRetries,
                retryDelayMs,
                signal,
                serviceLabel: 'Prism 热词提炼服务调用失败',
            });
            const next = Array.isArray(data.hotwords)
                ? data.hotwords.map((w) => String(w || '').trim()).filter(Boolean)
                : extractPrismHotwordsFromSchema(schema, extraHotwords);
            activeHotwords = next.slice(0, 64);
            return activeHotwords.slice();
        },
        async transcribe(input, signal) {
            const isPartial = Boolean(input.partial);
            const hotwords = Array.isArray(input.hotwords) ? input.hotwords : activeHotwords;
            const payload = {
                audioBase64: input.audioBase64,
                mimeType: inferAudioMimeType(input.audioBase64, input.mimeType),
                partial: isPartial,
                language: input.language || 'zh',
                hotwords,
            };
            if (input.schema)
                payload.schema = input.schema;
            const data = await fetchPrismJsonWithRetry({
                doFetch,
                url: `${endpoint}/v1/asr/transcribe`,
                init: {
                    method: 'POST',
                    headers: buildHeaders(),
                    body: JSON.stringify(payload),
                },
                maxRetries: isPartial ? 0 : maxRetries,
                retryDelayMs,
                signal,
                serviceLabel: 'Prism 语音服务调用失败',
                partialDegradeOnBusy: isPartial,
            });
            return {
                text: String(data.text || ''),
                isFinal: data.isFinal !== false,
                ...(data.busy ? { busy: true } : {}),
                elapsedMs: typeof data.elapsedMs === 'number' ? data.elapsedMs : undefined,
                durationSec: typeof data.durationSec === 'number' ? data.durationSec : undefined,
                ...(typeof data.reqId === 'string' ? { reqId: data.reqId } : {}),
                ...(typeof data.rawText === 'string' ? { rawText: data.rawText } : {}),
                ...(Array.isArray(data.corrections) ? { corrections: data.corrections } : {}),
                ...(typeof data.backend === 'string' ? { backend: data.backend } : {}),
                ...(typeof data.hotwordsApplied === 'number' ? { hotwordsApplied: data.hotwordsApplied } : {}),
            };
        },
    };
}
function createPrismOcrProvider(options) {
    const endpoint = String(options?.baseUrl || '').replace(/\/+$/, '');
    if (!endpoint)
        throw new Error('createPrismOcrProvider requires `baseUrl`.');
    const apiKey = String(options.apiKey || '').trim();
    const doFetch = options.fetchImpl || resolveDefaultFetch();
    const maxRetries = typeof options.maxRetries === 'number' ? options.maxRetries : 1;
    const retryDelayMs = typeof options.retryDelayMs === 'number' ? options.retryDelayMs : 500;
    return {
        id: 'prism-inference:ocr',
        displayName: 'Prism 私有证件识别',
        async recognize(input, signal) {
            const headers = { 'Content-Type': 'application/json' };
            if (apiKey)
                headers.Authorization = `Bearer ${apiKey}`;
            const data = await fetchPrismJsonWithRetry({
                doFetch,
                url: `${endpoint}/v1/ocr/recognize`,
                init: {
                    method: 'POST',
                    headers,
                    body: JSON.stringify(input),
                },
                maxRetries,
                retryDelayMs,
                signal,
                serviceLabel: 'Prism OCR 服务调用失败',
            });
            return data;
        },
    };
}
