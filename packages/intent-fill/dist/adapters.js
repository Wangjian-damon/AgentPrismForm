"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeBase64Image = normalizeBase64Image;
exports.parseJsonFromModelText = parseJsonFromModelText;
exports.sanitizeRawExtraction = sanitizeRawExtraction;
exports.createOllamaIntentAdapter = createOllamaIntentAdapter;
exports.createOpenAICompatibleIntentAdapter = createOpenAICompatibleIntentAdapter;
exports.createHttpIntentAdapter = createHttpIntentAdapter;
exports.createOnDeviceBridgeAdapter = createOnDeviceBridgeAdapter;
const slicer_1 = require("./slicer");
function normalizeBase64Image(input, fallbackMime = 'image/png') {
    const raw = String(input || '').trim();
    if (!raw) {
        throw new Error('图片内容为空，请重新选择图片。');
    }
    const m = raw.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/i);
    if (m) {
        const clean = m[2].replace(/\s+/g, '');
        if (!clean)
            throw new Error('图片数据无效，请重新选择图片。');
        return { mimeType: m[1].toLowerCase(), base64: clean };
    }
    const clean = raw.replace(/\s+/g, '');
    return { mimeType: fallbackMime, base64: clean };
}
function buildVisionUserInstruction(locale, hintText) {
    const base = locale === 'en-US'
        ? 'Extract ONLY fields explicitly visible in this image following the system schema rules. Never guess, invent, or output fields that do not appear in the image.'
        : '请严格按规则只提取这张图片中明确出现的字段；图片未出现的信息绝不要猜测、编造或输出。';
    const extra = String(hintText || '').trim();
    if (!extra)
        return base;
    return locale === 'en-US' ? `${base}\nAdditional user note: ${extra}` : `${base}\n用户补充说明：${extra}`;
}
function getGlobalFetch(custom) {
    const fn = custom || globalThis.fetch;
    if (typeof fn !== 'function') {
        throw new Error('当前运行时缺少 fetch 实现，请通过 fetchImpl 注入。');
    }
    return fn;
}
function parseJsonFromModelText(raw) {
    const text = String(raw || '').trim();
    if (!text)
        return {};
    const stripped = text
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
    let parsed;
    try {
        parsed = JSON.parse(stripped);
    }
    catch {
        const start = stripped.indexOf('{');
        const end = stripped.lastIndexOf('}');
        if (start >= 0 && end > start) {
            parsed = JSON.parse(stripped.slice(start, end + 1));
        }
        else {
            throw new Error('模型未返回有效 JSON 对象，请重试。');
        }
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('模型返回结果不是 JSON 对象，请重试。');
    }
    return parsed;
}
/**
 * 将模型返回的原始 JSON 对象拆分为稀疏字段 patch 与 <key>_raw 字典原话 mentions，
 * 并沿用 SLM 验证过的 emptyModelValues="omit" 策略剔除偶发空值。
 */
function sanitizeRawExtraction(rawObj, slice) {
    const mentionMap = new Map();
    for (const m of slice.mentionFields) {
        mentionMap.set(`${m.key}_raw`, m.key);
    }
    const patch = {};
    const mentions = {};
    const inferred = {};
    const quotes = {};
    const omittedEmptyFields = [];
    // 支持可选结构化包装 { patch, inferred, quotes } 与传统扁平 JSON 双兼容
    const sourceFields = rawObj.patch && typeof rawObj.patch === 'object' && !Array.isArray(rawObj.patch)
        ? rawObj.patch
        : rawObj;
    const rawInferred = (rawObj.inferred || rawObj._inferred);
    if (rawInferred && typeof rawInferred === 'object' && !Array.isArray(rawInferred)) {
        for (const [k, v] of Object.entries(rawInferred)) {
            if (v === null || v === undefined)
                continue;
            if (typeof v === 'object' && !Array.isArray(v) && 'value' in v) {
                if (v.value === null || v.value === undefined || (typeof v.value === 'string' && !v.value.trim()))
                    continue;
                inferred[k] = {
                    value: v.value,
                    reason: typeof v.reason === 'string' ? v.reason.trim() : undefined,
                    confidence: v.confidence === 'high' || v.confidence === 'medium' || v.confidence === 'low' ? v.confidence : 'medium',
                };
            }
            else if (!(typeof v === 'string' && !v.trim())) {
                inferred[k] = { value: v, confidence: 'medium' };
            }
        }
    }
    const rawQuotes = (rawObj.quotes || rawObj._quotes);
    if (rawQuotes && typeof rawQuotes === 'object' && !Array.isArray(rawQuotes)) {
        for (const [k, v] of Object.entries(rawQuotes)) {
            if (typeof v === 'string' && v.trim())
                quotes[k] = v.trim().slice(0, 60);
        }
    }
    for (const [key, value] of Object.entries(sourceFields)) {
        if (key === 'inferred' || key === '_inferred' || key === 'quotes' || key === '_quotes')
            continue;
        if (value === null || value === undefined || (typeof value === 'string' && !value.trim())) {
            omittedEmptyFields.push(key);
            continue;
        }
        if (mentionMap.has(key)) {
            mentions[mentionMap.get(key)] = String(value).trim();
            continue;
        }
        patch[key] = value;
    }
    return {
        patch,
        mentions,
        ...(Object.keys(inferred).length > 0 ? { inferred } : {}),
        ...(Object.keys(quotes).length > 0 ? { quotes } : {}),
        omittedEmptyFields,
    };
}
/**
 * 轻量流式顶层 JSON 键值对扫描器：
 * 在模型逐 token 生成 `{ "a": "foo", "b": 2 ...` 期间，每完整闭合一个字段即立即回调，
 * 让前端无需等到最后一个 `}` 就能实时逐项点亮表单卡片。
 */
function scanCompletedTopLevelJsonFields(partial, alreadyEmitted, onField) {
    const startObj = partial.indexOf('{');
    if (startObj < 0)
        return;
    let i = startObj + 1;
    const n = partial.length;
    const skipWs = () => {
        while (i < n && (partial[i] === ' ' || partial[i] === '\n' || partial[i] === '\r' || partial[i] === '\t'))
            i++;
    };
    const readJsonString = () => {
        if (i >= n || partial[i] !== '"')
            return null;
        const start = i;
        i++;
        let escaped = false;
        while (i < n) {
            const ch = partial[i];
            if (escaped) {
                escaped = false;
            }
            else if (ch === '\\') {
                escaped = true;
            }
            else if (ch === '"') {
                const raw = partial.slice(start, i + 1);
                i++;
                try {
                    return JSON.parse(raw);
                }
                catch {
                    return null;
                }
            }
            i++;
        }
        return null;
    };
    while (i < n) {
        skipWs();
        if (i >= n || partial[i] === '}')
            break;
        if (partial[i] === ',') {
            i++;
            continue;
        }
        const key = readJsonString();
        if (key === null)
            break;
        skipWs();
        if (i >= n || partial[i] !== ':')
            break;
        i++;
        skipWs();
        if (i >= n)
            break;
        const valStart = i;
        let valEnd = -1;
        const ch = partial[i];
        if (ch === '"') {
            const parsed = readJsonString();
            if (parsed === null)
                break;
            valEnd = i;
            if (!alreadyEmitted.has(key) && parsed.trim() !== '') {
                alreadyEmitted.add(key);
                onField(key, parsed);
            }
            continue;
        }
        else if (ch === '[' || ch === '{') {
            const openCh = ch;
            const closeCh = ch === '[' ? ']' : '}';
            let depth = 0;
            let inStr = false;
            let esc = false;
            while (i < n) {
                const c = partial[i];
                if (inStr) {
                    if (esc)
                        esc = false;
                    else if (c === '\\')
                        esc = true;
                    else if (c === '"')
                        inStr = false;
                }
                else {
                    if (c === '"')
                        inStr = true;
                    else if (c === openCh)
                        depth++;
                    else if (c === closeCh) {
                        depth--;
                        if (depth === 0) {
                            valEnd = i + 1;
                            i++;
                            break;
                        }
                    }
                }
                i++;
            }
            if (valEnd < 0)
                break;
        }
        else {
            // primitive (number / boolean / null): only complete once followed by ',' or '}' or whitespace
            while (i < n && partial[i] !== ',' && partial[i] !== '}' && partial[i] !== '\n' && partial[i] !== ' ')
                i++;
            if (i >= n)
                break;
            valEnd = i;
        }
        if (valEnd > valStart && !alreadyEmitted.has(key)) {
            try {
                const parsedVal = JSON.parse(partial.slice(valStart, valEnd).trim());
                if (parsedVal !== null && parsedVal !== undefined && parsedVal !== '') {
                    alreadyEmitted.add(key);
                    onField(key, parsedVal);
                }
            }
            catch {
                // incomplete token, wait for next chunk
            }
        }
    }
}
/**
 * 本地 Ollama 适配器（支持标准与紧凑单行提示词、受约束 JSON Schema、文本流式逐字段解析与多模态视觉抽槽）。
 */
function createOllamaIntentAdapter(options = {}) {
    const baseUrl = String(options.baseUrl || 'http://127.0.0.1:11434').replace(/\/+$/, '');
    const model = options.model || 'qwen3.5:4b-q4_K_M';
    const visionModel = options.visionModel || model;
    const think = options.think ?? false;
    const compactPrompt = options.compactPrompt ?? false;
    const structuredOutput = options.structuredOutput ?? false;
    const temperature = options.temperature ?? 0;
    const numCtx = options.numCtx ?? 4096;
    const numPredict = options.numPredict ?? 384;
    const keepAlive = options.keepAlive ?? '5m';
    const fetchImpl = options.fetchImpl;
    async function runChat(targetModel, messages, slice, signal, onPartialField) {
        const started = Date.now();
        const format = structuredOutput ? (0, slicer_1.buildSliceJsonSchema)(slice) : 'json';
        const wantStream = typeof onPartialField === 'function';
        const res = await getGlobalFetch(fetchImpl)(`${baseUrl}/api/chat`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
                model: targetModel,
                stream: wantStream,
                think,
                keep_alive: keepAlive,
                format,
                options: {
                    temperature,
                    num_ctx: numCtx,
                    num_predict: numPredict,
                },
                messages,
            }),
            signal,
        });
        if (!res.ok) {
            throw new Error(`本地 Ollama 调用失败（HTTP ${res.status}）`);
        }
        let fullContent = '';
        if (wantStream && res.body && typeof res.body.getReader === 'function') {
            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let lineBuf = '';
            const emitted = new Set();
            const mentionMap = new Map(slice.mentionFields.map((m) => [`${m.key}_raw`, m.key]));
            while (true) {
                const { value, done } = await reader.read();
                if (done)
                    break;
                lineBuf += decoder.decode(value, { stream: true });
                let nl = lineBuf.indexOf('\n');
                while (nl >= 0) {
                    const line = lineBuf.slice(0, nl).trim();
                    lineBuf = lineBuf.slice(nl + 1);
                    if (line) {
                        try {
                            const chunk = JSON.parse(line);
                            const delta = chunk?.message?.content;
                            if (typeof delta === 'string' && delta) {
                                fullContent += delta;
                                scanCompletedTopLevelJsonFields(fullContent, emitted, (k, v) => {
                                    if (k === 'inferred' || k === '_inferred' || k === 'quotes' || k === '_quotes' || k === 'patch')
                                        return;
                                    const mappedKey = mentionMap.get(k) || k;
                                    onPartialField(mappedKey, v);
                                });
                            }
                        }
                        catch {
                            // ignore partial line
                        }
                    }
                    nl = lineBuf.indexOf('\n');
                }
            }
            if (lineBuf.trim()) {
                try {
                    const chunk = JSON.parse(lineBuf.trim());
                    if (typeof chunk?.message?.content === 'string')
                        fullContent += chunk.message.content;
                }
                catch { }
            }
        }
        else {
            const data = await res.json();
            if (data?.done === false || data?.done_reason === 'length' || typeof data?.message?.content !== 'string') {
                throw new Error('模型输出未完整结束，请重试。');
            }
            fullContent = data.message.content;
        }
        const rawObj = parseJsonFromModelText(fullContent);
        const { patch, mentions, inferred, quotes, omittedEmptyFields } = sanitizeRawExtraction(rawObj, slice);
        return {
            patch,
            mentions,
            ...(inferred ? { inferred } : {}),
            ...(quotes ? { quotes } : {}),
            rawText: fullContent,
            model: targetModel,
            elapsedMs: Date.now() - started,
            omittedEmptyFields,
        };
    }
    return {
        name: `ollama:${model}`,
        async health() {
            try {
                const res = await getGlobalFetch(fetchImpl)(`${baseUrl}/api/tags`);
                if (!res.ok)
                    return { ready: false, model, message: `Ollama HTTP ${res.status}` };
                const data = await res.json();
                const names = Array.isArray(data?.models) ? data.models.map((m) => String(m.name || '')) : [];
                const ready = names.includes(model);
                return {
                    ready,
                    model,
                    message: ready ? `Ollama ready (${model})` : `Model ${model} not found in local Ollama`,
                };
            }
            catch (err) {
                return { ready: false, model, message: err?.message || 'Ollama unavailable' };
            }
        },
        async extract(text, slice, opts) {
            const systemPrompt = compactPrompt ? (0, slicer_1.compileCompactIntentPrompt)(slice) : (0, slicer_1.compileIntentPrompt)(slice);
            return runChat(model, [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: text },
            ], slice, opts?.signal, opts?.onPartialField);
        },
        async extractFromImage(imageBase64, slice, opts) {
            const { base64 } = normalizeBase64Image(imageBase64, opts?.mimeType || 'image/png');
            const systemPrompt = (0, slicer_1.compileIntentPrompt)(slice);
            const userPrompt = buildVisionUserInstruction(opts?.locale || slice.locale, opts?.hintText);
            return runChat(visionModel, [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt, images: [base64] },
            ], slice, opts?.signal);
        },
    };
}
/**
 * 标准 OpenAI-compatible 推理接口适配器（适配 OpenAI / DeepSeek / Qwen / Gemini OpenAI-compat / vLLM / llama.cpp / prism-inference；
 * 支持文本 SSE 逐字段流式抽槽、置信度分级 inferred 输出与图片多模态抽槽）。
 */
function createOpenAICompatibleIntentAdapter(options) {
    const rawBase = String(options.baseUrl || '').replace(/\/+$/, '');
    const chatEndpoint = rawBase.endsWith('/chat/completions')
        ? rawBase
        : /\/v\d+(?:[a-z0-9_-]*)?(?:\/openai)?$/i.test(rawBase)
            ? `${rawBase}/chat/completions`
            : `${rawBase}/v1/chat/completions`;
    const model = options.model;
    const visionModel = options.visionModel || model;
    const fetchImpl = options.fetchImpl;
    function buildSystemPrompt(slice, utterance) {
        const base = (0, slicer_1.compileIntentPrompt)(slice, { utterance });
        if (!options.confidenceTiering)
            return base;
        const isEn = slice.locale === 'en-US';
        const tierHint = isEn
            ? '\nConfidence tiering output format: Return a JSON object with {"patch": { ...strictly verbatim stated facts... }, "inferred": { "<fieldKey>": { "value": ..., "reason": "short human reason", "confidence": "high"|"medium"|"low" } }}. Put directly stated verbatim facts (including explicitly named option labels such as a named tier/plan/category) in "patch"; put colloquial conversions, range mappings, implied counts/modes, and indirect deductions into "inferred" with confidence "medium" (or "low" for weak guesses). Never invent fabricated values and never output agreement/signature fields.'
            : '\n置信度分级输出规范：请返回 JSON 对象 {"patch": { ...仅限原文直述、无需推演转换的字面事实... }, "inferred": { "<字段key>": { "value": ..., "reason": "一句人话推理理由", "confidence": "high"|"medium"|"low" } }}。只有原话直接给出的字面量/明确选定项可入 patch；所有口语换算、区间归档、未带标签的自由文本行业/经营范围/经营状态概括（如薪资折算、平米/人数汇总、“还月供”→按揭、“带俩同事”→3人、“复兴号”→高铁、亲属俗称归类等）均必须入 inferred 并标明 medium/low 置信度。严禁编造虚假数值、严禁猜填未提及字段、严禁输出协议勾选与签名字段。';
        return `${base}${tierHint}`;
    }
    async function runOpenAiChat(targetModel, messages, slice, opts) {
        const started = Date.now();
        const headers = { 'content-type': 'application/json' };
        if (options.apiKey)
            headers.authorization = `Bearer ${options.apiKey}`;
        const wantStream = typeof opts?.onPartialField === 'function';
        const res = await getGlobalFetch(fetchImpl)(chatEndpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                model: targetModel,
                temperature: options.temperature ?? 0,
                max_tokens: options.maxTokens ?? 512,
                response_format: { type: 'json_object' },
                ...(options.reasoningEffort ? { reasoning_effort: options.reasoningEffort } : {}),
                ...(wantStream ? { stream: true } : {}),
                messages,
            }),
            signal: opts?.signal,
        });
        if (!res.ok) {
            let detail = '';
            try {
                const errTxt = typeof res.text === 'function' ? await res.text() : '';
                if (errTxt)
                    detail = ` - ${errTxt.slice(0, 140)}`;
            }
            catch { }
            throw new Error(`模型接口调用失败（HTTP ${res.status}${detail}）`);
        }
        let content = '';
        const ctype = String(res.headers?.get?.('content-type') || '').toLowerCase();
        if (wantStream && res.body && typeof res.body.getReader === 'function' && ctype.includes('text/event-stream')) {
            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let buf = '';
            const emitted = new Set();
            const emitPatchPartial = (k, v) => {
                if (k === 'patch' && v && typeof v === 'object' && !Array.isArray(v)) {
                    for (const [pk, pv] of Object.entries(v)) {
                        if (!emitted.has(`p:${pk}`)) {
                            emitted.add(`p:${pk}`);
                            opts?.onPartialField?.(pk, pv);
                        }
                    }
                    return;
                }
                if (k === 'inferred' || k === '_inferred' || k === 'quotes' || k === '_quotes')
                    return;
                if (!emitted.has(`p:${k}`)) {
                    emitted.add(`p:${k}`);
                    opts?.onPartialField?.(k, v);
                }
            };
            while (true) {
                const { value, done } = await reader.read();
                if (done)
                    break;
                buf += decoder.decode(value, { stream: true });
                let nl = buf.indexOf('\n');
                while (nl >= 0) {
                    const line = buf.slice(0, nl).trim();
                    buf = buf.slice(nl + 1);
                    if (line.startsWith('data:')) {
                        const payload = line.slice(5).trim();
                        if (payload && payload !== '[DONE]') {
                            try {
                                const chunk = JSON.parse(payload);
                                const delta = chunk?.choices?.[0]?.delta?.content;
                                if (typeof delta === 'string' && delta) {
                                    content += delta;
                                    scanCompletedTopLevelJsonFields(content, emitted, emitPatchPartial);
                                    // Also stream fields inside nested "patch": { ... } when confidenceTiering is active
                                    const patchStart = content.indexOf('"patch"');
                                    if (patchStart >= 0) {
                                        const braceIdx = content.indexOf('{', patchStart);
                                        if (braceIdx >= 0) {
                                            scanCompletedTopLevelJsonFields(content.slice(braceIdx), emitted, emitPatchPartial);
                                        }
                                    }
                                }
                            }
                            catch { }
                        }
                    }
                    nl = buf.indexOf('\n');
                }
            }
        }
        else {
            const data = await res.json();
            content = data?.choices?.[0]?.message?.content;
        }
        if (typeof content !== 'string' || !content.trim()) {
            throw new Error('模型响应缺少有效文本内容。');
        }
        const rawObj = parseJsonFromModelText(content);
        const { patch, mentions, inferred, quotes, omittedEmptyFields } = sanitizeRawExtraction(rawObj, slice);
        return {
            patch,
            mentions,
            ...(inferred ? { inferred } : {}),
            ...(quotes ? { quotes } : {}),
            rawText: content,
            model: targetModel,
            elapsedMs: Date.now() - started,
            omittedEmptyFields,
        };
    }
    return {
        name: `openai-compat:${model}`,
        async extract(text, slice, opts) {
            const systemPrompt = buildSystemPrompt(slice, text);
            return runOpenAiChat(model, [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: text },
            ], slice, { signal: opts?.signal, onPartialField: opts?.onPartialField });
        },
        async extractFromImage(imageBase64, slice, opts) {
            const { base64, mimeType } = normalizeBase64Image(imageBase64, opts?.mimeType || 'image/png');
            const systemPrompt = buildSystemPrompt(slice);
            const userPrompt = buildVisionUserInstruction(opts?.locale || slice.locale, opts?.hintText);
            return runOpenAiChat(visionModel, [
                { role: 'system', content: systemPrompt },
                {
                    role: 'user',
                    content: [
                        { type: 'text', text: userPrompt },
                        { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64}` } },
                    ],
                },
            ], slice, { signal: opts?.signal });
        },
    };
}
/**
 * 浏览器端同源 HTTP 代理适配器：将文本或图片与切片交给本地服务执行 SLM 推理，零 CORS 与零密钥暴露。
 */
function createHttpIntentAdapter(options) {
    const endpoint = options.endpoint;
    const imageEndpoint = options.imageEndpoint || endpoint;
    const fetchImpl = options.fetchImpl;
    return {
        name: `http:${endpoint}`,
        async extract(text, slice, opts) {
            const started = Date.now();
            const res = await getGlobalFetch(fetchImpl)(endpoint, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ text, slice }),
                signal: opts?.signal,
            });
            if (!res.ok) {
                throw new Error(`智填代理请求失败（HTTP ${res.status}）`);
            }
            const data = await res.json();
            return {
                patch: data?.patch || {},
                mentions: data?.mentions || {},
                rawText: data?.rawText,
                model: data?.model,
                elapsedMs: typeof data?.elapsedMs === 'number' ? data.elapsedMs : Date.now() - started,
                omittedEmptyFields: Array.isArray(data?.omittedEmptyFields) ? data.omittedEmptyFields : [],
            };
        },
        async extractFromImage(imageBase64, slice, opts) {
            const started = Date.now();
            const { base64, mimeType } = normalizeBase64Image(imageBase64, opts?.mimeType || 'image/png');
            const res = await getGlobalFetch(fetchImpl)(imageEndpoint, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ imageBase64: base64, mimeType, hintText: opts?.hintText, slice }),
                signal: opts?.signal,
            });
            if (!res.ok) {
                throw new Error(`图片识别代理请求失败（HTTP ${res.status}）`);
            }
            const data = await res.json();
            return {
                patch: data?.patch || {},
                mentions: data?.mentions || {},
                rawText: data?.rawText,
                model: data?.model,
                elapsedMs: typeof data?.elapsedMs === 'number' ? data.elapsedMs : Date.now() - started,
                omittedEmptyFields: Array.isArray(data?.omittedEmptyFields) ? data.omittedEmptyFields : [],
            };
        },
    };
}
/**
 * 端侧原生推理桥接适配器（100% 零 Node 依赖）：
 * 直接将编译好的窄提示词与严格 jsonSchema 交给手机端/浏览器端侧小模型执行。
 */
function createOnDeviceBridgeAdapter(options) {
    const engineName = options.engineName || 'on-device-slm';
    const modelName = options.modelName || engineName;
    const maxTokens = options.maxTokens ?? 256;
    const temperature = options.temperature ?? 0;
    return {
        name: `${engineName}:${modelName}`,
        async health() {
            try {
                const ready = options.isReady ? await options.isReady() : true;
                return {
                    ready: Boolean(ready),
                    model: modelName,
                    message: ready ? `On-device SLM ready (${modelName})` : `On-device SLM not loaded (${modelName})`,
                };
            }
            catch (err) {
                return { ready: false, model: modelName, message: err?.message || 'On-device SLM unavailable' };
            }
        },
        async extract(text, slice, opts) {
            const started = Date.now();
            const systemPrompt = (0, slicer_1.compileIntentPrompt)(slice);
            const jsonSchema = (0, slicer_1.buildSliceJsonSchema)(slice);
            const out = await options.invoke({
                systemPrompt,
                userText: text,
                jsonSchema,
                maxTokens,
                temperature,
                signal: opts?.signal,
            });
            const rawText = typeof out === 'string' ? out : JSON.stringify(out);
            const rawObj = typeof out === 'string' ? parseJsonFromModelText(out) : out;
            const { patch, mentions, omittedEmptyFields } = sanitizeRawExtraction(rawObj, slice);
            return {
                patch,
                mentions,
                rawText,
                model: modelName,
                elapsedMs: Date.now() - started,
                omittedEmptyFields,
            };
        },
        ...(options.invokeVision
            ? {
                async extractFromImage(imageBase64, slice, opts) {
                    const started = Date.now();
                    const { base64, mimeType } = normalizeBase64Image(imageBase64, opts?.mimeType || 'image/png');
                    const systemPrompt = (0, slicer_1.compileIntentPrompt)(slice);
                    const jsonSchema = (0, slicer_1.buildSliceJsonSchema)(slice);
                    const userText = buildVisionUserInstruction(opts?.locale || slice.locale, opts?.hintText);
                    const out = await options.invokeVision({
                        systemPrompt,
                        userText,
                        imageBase64: base64,
                        mimeType,
                        jsonSchema,
                        maxTokens,
                        temperature,
                        signal: opts?.signal,
                    });
                    const rawText = typeof out === 'string' ? out : JSON.stringify(out);
                    const rawObj = typeof out === 'string' ? parseJsonFromModelText(out) : out;
                    const { patch, mentions, omittedEmptyFields } = sanitizeRawExtraction(rawObj, slice);
                    return {
                        patch,
                        mentions,
                        rawText,
                        model: modelName,
                        elapsedMs: Date.now() - started,
                        omittedEmptyFields,
                    };
                },
            }
            : {}),
    };
}
