"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_PRISM_BFF_TIMEOUT_MS = exports.DEFAULT_PRISM_BFF_MAX_BODY_BYTES = exports.DEFAULT_PRISM_BFF_ALLOWED_PATHS = void 0;
exports.createPrismBffProxy = createPrismBffProxy;
exports.DEFAULT_PRISM_BFF_ALLOWED_PATHS = [
    '/v1/asr/transcribe',
    '/v1/asr/hotwords/from-schema',
    '/v1/ocr/recognize',
    '/v1/ready',
];
exports.DEFAULT_PRISM_BFF_MAX_BODY_BYTES = 16 * 1024 * 1024;
exports.DEFAULT_PRISM_BFF_TIMEOUT_MS = 50000;
function readUpstreamHeader(headers, name) {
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
function normalizeRoutePath(rawPath, stripPrefix) {
    const withoutOrigin = String(rawPath || '/').replace(/^https?:\/\/[^/]+/i, '');
    const pathOnly = withoutOrigin.split('?')[0] || '/';
    let normalized = pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`;
    if (stripPrefix) {
        const prefix = `/${String(stripPrefix).replace(/^\/+|\/+$/g, '')}`;
        if (prefix !== '/' && (normalized === prefix || normalized.startsWith(`${prefix}/`))) {
            normalized = normalized.slice(prefix.length) || '/';
        }
    }
    if (normalized.length > 1)
        normalized = normalized.replace(/\/+$/, '');
    return normalized;
}
function isPlainObjectOrParsedBody(body) {
    return body !== undefined && body !== null && typeof body === 'object' && !Array.isArray(body);
}
function readNodeRequestJson(req, maxBytes) {
    if (isPlainObjectOrParsedBody(req?.body)) {
        const approxBytes = JSON.stringify(req.body).length;
        if (approxBytes > maxBytes) {
            const err = new Error('请求体超过上限');
            err.statusCode = 413;
            err.code = 'PAYLOAD_TOO_LARGE';
            return Promise.reject(err);
        }
        return Promise.resolve(req.body);
    }
    if (typeof req?.body === 'string') {
        if (req.body.length > maxBytes) {
            const err = new Error('请求体超过上限');
            err.statusCode = 413;
            err.code = 'PAYLOAD_TOO_LARGE';
            return Promise.reject(err);
        }
        try {
            return Promise.resolve(req.body ? JSON.parse(req.body) : {});
        }
        catch {
            const err = new Error('请求 JSON 格式非法');
            err.statusCode = 400;
            err.code = 'INVALID_JSON';
            return Promise.reject(err);
        }
    }
    if (typeof req?.on !== 'function') {
        return Promise.resolve(undefined);
    }
    return new Promise((resolve, reject) => {
        const chunks = [];
        let total = 0;
        let settled = false;
        const fail = (message, statusCode, code) => {
            if (settled)
                return;
            settled = true;
            const err = new Error(message);
            err.statusCode = statusCode;
            err.code = code;
            reject(err);
        };
        req.on('data', (chunk) => {
            if (settled)
                return;
            const len = typeof chunk?.byteLength === 'number' ? chunk.byteLength : String(chunk || '').length;
            total += len;
            if (total > maxBytes) {
                try {
                    req.destroy?.();
                }
                catch {
                    // ignore destroy failure
                }
                fail('请求体超过 16MB 上限', 413, 'PAYLOAD_TOO_LARGE');
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => {
            if (settled)
                return;
            settled = true;
            if (chunks.length === 0) {
                resolve({});
                return;
            }
            try {
                const raw = typeof Buffer !== 'undefined' && chunks.every((c) => typeof c !== 'string')
                    ? Buffer.concat(chunks).toString('utf8')
                    : chunks.map((c) => String(c)).join('');
                resolve(raw.trim() ? JSON.parse(raw) : {});
            }
            catch {
                const err = new Error('请求 JSON 格式非法');
                err.statusCode = 400;
                err.code = 'INVALID_JSON';
                reject(err);
            }
        });
        req.on('error', () => {
            fail('读取请求体失败', 400, 'INVALID_JSON');
        });
    });
}
function writeNodeJsonResponse(res, status, headers, body) {
    const payload = JSON.stringify(body);
    const outHeaders = {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...headers,
    };
    if (typeof res?.writeHead === 'function' && typeof res?.end === 'function') {
        res.writeHead(status, outHeaders);
        res.end(payload);
        return;
    }
    if (typeof res?.setHeader === 'function') {
        for (const [k, v] of Object.entries(outHeaders)) {
            res.setHeader(k, v);
        }
    }
    if (typeof res?.status === 'function' && typeof res?.json === 'function') {
        res.status(status).json(body);
        return;
    }
    if (typeof res?.statusCode === 'number') {
        res.statusCode = status;
    }
    res?.end?.(payload);
}
function createPrismBffProxy(options) {
    const baseUrl = String(options?.baseUrl || '').replace(/\/+$/, '');
    if (!baseUrl) {
        throw new Error('createPrismBffProxy requires `baseUrl`.');
    }
    const apiKey = String(options.apiKey || '').trim();
    const maxBodyBytes = typeof options.maxBodyBytes === 'number' && options.maxBodyBytes > 0
        ? options.maxBodyBytes
        : exports.DEFAULT_PRISM_BFF_MAX_BODY_BYTES;
    const timeoutMs = typeof options.timeoutMs === 'number' && options.timeoutMs > 0
        ? options.timeoutMs
        : exports.DEFAULT_PRISM_BFF_TIMEOUT_MS;
    const allowedSet = new Set((options.allowedPaths && options.allowedPaths.length > 0
        ? options.allowedPaths
        : [...exports.DEFAULT_PRISM_BFF_ALLOWED_PATHS]).map((p) => normalizeRoutePath(p)));
    const doFetch = options.fetchImpl ||
        ((url, init) => {
            if (typeof globalThis !== 'undefined' && typeof globalThis.fetch === 'function') {
                return globalThis.fetch(url, init);
            }
            throw new Error('当前运行环境缺少 fetch，请通过 fetchImpl 传入 HTTP 客户端');
        });
    async function forward(input) {
        const method = String(input.method || 'GET').toUpperCase();
        const routePath = normalizeRoutePath(input.path);
        if (!allowedSet.has(routePath)) {
            return {
                status: 404,
                headers: {},
                body: {
                    ok: false,
                    code: 'ROUTE_NOT_ALLOWED',
                    error: `不允许转发的路径: ${routePath}`,
                },
            };
        }
        if (routePath === '/v1/ready' && method !== 'GET') {
            return {
                status: 405,
                headers: {},
                body: { ok: false, code: 'METHOD_NOT_ALLOWED', error: '仅支持 GET /v1/ready' },
            };
        }
        if (routePath !== '/v1/ready' && method !== 'POST') {
            return {
                status: 405,
                headers: {},
                body: { ok: false, code: 'METHOD_NOT_ALLOWED', error: `仅支持 POST ${routePath}` },
            };
        }
        const headers = {};
        if (method !== 'GET')
            headers['Content-Type'] = 'application/json';
        if (apiKey && routePath !== '/v1/ready') {
            headers.Authorization = `Bearer ${apiKey}`;
        }
        let serializedBody;
        if (method !== 'GET') {
            serializedBody = typeof input.body === 'string' ? input.body : JSON.stringify(input.body ?? {});
            const byteLength = typeof Buffer !== 'undefined' ? Buffer.byteLength(serializedBody, 'utf8') : serializedBody.length;
            if (byteLength > maxBodyBytes) {
                return {
                    status: 413,
                    headers: {},
                    body: {
                        ok: false,
                        code: 'PAYLOAD_TOO_LARGE',
                        error: '请求体超过允许上限',
                    },
                };
            }
        }
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        let timedOut = false;
        const onExternalAbort = () => controller?.abort();
        if (input.signal && controller) {
            if (input.signal.aborted)
                controller.abort();
            else
                input.signal.addEventListener?.('abort', onExternalAbort, { once: true });
        }
        const timer = controller
            ? setTimeout(() => {
                timedOut = true;
                controller.abort();
            }, timeoutMs)
            : null;
        try {
            const upstreamRes = await doFetch(`${baseUrl}${routePath}`, {
                method,
                headers,
                ...(serializedBody !== undefined ? { body: serializedBody } : {}),
                ...(controller ? { signal: controller.signal } : {}),
            });
            const data = await upstreamRes.json().catch(() => ({}));
            const outHeaders = {};
            const retryAfter = readUpstreamHeader(upstreamRes.headers, 'retry-after');
            if (retryAfter)
                outHeaders['Retry-After'] = retryAfter;
            return {
                status: upstreamRes.status,
                headers: outHeaders,
                body: data && typeof data === 'object' ? data : {},
            };
        }
        catch (err) {
            if (timedOut || err?.name === 'AbortError') {
                return {
                    status: 504,
                    headers: {},
                    body: {
                        ok: false,
                        code: 'INFERENCE_TIMEOUT',
                        error: 'Prism 推理网关响应超时',
                    },
                };
            }
            return {
                status: 502,
                headers: {},
                body: {
                    ok: false,
                    code: 'ASR_UPSTREAM_ERROR',
                    error: 'Prism 推理网关上游连接异常',
                },
            };
        }
        finally {
            if (timer)
                clearTimeout(timer);
            if (input.signal)
                input.signal.removeEventListener?.('abort', onExternalAbort);
        }
    }
    async function handleNodeRequest(req, res, opts = {}) {
        const rawUrl = req?.originalUrl || req?.url || req?.path || '/';
        const routePath = normalizeRoutePath(rawUrl, opts.stripPrefix);
        const method = String(req?.method || 'GET').toUpperCase();
        let body;
        if (method !== 'GET' && method !== 'HEAD') {
            try {
                body = await readNodeRequestJson(req, maxBodyBytes);
            }
            catch (err) {
                writeNodeJsonResponse(res, Number(err?.statusCode) || 400, {}, {
                    ok: false,
                    code: err?.code || 'INVALID_JSON',
                    error: err?.message || '请求体解析失败',
                });
                return;
            }
        }
        const result = await forward({ method, path: routePath, body });
        writeNodeJsonResponse(res, result.status, result.headers, result.body);
    }
    return { forward, handleNodeRequest };
}
