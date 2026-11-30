"use strict";
/**
 * 零依赖标准 Fetch 宿主适配器工厂（createFetchHostHandlers）：
 * 供 Vue 3（render-vue / render-ui）与 React 18（render-web）共同使用，
 * 将常见的短信发码、文件上传、远程联想、地区懒加载与动态选项回调压缩为 3–5 行配置。
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.createFetchHostHandlers = createFetchHostHandlers;
function appendQuery(baseUrl, params) {
    const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && String(v) !== '');
    if (!entries.length)
        return baseUrl;
    const sep = baseUrl.includes('?') ? '&' : '?';
    return (baseUrl +
        sep +
        entries.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join('&'));
}
async function resolveHeaders(headers) {
    if (!headers)
        return {};
    if (typeof headers === 'function')
        return (await headers()) || {};
    return { ...headers };
}
function normalizeOptionsList(raw) {
    const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
            ? raw.data
            : Array.isArray(raw?.items)
                ? raw.items
                : Array.isArray(raw?.options)
                    ? raw.options
                    : [];
    return list
        .map((entry) => {
        if (typeof entry === 'string' || typeof entry === 'number') {
            return { code: entry, name: String(entry) };
        }
        if (!entry || typeof entry !== 'object')
            return null;
        const code = entry.code ?? entry.value ?? entry.id ?? entry.key;
        const name = entry.name ?? entry.label ?? entry.title ?? (code !== undefined ? String(code) : '');
        if (code === undefined && !name)
            return null;
        return { code: code ?? name, name: String(name || code) };
    })
        .filter(Boolean);
}
function normalizeAddressList(raw) {
    const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
            ? raw.data
            : Array.isArray(raw?.items)
                ? raw.items
                : [];
    return list
        .map((entry) => {
        if (!entry || typeof entry !== 'object')
            return null;
        const value = String(entry.value ?? entry.adcode ?? entry.code ?? entry.id ?? '');
        const label = String(entry.label ?? entry.name ?? entry.title ?? value);
        if (!value && !label)
            return null;
        const children = entry.children === true || entry.hasChildren === true
            ? true
            : Array.isArray(entry.children)
                ? normalizeAddressList(entry.children)
                : undefined;
        return { label, value, ...(children !== undefined ? { children } : {}) };
    })
        .filter(Boolean);
}
function createFetchHostHandlers(options = {}) {
    const getFetch = () => {
        const fn = options.fetchImpl ||
            (typeof globalThis.fetch === 'function' ? globalThis.fetch : undefined);
        if (!fn)
            throw new Error('fetch is not available in this environment; pass options.fetchImpl');
        return fn;
    };
    const handlers = {};
    if (options.smsUrl) {
        const smsUrl = options.smsUrl;
        handlers.sendVerifyCode = async ({ item, mobile }) => {
            const hdrs = await resolveHeaders(options.headers);
            const res = await getFetch()(smsUrl, {
                method: 'POST',
                credentials: options.credentials,
                headers: { 'Content-Type': 'application/json', ...hdrs },
                body: JSON.stringify({ mobile: mobile || '', fieldKey: item?.key || '' }),
            });
            if (!res.ok)
                throw new Error(`SMS request failed (HTTP ${res.status})`);
        };
    }
    if (options.uploadUrl) {
        const uploadUrl = options.uploadUrl;
        const fieldName = options.uploadFieldName || 'file';
        handlers.uploadFile = async (file, { item }) => {
            const hdrs = await resolveHeaders(options.headers);
            const FormDataCtor = globalThis.FormData;
            const BlobCtor = globalThis.Blob;
            const formData = new FormDataCtor();
            if (BlobCtor && file?.raw instanceof BlobCtor) {
                formData.append(fieldName, file.raw, file.name || 'upload');
            }
            else if (file?.raw !== undefined) {
                formData.append(fieldName, file.raw);
            }
            if (item?.key)
                formData.append('fieldKey', String(item.key));
            const res = await getFetch()(uploadUrl, {
                method: 'POST',
                credentials: options.credentials,
                headers: hdrs,
                body: formData,
            });
            if (!res.ok)
                throw new Error(`Upload failed (HTTP ${res.status})`);
            const json = await res.json();
            if (options.parseUploadResponse) {
                return options.parseUploadResponse(json, file);
            }
            const url = json?.url || json?.data?.url;
            const name = json?.name || json?.data?.name || file?.name;
            if (!url)
                throw new Error('Upload response missing "url"');
            return { url: String(url), ...(name ? { name: String(name) } : {}) };
        };
    }
    if (options.searchUrl) {
        const searchUrl = options.searchUrl;
        handlers.searchSuggest = async (query, { item }) => {
            const hdrs = await resolveHeaders(options.headers);
            const url = appendQuery(searchUrl, { q: query, key: item?.key });
            const res = await getFetch()(url, {
                method: 'GET',
                credentials: options.credentials,
                headers: hdrs,
            });
            if (!res.ok)
                throw new Error(`Search failed (HTTP ${res.status})`);
            return normalizeOptionsList(await res.json());
        };
    }
    if (options.addressUrl) {
        const addressUrl = options.addressUrl;
        handlers.loadAddressChildren = async (parent, ctx) => {
            const hdrs = await resolveHeaders(options.headers);
            const url = appendQuery(ctx?.url || addressUrl, {
                parent: parent?.value !== undefined ? String(parent.value) : '',
                level: ctx?.level ?? 0,
                key: ctx?.item?.key,
            });
            const res = await getFetch()(url, {
                method: 'GET',
                credentials: options.credentials,
                headers: hdrs,
            });
            if (!res.ok)
                throw new Error(`Address load failed (HTTP ${res.status})`);
            return normalizeAddressList(await res.json());
        };
    }
    if (options.selectOptionsUrl) {
        const selectOptionsUrl = options.selectOptionsUrl;
        handlers.loadSelectOptions = async ({ item }) => {
            const hdrs = await resolveHeaders(options.headers);
            const url = appendQuery(selectOptionsUrl, { key: item?.key });
            const res = await getFetch()(url, {
                method: 'GET',
                credentials: options.credentials,
                headers: hdrs,
            });
            if (!res.ok)
                throw new Error(`Options load failed (HTTP ${res.status})`);
            return normalizeOptionsList(await res.json());
        };
    }
    if (options.launchTask) {
        handlers.launchTask = options.launchTask;
    }
    return handlers;
}
