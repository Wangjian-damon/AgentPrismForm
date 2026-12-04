"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractPrismHotwordsFromSchema = extractPrismHotwordsFromSchema;
exports.createPrismSpeechProvider = createPrismSpeechProvider;
exports.createPrismOcrProvider = createPrismOcrProvider;
function inferAudioMimeType(audioBase64, explicitMimeType) {
    const direct = String(explicitMimeType || '').trim();
    if (direct)
        return direct;
    const match = String(audioBase64 || '')
        .trim()
        .match(/^data:([^;,]+)[;,]/i);
    return match ? match[1].trim().toLowerCase() : 'audio/webm';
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
function createPrismSpeechProvider(options) {
    const endpoint = String(options?.baseUrl || '').replace(/\/+$/, '');
    if (!endpoint)
        throw new Error('createPrismSpeechProvider requires `baseUrl`.');
    const apiKey = String(options.apiKey || '').trim();
    const doFetch = options.fetchImpl || resolveDefaultFetch();
    let activeHotwords = extractPrismHotwordsFromSchema(options.schema, options.hotwords || []);
    return {
        id: 'prism-inference:speech',
        displayName: 'Prism 私有高精度语音（表单热词增强）',
        setFormSchema(nextSchema, extraHotwords = []) {
            activeHotwords = extractPrismHotwordsFromSchema(nextSchema, extraHotwords);
            return activeHotwords;
        },
        getHotwords() {
            return activeHotwords.slice();
        },
        async transcribe(input, signal) {
            const headers = { 'Content-Type': 'application/json' };
            if (apiKey)
                headers.Authorization = `Bearer ${apiKey}`;
            const res = await doFetch(`${endpoint}/v1/asr/transcribe`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    audioBase64: input.audioBase64,
                    mimeType: inferAudioMimeType(input.audioBase64, input.mimeType),
                    partial: Boolean(input.partial),
                    language: input.language || 'zh',
                    hotwords: activeHotwords,
                }),
                signal,
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || data?.ok === false) {
                throw new Error(data?.error || `Prism 语音服务调用失败 (${res.status})`);
            }
            return {
                text: String(data.text || ''),
                isFinal: data.isFinal !== false,
                ...(data.busy ? { busy: true } : {}),
                elapsedMs: typeof data.elapsedMs === 'number' ? data.elapsedMs : undefined,
                durationSec: typeof data.durationSec === 'number' ? data.durationSec : undefined,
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
    return {
        id: 'prism-inference:ocr',
        displayName: 'Prism 私有证件识别',
        async recognize(input, signal) {
            const headers = { 'Content-Type': 'application/json' };
            if (apiKey)
                headers.Authorization = `Bearer ${apiKey}`;
            const res = await doFetch(`${endpoint}/v1/ocr/recognize`, {
                method: 'POST',
                headers,
                body: JSON.stringify(input),
                signal,
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || data?.ok === false) {
                throw new Error(data?.error || `Prism OCR 服务调用失败 (${res.status})`);
            }
            return data;
        },
    };
}
